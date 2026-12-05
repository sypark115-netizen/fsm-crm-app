import type { LayoutConfig, ReadabilityWarning } from "./schemas";
import { findForbiddenHits } from "./guardrails";

export const MAX_THUMB_CHARS = 18;
export const MAX_THUMB_WORDS = 4;
export const MAX_TITLE_OVERLAP = 0.5;
/** 360px 폭 피드에서 글자 높이가 이보다 작으면 엄지 스크롤 중 읽히지 않는다. */
export const MIN_MOBILE_FONT_PX = 14;
export const FEED_WIDTH = 360;
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

/** 공백 제외 글자 수 — 줄바꿈/띄어쓰기로 길이를 속이지 못하게 한다. */
export function charCount(text: string): number {
  return Array.from(text.replace(/\s+/g, "")).length;
}

/** 단어 분리: 공백 기준, 문장부호 제거. */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * 썸네일 단어 중 제목에도 등장하는 비율.
 * 한국어 조사("월급이" vs "월급")를 고려해 2글자 이상 토큰은 부분 포함도 중복으로 본다.
 */
export function titleOverlapRatio(thumbnailText: string, videoTitle: string): number {
  const thumb = tokenize(thumbnailText);
  if (thumb.length === 0) return 0;
  const titleTokens = tokenize(videoTitle);
  const titleJoined = titleTokens.join(" ");
  const hits = thumb.filter(
    (t) => titleTokens.includes(t) || (Array.from(t).length >= 2 && titleJoined.includes(t)),
  ).length;
  return hits / thumb.length;
}

export function checkReadability(
  thumbnailText: string,
  videoTitle: string,
  opts: { forbiddenRules?: string[]; layout?: Pick<LayoutConfig, "fontSize"> } = {},
): ReadabilityWarning[] {
  const warnings: ReadabilityWarning[] = [];
  const text = thumbnailText.trim();

  if (!text) {
    warnings.push({ code: "empty_text", severity: "error", message: "썸네일 문구가 비어 있습니다." });
    return warnings;
  }

  const chars = charCount(text);
  if (chars > MAX_THUMB_CHARS) {
    warnings.push({
      code: "too_long",
      severity: "warn",
      message: `썸네일 문구 ${chars}자 — ${MAX_THUMB_CHARS}자 초과. 모바일 피드에서 0.5초 안에 읽히지 않습니다.`,
    });
  }

  const words = tokenize(text).length;
  if (words > MAX_THUMB_WORDS) {
    warnings.push({
      code: "too_many_words",
      severity: "warn",
      message: `${words}단어 — ${MAX_THUMB_WORDS}단어 초과. 핵심 단어만 남기세요.`,
    });
  }

  const overlap = titleOverlapRatio(text, videoTitle);
  if (overlap >= MAX_TITLE_OVERLAP) {
    warnings.push({
      code: "title_overlap",
      severity: "warn",
      message: `제목과 단어 ${Math.round(overlap * 100)}% 중복 — 썸네일과 제목은 서로 보완해야 합니다(Pairing First).`,
    });
  }

  if (opts.layout) {
    const mobilePx = (opts.layout.fontSize * FEED_WIDTH) / CANVAS_W;
    if (mobilePx < MIN_MOBILE_FONT_PX) {
      warnings.push({
        code: "mobile_font_small",
        severity: "warn",
        message: `360px 피드에서 글자 높이 약 ${mobilePx.toFixed(1)}px — ${MIN_MOBILE_FONT_PX}px 미만이라 축소 시 안 보입니다.`,
      });
    }
  }

  const hits = findForbiddenHits(`${text} ${videoTitle}`, opts.forbiddenRules ?? []);
  if (hits.length > 0) {
    warnings.push({
      code: "forbidden_rule",
      severity: "error",
      message: `채널 금기 요소 위반(Vision Lock): ${hits.join(", ")}`,
    });
  }

  return warnings;
}

export function hasBlockingWarning(warnings: ReadabilityWarning[]): boolean {
  return warnings.some((w) => w.severity === "error");
}
