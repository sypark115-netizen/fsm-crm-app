import { z } from "zod";

/** 클릭 심리 트리거 4종. 생성은 항상 이 4각도를 모두 만든다. */
export const PSYCH_TRIGGERS = ["curiosity", "fear", "desire", "fun"] as const;
export const PsychTriggerSchema = z.enum(PSYCH_TRIGGERS);
export type PsychTrigger = z.infer<typeof PsychTriggerSchema>;

export const SelectedTriggerSchema = z.enum([...PSYCH_TRIGGERS, "auto"]);
export type SelectedTrigger = z.infer<typeof SelectedTriggerSchema>;

export const ProjectStatusSchema = z.enum(["draft", "reviewing", "approved", "published"]);
export type ProjectStatus = z.infer<typeof ProjectStatusSchema>;

export const ReviewStatusSchema = z.enum(["pending", "shortlisted", "rejected", "selected"]);
export type ReviewStatus = z.infer<typeof ReviewStatusSchema>;

export const TRIGGER_META: Record<PsychTrigger, { label: string; emoji: string; color: string; desc: string }> = {
  curiosity: { label: "호기심", emoji: "🔍", color: "#38bdf8", desc: "정보 공백을 만들어 결말을 확인하게 함" },
  fear: { label: "두려움", emoji: "⚠️", color: "#f87171", desc: "손실·실수 회피 본능을 자극" },
  desire: { label: "욕망", emoji: "💎", color: "#facc15", desc: "얻고 싶은 결과를 구체적으로 보여줌" },
  fun: { label: "재미", emoji: "😂", color: "#a78bfa", desc: "의외성·유머로 가볍게 누르게 함" },
};

// ───────────────────────── Layout (Canvas) ─────────────────────────

export const TEXT_ANCHORS = ["left", "right", "center", "top", "bottom"] as const;
export const TextAnchorSchema = z.enum(TEXT_ANCHORS);
export type TextAnchor = z.infer<typeof TextAnchorSchema>;

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "#RRGGBB 형식이어야 합니다");

/** 1280x720 기준 좌표/크기. x,y 는 0~1 비율(텍스트 블록 중심). */
export const LayoutConfigSchema = z.object({
  anchor: TextAnchorSchema.default("left"),
  x: z.number().min(0).max(1).default(0.3),
  y: z.number().min(0).max(1).default(0.5),
  fontSize: z.number().int().min(40).max(260).default(140),
  textColor: hexColor.default("#ffffff"),
  accentColor: hexColor.default("#facc15"),
  strokeColor: hexColor.default("#000000"),
  highlightWord: z.string().max(20).default(""),
  bgDim: z.number().min(0).max(0.8).default(0.25),
});
export type LayoutConfig = z.infer<typeof LayoutConfigSchema>;

export const ANCHOR_PRESETS: Record<TextAnchor, { x: number; y: number }> = {
  left: { x: 0.3, y: 0.5 },
  right: { x: 0.7, y: 0.5 },
  center: { x: 0.5, y: 0.5 },
  top: { x: 0.5, y: 0.22 },
  bottom: { x: 0.5, y: 0.8 },
};

// ───────────────────────── Readability ─────────────────────────

export const WarningCodeSchema = z.enum([
  "too_long",
  "too_many_words",
  "title_overlap",
  "forbidden_rule",
  "mobile_font_small",
  "empty_text",
]);
export const ReadabilityWarningSchema = z.object({
  code: WarningCodeSchema,
  severity: z.enum(["warn", "error"]),
  message: z.string(),
});
export type ReadabilityWarning = z.infer<typeof ReadabilityWarningSchema>;

// ───────────────────────── AI output (모든 AI 출력은 이 스키마로 검증) ─────────────────────────

/**
 * 텍스트 생성기가 한 각도(trigger)에 대해 돌려주는 시안.
 * Anthropic structured output 의 JSON Schema 로도 그대로 사용되므로
 * 길이 같은 비즈니스 규칙은 여기 넣지 않고 readability/guardrail 단계에서 검사한다.
 */
export const VariantDraftSchema = z.object({
  thumbnailText: z.string().min(1),
  videoTitle: z.string().min(1),
  visualPrompt: z.string().min(1),
  psychRationale: z.string().min(1),
  layout: z.object({
    anchor: TextAnchorSchema,
    accentColor: z.string(),
    highlightWord: z.string(),
  }),
});
export type VariantDraft = z.infer<typeof VariantDraftSchema>;

// ───────────────────────── API inputs ─────────────────────────

export const ChannelInputSchema = z.object({
  name: z.string().trim().min(1, "채널명을 입력하세요").max(60),
  targetAudience: z.string().trim().min(1, "타깃 시청자를 입력하세요").max(300),
  visionStatement: z.string().trim().min(1, "채널 비전을 입력하세요").max(500),
  toneAndManner: z.string().trim().max(300).default(""),
  forbiddenRules: z.array(z.string().trim().min(1).max(40)).max(30).default([]),
  defaultTriggers: z.array(PsychTriggerSchema).max(4).default([]),
});
export type ChannelInput = z.infer<typeof ChannelInputSchema>;

export const GenerateRequestSchema = z.object({
  channelId: z.string().min(1),
  workingTitle: z.string().trim().min(1, "가제를 입력하세요").max(100),
  sourceSummary: z.string().trim().min(10, "요약/스크립트를 10자 이상 입력하세요").max(8000),
  keyHook: z.string().trim().min(2, "핵심 훅을 입력하세요").max(120),
  selectedTrigger: SelectedTriggerSchema.default("auto"),
});
export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;

export const VariantPatchSchema = z
  .object({
    reviewStatus: ReviewStatusSchema.optional(),
    thumbnailText: z.string().trim().min(1).max(60).optional(),
    videoTitle: z.string().trim().min(1).max(100).optional(),
    layoutConfig: LayoutConfigSchema.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "변경할 값이 없습니다");

export const FeedbackInputSchema = z.object({
  variantId: z.string().min(1),
  ctrPercent: z.number().min(0).max(100),
  impressions: z.number().int().min(0).default(0),
  creatorNotes: z.string().trim().max(2000).default(""),
  lessonLearned: z.string().trim().max(500).default(""),
});

// ───────────────────────── JSON column helpers ─────────────────────────

export function parseJsonColumn<T>(raw: string | null | undefined, schema: z.ZodType<T>, fallback: T): T {
  if (!raw) return fallback;
  try {
    const r = schema.safeParse(JSON.parse(raw));
    return r.success ? r.data : fallback;
  } catch {
    return fallback;
  }
}

export const StringArraySchema = z.array(z.string());
export const TriggerArraySchema = z.array(PsychTriggerSchema);
export const WarningArraySchema = z.array(ReadabilityWarningSchema);

export function parseLayout(raw: string | null | undefined): LayoutConfig {
  return parseJsonColumn(raw, LayoutConfigSchema, LayoutConfigSchema.parse({}));
}
