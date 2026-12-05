import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { TRIGGER_META, VariantDraftSchema, type VariantDraft } from "../schemas";
import { guardrailPromptBlock } from "../guardrails";
import { MAX_THUMB_CHARS, MAX_THUMB_WORDS } from "../readability";
import type { AngleRequest, TextGenerator } from "./types";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

let client: Anthropic | null = null;
function getClient(): Anthropic {
  client ??= new Anthropic();
  return client;
}

/** 채널/규칙 블록은 요청마다 동일 → 프롬프트 캐시 대상. 각도별 입력은 user 메시지로 분리. */
function systemPrompt(req: AngleRequest): string {
  const c = req.channel;
  return [
    "당신은 한국 유튜브 CTR 최적화 카피라이터다. 하나의 심리 각도에 대해 '썸네일 문구 + 영상 제목' 한 쌍을 설계한다.",
    "",
    "## 채널 비전 (Vision Lock — 모든 출력이 먼저 통과해야 하는 기준)",
    `채널명: ${c.name}`,
    `타깃 시청자: ${c.targetAudience}`,
    `비전: ${c.visionStatement}`,
    `톤앤매너: ${c.toneAndManner || "(지정 없음)"}`,
    guardrailPromptBlock(c.forbiddenRules),
    "",
    "## 설계 규칙",
    `- thumbnailText: 공백 제외 ${MAX_THUMB_CHARS}자 이하, ${MAX_THUMB_WORDS}단어 이하. 360px 모바일 피드에서 0.5초 안에 읽혀야 한다.`,
    "- Pairing First: 썸네일 문구와 제목은 같은 말을 반복하지 않는다(단어 중복 50% 미만). 썸네일은 감정/질문, 제목은 맥락/검색 키워드를 맡아 서로 보완한다.",
    "- videoTitle: 100자 이하, 앞 30자 안에 핵심 키워드. 허위·과장 낚시는 채널 신뢰를 깎으므로 금지.",
    "- visualPrompt: 이미지 생성 모델용 영어 프롬프트. 이미지 안에 글자를 넣지 말고, 문구가 들어갈 여백 위치를 명시. 금기 요소는 언급조차 하지 말 것(\"avoid X\" 형태로도 쓰지 말 것).",
    "- psychRationale: 이 조합이 타깃 시청자의 어떤 클릭 심리를 왜 자극하는지 한국어 2~3문장.",
    "- layout.anchor: 문구 위치(left|right|center|top|bottom), layout.accentColor: #RRGGBB, layout.highlightWord: 강조할 단어(문구 안의 단어).",
  ].join("\n");
}

function userPrompt(req: AngleRequest): string {
  const meta = TRIGGER_META[req.trigger];
  const lines = [
    `심리 각도: ${meta.label} (${req.trigger}) — ${meta.desc}${req.isPrimary ? " [크리에이터가 고른 주력 각도]" : ""}`,
    `가제: ${req.workingTitle}`,
    `핵심 훅: ${req.keyHook}`,
    "",
    "<영상 요약/스크립트>",
    req.sourceSummary,
    "</영상 요약/스크립트>",
  ];
  if (req.lessons.length) {
    lines.push("", "## 과거 성과 회고 (높은 CTR 순, 참고만 하고 그대로 베끼지 말 것)", ...req.lessons.map((l) => `- ${l}`));
  }
  if (req.retryFeedback) {
    lines.push("", `## 직전 시안이 검수에서 반려됨 — 다음 문제를 반드시 고쳐라`, req.retryFeedback);
  }
  return lines.join("\n");
}

export const anthropicTextGenerator: TextGenerator = {
  name: `anthropic:${MODEL}`,
  async generateAngle(req: AngleRequest): Promise<VariantDraft> {
    const response = await getClient().beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      // 거절(refusal) 시 서버 측에서 자동으로 대체 모델이 이어서 응답
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: betaZodOutputFormat(VariantDraftSchema) },
      system: [{ type: "text", text: systemPrompt(req), cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: userPrompt(req) }],
    });

    if (response.stop_reason === "refusal") {
      throw new Error(`모델이 생성을 거절했습니다 (${response.stop_details?.category ?? "unknown"})`);
    }
    // parsed_output 이 있어도 앱 스키마로 한 번 더 검증 (AI 출력은 항상 Zod 통과)
    return VariantDraftSchema.parse(response.parsed_output);
  },
};
