/**
 * 생성 파이프라인 (DB 비의존 순수 로직 — 단위 테스트 대상).
 * Vision Lock → 4각도 병렬 생성 → Zod 검증 → 가독성/가드레일 검사 → 1회 재시도 → 레이아웃 산출.
 */
import {
  ANCHOR_PRESETS,
  LayoutConfigSchema,
  PSYCH_TRIGGERS,
  VariantDraftSchema,
  type LayoutConfig,
  type PsychTrigger,
  type ReadabilityWarning,
  type SelectedTrigger,
  type VariantDraft,
} from "./schemas";
import { charCount, checkReadability } from "./readability";
import { findForbiddenHits } from "./guardrails";
import type { AngleRequest, ChannelContext, TextGenerator } from "./ai/types";

export class VisionLockError extends Error {
  constructor(public hits: string[]) {
    super(`입력에 채널 금기 요소가 포함되어 있습니다: ${hits.join(", ")}`);
  }
}

/** 생성 전 단계: 입력 자체가 금기 요소를 담고 있으면 생성하지 않는다. */
export function assertVisionLock(input: { workingTitle: string; keyHook: string }, rules: string[]): void {
  const hits = findForbiddenHits(`${input.workingTitle} ${input.keyHook}`, rules);
  if (hits.length) throw new VisionLockError(hits);
}

/** 주력 트리거를 맨 앞으로. auto 면 채널 기본 트리거 순서를 따른다. */
export function orderTriggers(selected: SelectedTrigger, channelDefaults: PsychTrigger[]): PsychTrigger[] {
  const head: PsychTrigger[] = selected === "auto" ? channelDefaults : [selected];
  return [...new Set([...head, ...PSYCH_TRIGGERS])];
}

export function autoFontSize(text: string): number {
  const n = charCount(text);
  if (n <= 6) return 170;
  if (n <= 10) return 140;
  if (n <= 14) return 118;
  return 96;
}

export function buildLayout(draft: VariantDraft, fallbackAccent: string): LayoutConfig {
  const anchor = draft.layout.anchor;
  const accent = /^#[0-9a-fA-F]{6}$/.test(draft.layout.accentColor) ? draft.layout.accentColor : fallbackAccent;
  const hw = draft.layout.highlightWord.trim();
  return LayoutConfigSchema.parse({
    anchor,
    ...ANCHOR_PRESETS[anchor],
    fontSize: autoFontSize(draft.thumbnailText),
    accentColor: accent,
    highlightWord: hw && draft.thumbnailText.includes(hw) ? hw.slice(0, 20) : "",
  });
}

function score(ws: ReadabilityWarning[]): number {
  return ws.reduce((s, w) => s + (w.severity === "error" ? 10 : 1), 0);
}

export interface AngleResult {
  trigger: PsychTrigger;
  draft: VariantDraft;
  warnings: ReadabilityWarning[];
  layout: LayoutConfig;
  attempts: number;
  generator: string;
}

const FALLBACK_ACCENT: Record<PsychTrigger, string> = {
  curiosity: "#38bdf8",
  fear: "#ef4444",
  desire: "#facc15",
  fun: "#a78bfa",
};

/**
 * 한 각도 생성. 경고가 있으면 사유를 피드백으로 1회 재시도하고 더 나은 쪽을 채택.
 * 실 API 가 실패하면 fallback(Mock)으로 대체해 전체 플로우가 끊기지 않게 한다.
 */
export async function generateAngle(
  primary: TextGenerator,
  fallback: TextGenerator,
  req: AngleRequest,
  maxAttempts = 2,
): Promise<AngleResult> {
  let best: { draft: VariantDraft; warnings: ReadabilityWarning[]; generator: string } | null = null;
  let attempts = 0;
  let feedback: string | undefined;

  for (let i = 0; i < maxAttempts; i++) {
    attempts++;
    let draft: VariantDraft;
    let generator = primary.name;
    try {
      draft = VariantDraftSchema.parse(await primary.generateAngle({ ...req, retryFeedback: feedback }));
    } catch (err) {
      console.error(`[generate:${req.trigger}] ${primary.name} 실패 → ${fallback.name} 대체`, err);
      draft = VariantDraftSchema.parse(await fallback.generateAngle(req));
      generator = `${fallback.name}(fallback)`;
      draft = { ...draft, psychRationale: `[실 API 오류로 Mock 대체] ${draft.psychRationale}` };
    }
    const warnings = checkReadability(draft.thumbnailText, draft.videoTitle, {
      forbiddenRules: req.channel.forbiddenRules,
      layout: { fontSize: autoFontSize(draft.thumbnailText) },
    });
    // 이미지 프롬프트도 금기 요소 검사 (화면에는 안 보이지만 생성 결과를 오염시킴)
    const promptHits = findForbiddenHits(draft.visualPrompt, req.channel.forbiddenRules);
    if (promptHits.length) {
      warnings.push({
        code: "forbidden_rule",
        severity: "error",
        message: `이미지 프롬프트에 금기 요소 포함: ${promptHits.join(", ")}`,
      });
    }
    if (!best || score(warnings) < score(best.warnings)) best = { draft, warnings, generator };
    if (warnings.length === 0 || generator !== primary.name || primary.name === "mock") break;
    feedback = warnings.map((w) => `- ${w.message}`).join("\n");
  }

  const b = best!;
  return {
    trigger: req.trigger,
    draft: b.draft,
    warnings: b.warnings,
    layout: buildLayout(b.draft, FALLBACK_ACCENT[req.trigger]),
    attempts,
    generator: b.generator,
  };
}

export interface PipelineInput {
  channel: ChannelContext;
  channelDefaults: PsychTrigger[];
  workingTitle: string;
  sourceSummary: string;
  keyHook: string;
  selectedTrigger: SelectedTrigger;
  lessons: string[];
}

/** 4가지 심리 각도를 병렬 생성. */
export async function generateAllAngles(
  input: PipelineInput,
  primary: TextGenerator,
  fallback: TextGenerator,
): Promise<AngleResult[]> {
  assertVisionLock(input, input.channel.forbiddenRules);
  const triggers = orderTriggers(input.selectedTrigger, input.channelDefaults);
  const primaryTrigger = input.selectedTrigger === "auto" ? triggers[0] : input.selectedTrigger;
  return Promise.all(
    triggers.map((trigger) =>
      generateAngle(primary, fallback, {
        channel: input.channel,
        workingTitle: input.workingTitle,
        sourceSummary: input.sourceSummary,
        keyHook: input.keyHook,
        trigger,
        isPrimary: trigger === primaryTrigger,
        lessons: input.lessons,
      }),
    ),
  );
}
