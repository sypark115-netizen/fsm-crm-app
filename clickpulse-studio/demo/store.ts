/**
 * 데모 번들 전용 저장소: Prisma + API 라우트 대신 localStorage.
 * window.fetch 의 /api/* 호출을 가로채 실제 라우트와 같은 규칙(Zod 검증, 422/409, 채택 1개)으로 응답한다.
 * 생성은 실제 앱의 Mock 모드와 같은 파이프라인(lib/pipeline + lib/ai/mock-*)을 그대로 쓴다.
 */
import { ZodError } from "zod";
import {
  ChannelInputSchema,
  FeedbackInputSchema,
  GenerateRequestSchema,
  VariantPatchSchema,
  type ProjectStatus,
  type SelectedTrigger,
} from "@/lib/schemas";
import { VisionLockError, generateAllAngles } from "@/lib/pipeline";
import { checkReadability, hasBlockingWarning } from "@/lib/readability";
import { mockTextGenerator } from "@/lib/ai/mock-text";
import { mockImageGenerator } from "@/lib/ai/mock-image";
import type { ChannelDTO, VariantDTO } from "@/lib/serialize";

export interface ProjectRow {
  id: string;
  channelId: string;
  workingTitle: string;
  sourceSummary: string;
  keyHook: string;
  selectedTrigger: SelectedTrigger;
  status: ProjectStatus;
  createdAt: string;
}
export interface FeedbackRow {
  id: string;
  projectId: string;
  variantId: string;
  ctrPercent: number;
  impressions: number;
  creatorNotes: string;
  lessonLearned: string;
  recordedAt: string;
}
export interface DB {
  channel: ChannelDTO | null;
  projects: ProjectRow[];
  variants: VariantDTO[];
  feedbacks: FeedbackRow[];
}

const KEY = "clickpulse-demo-v1";
let mem: DB | null = null;

const empty = (): DB => ({ channel: null, projects: [], variants: [], feedbacks: [] });

export function load(): DB {
  if (mem) return mem;
  try {
    const raw = localStorage.getItem(KEY);
    mem = raw ? (JSON.parse(raw) as DB) : empty();
  } catch {
    mem = empty();
  }
  return mem;
}

function save(db: DB) {
  mem = db;
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* 저장 불가(프라이빗 모드 등) — 메모리에만 유지 */
  }
  window.dispatchEvent(new Event("demo-refresh"));
}

export function resetDemo() {
  mem = empty();
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* noop */
  }
}

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function topLessons(db: DB, limit = 5): string[] {
  return db.feedbacks
    .filter((f) => f.lessonLearned)
    .sort((a, b) => b.ctrPercent - a.ctrPercent)
    .slice(0, limit)
    .map((f) => {
      const v = db.variants.find((x) => x.id === f.variantId);
      return `[CTR ${f.ctrPercent}% · ${v?.psychTrigger ?? "?"} · "${v?.thumbnailText ?? ""}"] ${f.lessonLearned}`;
    });
}
export const getTopLessons = () => topLessons(load());

export async function createProject(input: unknown): Promise<{ projectId: string; lessonsUsed: number }> {
  const db = load();
  const req = GenerateRequestSchema.parse(input);
  const ch = db.channel;
  if (!ch || ch.id !== req.channelId) throw new Error("채널 비전이 설정되지 않았습니다. 비전 설정에서 먼저 저장하세요.");
  const lessons = topLessons(db);
  const results = await generateAllAngles(
    {
      channel: ch,
      channelDefaults: ch.defaultTriggers,
      workingTitle: req.workingTitle,
      sourceSummary: req.sourceSummary,
      keyHook: req.keyHook,
      selectedTrigger: req.selectedTrigger,
      lessons,
    },
    mockTextGenerator,
    mockTextGenerator,
  );
  const project: ProjectRow = {
    id: uid(),
    channelId: ch.id,
    workingTitle: req.workingTitle,
    sourceSummary: req.sourceSummary,
    keyHook: req.keyHook,
    selectedTrigger: req.selectedTrigger,
    status: "reviewing",
    createdAt: new Date().toISOString(),
  };
  const variants: VariantDTO[] = await Promise.all(
    results.map(async (r) => {
      const id = uid();
      const imageUrl = await mockImageGenerator.generate({
        id,
        visualPrompt: r.draft.visualPrompt,
        trigger: r.trigger,
        accentColor: r.layout.accentColor,
        textAnchor: r.layout.anchor,
      });
      return {
        id,
        projectId: project.id,
        thumbnailText: r.draft.thumbnailText,
        videoTitle: r.draft.videoTitle,
        visualPrompt: r.draft.visualPrompt,
        layoutConfig: r.layout,
        imageUrl,
        psychTrigger: r.trigger,
        psychRationale: r.draft.psychRationale,
        readabilityWarnings: r.warnings,
        reviewStatus: "pending" as const,
      };
    }),
  );
  save({ ...db, projects: [project, ...db.projects], variants: [...db.variants, ...variants] });
  return { projectId: project.id, lessonsUsed: lessons.length };
}

async function handle(method: string, path: string, body: unknown): Promise<Response> {
  const db = load();
  if (path === "/api/channel" && method === "PUT") {
    const input = ChannelInputSchema.parse(body);
    const channel: ChannelDTO = {
      id: db.channel?.id ?? uid(),
      ...input,
      forbiddenRules: [...new Set(input.forbiddenRules)],
      defaultTriggers: [...new Set(input.defaultTriggers)],
    };
    save({ ...db, channel });
    return json({ channel });
  }
  if (path === "/api/generate" && method === "POST") {
    // 실제 생성 체감용 지연
    await new Promise((r) => setTimeout(r, 700));
    try {
      return json({ ...(await createProject(body)), mode: { text: "mock", image: "mock" } }, 201);
    } catch (err) {
      if (err instanceof VisionLockError) return json({ error: err.message, details: { forbiddenHits: err.hits } }, 422);
      throw err;
    }
  }
  const m = path.match(/^\/api\/variants\/([^/]+)$/);
  if (m && method === "PATCH") {
    const patch = VariantPatchSchema.parse(body);
    const cur = db.variants.find((v) => v.id === m[1]);
    if (!cur) return json({ error: "시안을 찾을 수 없습니다" }, 404);
    const thumbnailText = patch.thumbnailText ?? cur.thumbnailText;
    const videoTitle = patch.videoTitle ?? cur.videoTitle;
    const layoutConfig = patch.layoutConfig ?? cur.layoutConfig;
    const warnings = checkReadability(thumbnailText, videoTitle, { forbiddenRules: db.channel?.forbiddenRules ?? [], layout: layoutConfig });
    if (patch.reviewStatus === "selected" && hasBlockingWarning(warnings)) {
      return json({ error: "Vision Lock 위반(금기 요소) 시안은 최종 채택할 수 없습니다. 문구를 수정하세요.", details: warnings }, 409);
    }
    let projects = db.projects;
    let variants = db.variants;
    if (patch.reviewStatus === "selected") {
      variants = variants.map((v) =>
        v.projectId === cur.projectId && v.reviewStatus === "selected" && v.id !== cur.id ? { ...v, reviewStatus: "shortlisted" } : v,
      );
      projects = projects.map((p) => (p.id === cur.projectId ? { ...p, status: "approved" } : p));
    } else if (patch.reviewStatus && cur.reviewStatus === "selected") {
      projects = projects.map((p) => (p.id === cur.projectId ? { ...p, status: "reviewing" } : p));
    }
    const updated: VariantDTO = {
      ...cur,
      thumbnailText,
      videoTitle,
      layoutConfig,
      readabilityWarnings: warnings,
      ...(patch.reviewStatus ? { reviewStatus: patch.reviewStatus } : {}),
    };
    variants = variants.map((v) => (v.id === cur.id ? updated : v));
    save({ ...db, projects, variants });
    return json({ variant: updated });
  }
  if (path === "/api/feedback" && method === "POST") {
    const input = FeedbackInputSchema.parse(body);
    const v = db.variants.find((x) => x.id === input.variantId);
    if (!v) return json({ error: "시안을 찾을 수 없습니다" }, 404);
    if (v.reviewStatus !== "selected") return json({ error: "최종 채택된 시안에만 성과를 기록할 수 있습니다" }, 409);
    const feedback: FeedbackRow = { id: uid(), projectId: v.projectId, ...input, recordedAt: new Date().toISOString() };
    save({
      ...db,
      feedbacks: [feedback, ...db.feedbacks],
      projects: db.projects.map((p) => (p.id === v.projectId ? { ...p, status: "published" } : p)),
    });
    return json({ feedback }, 201);
  }
  return json({ error: "Not found" }, 404);
}

export function installFetchShim() {
  const real = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (!url.startsWith("/api/")) return real(input, init);
    try {
      const body = typeof init?.body === "string" ? JSON.parse(init.body) : undefined;
      return await handle((init?.method ?? "GET").toUpperCase(), url, body);
    } catch (err) {
      if (err instanceof ZodError) return json({ error: err.issues.map((i) => i.message).join(", ") }, 400);
      return json({ error: err instanceof Error ? err.message : "처리 실패" }, 500);
    }
  };
}
