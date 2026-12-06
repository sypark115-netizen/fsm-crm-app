/**
 * ClickPulse Studio — 브라우저 단독 데모 (Realistic Mock 모드).
 * 실제 앱의 클라이언트 화면(VisionForm·StudioForm·ReviewClient·HistoryClient)과 lib 로직을 그대로 쓰고,
 * 서버 페이지만 이 파일에서 localStorage 저장소로 다시 구성한다.
 */
import { StrictMode, useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ArrowRight, BarChart3, RotateCcw, ShieldCheck, Wand2 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Nav } from "@/components/Nav";
import { VisionLockBadge } from "@/components/VisionLockBadge";
import { VisionForm } from "@/app/vision/VisionForm";
import { StudioForm } from "@/app/studio/StudioForm";
import { ReviewClient } from "@/app/review/[projectId]/ReviewClient";
import { HistoryClient, type HistoryItem } from "@/app/history/HistoryClient";
import { orderTriggers } from "@/lib/pipeline";
import { createProject, getTopLessons, installFetchShim, load, resetDemo } from "./store";
import "./demo.css";

installFetchShim();

// ───────── 다운로드(PNG) — 임베드 환경에선 호스트의 downloads 기능으로 저장 ─────────
type Saver = (blob: Blob, fileName: string) => Promise<void>;
type ClaudeHost = { use: (name: string) => Promise<{ save: (a: { filename: string; data: Blob }) => Promise<unknown> } | null> };
let saver: Saver | undefined;
async function initDownloads() {
  const host = (window as unknown as { claude?: ClaudeHost }).claude;
  if (!host?.use) return;
  try {
    const dl = await host.use("downloads");
    if (!dl) {
      // 임베드 화면에선 일반 다운로드 링크가 막혀 있으므로 조용히 실패하지 않게 안내
      saver = async () => {
        throw new Error("이 화면에서는 PNG 저장을 쓸 수 없습니다.");
      };
      return;
    }
    saver = async (blob, filename) => {
      try {
        await dl.save({ filename, data: blob });
      } catch (err) {
        const code = (err as { code?: string })?.code;
        if (code === "declined") throw new Error("저장을 취소했습니다.");
        if (code === "rate_limited") throw new Error("잠시 후 다시 시도하세요.");
        throw new Error("이 화면에서는 PNG 저장을 쓸 수 없습니다.");
      }
    };
  } catch {
    /* downloads 미지원 → 기본 <a download> 사용 */
  } finally {
    window.dispatchEvent(new Event("demo-refresh"));
  }
}

// ───────── 첫 방문 시드: 예시 채널 + 예시 프로젝트 1건 ─────────
async function seed() {
  const db = load();
  if (db.channel) return;
  await fetch("/api/channel", {
    method: "PUT",
    body: JSON.stringify({
      name: "직장인 부업연구소",
      targetAudience: "퇴근 후 부수입을 원하는 20~30대 직장인",
      visionStatement: "과장 없이 실제 숫자로 검증한 부업 방법만 다룬다",
      toneAndManner: "솔직하고 담백한, 데이터 중심",
      forbiddenRules: ["코인", "도박", "100% 보장"],
      defaultTriggers: ["curiosity", "desire", "fear", "fun"],
    }),
  });
  await createProject({
    channelId: load().channel!.id,
    workingTitle: "월 50만원 부업 3개월 실험 결과",
    keyHook: "퇴근 후 2시간 스마트스토어 수익 공개",
    sourceSummary:
      "직장인이 퇴근 후 하루 2시간씩 스마트스토어를 3개월 운영한 기록. 첫 달 매출 0원, 둘째 달 첫 주문, 셋째 달 순수익 52만원. 광고비·반품 실수·시간 투입표를 숫자로 공개.",
    selectedTrigger: "auto",
  });
}

// ───────── 화면 ─────────
const STATUS_LABEL: Record<string, string> = { draft: "초안", reviewing: "검수 중", approved: "채택 완료", published: "성과 기록됨" };

function Dashboard() {
  const db = load();
  const countOf = (s: string) => db.projects.filter((p) => p.status === s).length;
  const avg = db.feedbacks.length ? db.feedbacks.reduce((a, f) => a + f.ctrPercent, 0) / db.feedbacks.length : null;
  const actions = [
    { href: "/vision", icon: ShieldCheck, title: "채널 비전 & 가드레일", desc: db.channel ? "비전·금기 요소 수정" : "먼저 채널 비전을 설정하세요", hot: !db.channel },
    { href: "/studio", icon: Wand2, title: "새 썸네일 스튜디오", desc: "4가지 심리 각도 시안 생성", hot: !!db.channel },
    { href: "/history", icon: BarChart3, title: "성과 기록 & 학습", desc: "CTR·회고를 다음 생성에 반영", hot: false },
  ];
  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
          클릭은 심리, 검수는 <span className="text-pulse">모바일</span>에서.
        </h1>
        <p className="mt-1 text-sm text-gray-400">채널 비전 → 4각도 시안 → 360px 피드 검수 → 성과 회고까지 한 흐름으로.</p>
      </section>
      <section className="grid gap-3 sm:grid-cols-3">
        {actions.map(({ href, icon: Icon, title, desc, hot }) => (
          <Link key={href} href={href} className={`card group flex items-start gap-3 p-4 hover:border-pulse/60 ${hot ? "border-pulse/60" : ""}`}>
            <Icon className="mt-0.5 h-5 w-5 text-pulse" />
            <div className="flex-1">
              <p className="font-bold">{title}</p>
              <p className="text-xs text-gray-400">{desc}</p>
            </div>
            <ArrowRight className="h-4 w-4 text-gray-500 transition group-hover:translate-x-0.5 group-hover:text-pulse" />
          </Link>
        ))}
      </section>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["검수 중", countOf("reviewing")],
          ["채택 완료", countOf("approved")],
          ["성과 기록", db.feedbacks.length],
          ["평균 CTR", avg != null ? `${avg.toFixed(1)}%` : "—"],
        ].map(([k, v]) => (
          <div key={k as string} className="card p-4">
            <p className="text-xs text-gray-400">{k}</p>
            <p className="mt-1 text-2xl font-black">{v}</p>
          </div>
        ))}
      </section>
      <section className="card p-4">
        <h2 className="mb-3 font-bold">최근 프로젝트</h2>
        {db.projects.length === 0 ? (
          <p className="text-sm text-gray-500">아직 프로젝트가 없습니다.</p>
        ) : (
          <ul className="divide-y divide-ink-700">
            {db.projects.slice(0, 8).map((p) => (
              <li key={p.id}>
                <Link href={`/review/${p.id}`} className="flex items-center gap-3 py-2.5 text-sm hover:text-white">
                  <span className="flex-1 truncate">{p.workingTitle}</span>
                  <span className="text-xs text-gray-500">{db.variants.filter((v) => v.projectId === p.id).length}개 시안</span>
                  <span className="rounded-full bg-ink-700 px-2 py-0.5 text-xs text-gray-300">{STATUS_LABEL[p.status] ?? p.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <button
        className="btn-ghost text-xs"
        onClick={() => {
          if (!confirm("데모 데이터를 모두 지우고 처음 상태로 되돌릴까요?")) return;
          resetDemo();
          void seed().then(() => window.dispatchEvent(new Event("demo-refresh")));
        }}
      >
        <RotateCcw className="h-3.5 w-3.5" /> 데모 초기화
      </button>
    </div>
  );
}

function VisionPage() {
  const ch = load().channel;
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-black">채널 비전 & 가드레일</h1>
      <p className="mb-6 mt-1 text-sm text-gray-400">
        모든 생성은 이 기준(Vision Lock)을 먼저 통과합니다. 금기 요소는 입력·문구·제목·이미지 프롬프트 전부에서 차단됩니다.
      </p>
      <VisionForm initial={ch} />
    </div>
  );
}

function StudioPage() {
  const channel = load().channel;
  if (!channel) {
    return (
      <div className="card mx-auto max-w-lg p-6 text-center">
        <p className="font-bold">Vision Lock: 채널 비전이 없습니다</p>
        <p className="mt-1 text-sm text-gray-400">가드레일 없이 생성하지 않습니다. 먼저 채널 비전을 설정하세요.</p>
        <Link href="/vision" className="btn-primary mt-4">비전 설정하러 가기</Link>
      </div>
    );
  }
  return (
    <div>
      <VisionLockBadge channel={channel} />
      <h1 className="text-2xl font-black">썸네일·제목 생성 스튜디오</h1>
      <p className="mb-5 mt-1 text-sm text-gray-400">호기심·두려움·욕망·재미 4가지 심리 각도의 시안을 병렬로 만들고 바로 검수 화면으로 이동합니다.</p>
      <StudioForm channel={channel} lessons={getTopLessons()} />
    </div>
  );
}

function ReviewPage({ projectId }: { projectId: string }) {
  const db = load();
  const project = db.projects.find((p) => p.id === projectId);
  if (!project || !db.channel) return <NotFoundView />;
  const order = orderTriggers(project.selectedTrigger, db.channel.defaultTriggers);
  const variants = db.variants
    .filter((v) => v.projectId === projectId)
    .sort((a, b) => order.indexOf(a.psychTrigger) - order.indexOf(b.psychTrigger));
  return (
    <div>
      <VisionLockBadge channel={db.channel} />
      <div className="mb-4">
        <p className="text-xs text-gray-500">Human-on-the-Loop 검수</p>
        <h1 className="text-xl font-black sm:text-2xl">{project.workingTitle}</h1>
        <p className="text-sm text-gray-400">훅: {project.keyHook}</p>
      </div>
      {/* key: 프로젝트가 바뀌면 검수 상태를 새로 시작 */}
      <ReviewClient key={projectId} channel={db.channel} initialVariants={variants} primaryTrigger={order[0]} onExport={saver} />
    </div>
  );
}

function HistoryPage() {
  const db = load();
  const items: HistoryItem[] = db.variants
    .filter((v) => v.reviewStatus === "selected")
    .map((v) => {
      const p = db.projects.find((x) => x.id === v.projectId)!;
      return {
        variant: v,
        project: { id: p.id, workingTitle: p.workingTitle, createdAt: p.createdAt, status: p.status },
        feedbacks: db.feedbacks.filter((f) => f.variantId === v.id),
      };
    })
    .sort((a, b) => b.project.createdAt.localeCompare(a.project.createdAt));
  return (
    <div>
      <h1 className="text-2xl font-black">성과 로그 & 학습 루프</h1>
      <p className="mb-5 mt-1 text-sm text-gray-400">
        채택 시안의 실제 CTR과 회고를 남기세요. 회고 메모는 CTR 높은 순으로 다음 생성 프롬프트에 자동 반영됩니다.
      </p>
      <HistoryClient items={items} />
    </div>
  );
}

function NotFoundView() {
  return (
    <div className="card mx-auto max-w-md p-6 text-center">
      <p className="font-bold">페이지를 찾을 수 없습니다</p>
      <Link href="/" className="btn-ghost mt-4">대시보드로</Link>
    </div>
  );
}

function Router() {
  const path = usePathname();
  const review = path.match(/^\/review\/([^/]+)$/);
  if (path === "/") return <Dashboard />;
  if (path === "/vision") return <VisionPage />;
  if (path === "/studio") return <StudioPage />;
  if (path === "/history") return <HistoryPage />;
  if (review) return <ReviewPage projectId={review[1]} />;
  return <NotFoundView />;
}

function App() {
  const [ready, setReady] = useState(false);
  const [, setTick] = useState(0);
  const path = usePathname();
  useEffect(() => {
    void initDownloads();
    void seed().finally(() => setReady(true));
    const bump = () => setTick((n) => n + 1);
    window.addEventListener("demo-refresh", bump);
    return () => window.removeEventListener("demo-refresh", bump);
  }, []);
  let body: ReactNode = <p className="py-20 text-center text-sm text-gray-500">불러오는 중…</p>;
  if (ready) body = <Router key={path} />;
  return (
    <>
      <Nav mode={{ text: "mock", image: "mock" }} />
      <div className="border-b border-amber-500/20 bg-amber-500/10 px-4 py-1.5 text-center text-[11px] text-amber-200">
        체험용 데모 · AI 키 없이 Mock 생성 · 입력한 내용은 이 브라우저에만 저장됩니다
      </div>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{body}</main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
