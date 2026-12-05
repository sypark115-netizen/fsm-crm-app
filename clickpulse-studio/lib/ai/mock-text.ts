import type { PsychTrigger, TextAnchor, VariantDraft } from "../schemas";
import { checkReadability } from "../readability";
import type { AngleRequest, TextGenerator } from "./types";

/**
 * Realistic Mock 텍스트 생성기.
 * - 입력(핵심 훅/가제/요약)에서 키워드를 뽑아 트리거별 실전형 카피 템플릿에 채운다.
 * - 여러 후보 중 가독성·가드레일을 통과하는 첫 후보를 고른다(실제 LLM 루프와 동일한 계약).
 * - 같은 입력이면 같은 결과(시드 고정)라 테스트가 안정적이다.
 */

const STOPWORDS = new Set(["the", "a", "an", "및", "그리고", "하는", "있는", "없는", "위한", "대한", "이", "그", "저", "것", "수"]);

function seedFrom(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** 조사 제거한 핵심 키워드 2개와 숫자. 훅에서 가장 구체적인(긴) 명사형 단어를 핵심으로 본다. */
export function extractKeywords(keyHook: string, workingTitle: string): { core: string; second: string; num: string } {
  const strip = (w: string) => w.replace(/(은|는|이|가|을|를|의|에|로|으로|와|과|도|만|에서|까지|부터)$/u, "");
  const words = (t: string) =>
    t
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .map(strip)
      .filter((w) => w && !STOPWORDS.has(w) && !/\d/.test(w) && Array.from(w).length >= 2 && Array.from(w).length <= 6);
  const longestFirst = (ws: string[]) => [...ws].sort((a, b) => Array.from(b).length - Array.from(a).length);
  const hookWords = longestFirst(words(keyHook));
  const titleWords = longestFirst(words(workingTitle));
  const core = hookWords[0] ?? titleWords[0] ?? "이것";
  const second = [...titleWords, ...hookWords].find((w) => w !== core) ?? "";
  const num = (`${keyHook} ${workingTitle}`.match(/\d+(?:[.,]\d+)?\s*(?:만원|만|원|%|배|일|개월|달|kg|시간|분)?/u)?.[0] ?? "").replace(/\s+/g, "");
  return { core, second, num };
}

type Template = { thumb: string; title: string; highlight: string };

function templates(trigger: PsychTrigger, k: ReturnType<typeof extractKeywords>, workingTitle: string): Template[] {
  const { core, second, num } = k;
  const n = num || "3가지";
  const s2 = second || "결과";
  switch (trigger) {
    case "curiosity":
      return [
        { thumb: `${core}의 반전`, title: `${workingTitle}, 직접 해보니 예상과 완전히 달랐습니다`, highlight: "반전" },
        { thumb: `아무도 안 알려준 ${core}`, title: `${workingTitle} — 끝까지 보면 이유를 알게 됩니다`, highlight: "아무도" },
        { thumb: "이게 진짜였다", title: `${core} ${s2}, 3개월 기록으로 확인한 사실`, highlight: "진짜" },
      ];
    case "fear":
      return [
        { thumb: `${core} 이러면 망함`, title: `${workingTitle} 전에 반드시 피해야 할 실수 ${n}`, highlight: "망함" },
        { thumb: "지금 멈추세요", title: `${core} 시작하는 분들이 가장 많이 잃는 지점`, highlight: "멈추세요" },
        { thumb: `${core} 함정 주의`, title: `모르고 하면 손해 보는 ${s2} 이야기`, highlight: "주의" },
      ];
    case "desire":
      return [
        { thumb: num ? `${num} 달성` : `${core} 성공 공식`, title: `${workingTitle} | 처음부터 따라 할 수 있는 로드맵`, highlight: num || "성공" },
        { thumb: `${core} 이렇게 끝`, title: `${s2}까지 가장 빠른 길, 제가 쓴 방법 그대로`, highlight: "끝" },
        { thumb: "인생이 바뀐 습관", title: `${workingTitle}: 바뀐 숫자를 전부 공개합니다`, highlight: "바뀐" },
      ];
    case "fun":
      return [
        { thumb: "ㅋㅋ 이게 되네?", title: `${workingTitle} (진지하게 했는데 웃겼던 순간들)`, highlight: "되네?" },
        { thumb: `${core} 대환장`, title: `계획대로 된 게 하나도 없는 ${s2} 도전기`, highlight: "대환장" },
        { thumb: "이걸 왜 했지", title: `${core} 해봤습니다… 결과는 영상에서`, highlight: "왜" },
      ];
  }
}

const RATIONALE: Record<PsychTrigger, (aud: string, core: string) => string> = {
  curiosity: (aud, core) =>
    `${aud}에게 '${core}'의 결말을 숨겨 정보 공백(Information Gap)을 만든다. 썸네일은 질문만 던지고 제목이 맥락을 보완해 클릭 외에는 답을 얻을 방법이 없게 설계.`,
  fear: (aud, core) =>
    `손실 회피 편향을 이용. ${aud}가 '${core}'에서 이미 겪었거나 겪을 수 있는 손해를 짧게 경고하고, 제목은 구체적 해결 단서를 제시해 불안 → 안도 경로를 만든다(과장·허위 공포는 금지).`,
  desire: (aud, core) =>
    `${aud}가 원하는 '${core}'의 도달 상태를 숫자/결과로 시각화해 자기 투영을 유도. 제목은 '따라 할 수 있다'는 실행 가능성으로 욕망을 행동으로 연결.`,
  fun: (aud, core) =>
    `의외성과 가벼운 톤으로 피드 스크롤 중 긴장을 풀어준다. ${aud}에게 '${core}'를 부담 없이 소비할 콘텐츠로 포지셔닝하고, 제목은 상황을 설명해 재미의 맥락을 보완.`,
};

const ANCHOR_BY_TRIGGER: Record<PsychTrigger, TextAnchor> = {
  curiosity: "left",
  fear: "center",
  desire: "right",
  fun: "top",
};
const ACCENT_BY_TRIGGER: Record<PsychTrigger, string> = {
  curiosity: "#38bdf8",
  fear: "#ef4444",
  desire: "#facc15",
  fun: "#a78bfa",
};
const MOOD: Record<PsychTrigger, string> = {
  curiosity: "mysterious cinematic lighting, partially hidden subject, dark vignette, single spotlight",
  fear: "high-contrast dramatic red rim light, tense atmosphere, warning tone",
  desire: "bright golden-hour glow, aspirational premium setting, clean composition",
  fun: "vivid saturated pop colors, playful exaggerated expression, energetic composition",
};

export function buildVisualPrompt(req: AngleRequest, anchor: TextAnchor): string {
  const space = anchor === "left" ? "right two-thirds" : anchor === "right" ? "left two-thirds" : "lower area";
  // 금기 요소를 "Avoid: X" 처럼 프롬프트에 나열하지 않는다 — 이미지 모델은 부정문 속 단어도 그려 넣는 경향이 있고,
  // 프롬프트 자체가 가드레일 검사에 걸린다. 대신 채널 톤만 긍정형으로 전달한다.
  return (
    `YouTube thumbnail background, 16:9, about "${req.keyHook}". ${MOOD[req.trigger]}. ` +
    `Main subject placed in the ${space}, leave clear negative space for large headline text. ` +
    `Tone: ${req.channel.toneAndManner || "clean"}. No text, no letters, no logos in the image.`
  );
}

export const mockTextGenerator: TextGenerator = {
  name: "mock",
  async generateAngle(req: AngleRequest): Promise<VariantDraft> {
    const k = extractKeywords(req.keyHook, req.workingTitle);
    const cands = templates(req.trigger, k, req.workingTitle);
    const offset = seedFrom(`${req.keyHook}|${req.workingTitle}|${req.trigger}`) % cands.length;
    const ordered = cands.map((_, i) => cands[(i + offset) % cands.length]);
    const pick =
      ordered.find((c) => checkReadability(c.thumb, c.title, { forbiddenRules: req.channel.forbiddenRules }).length === 0) ??
      ordered.find(
        (c) =>
          !checkReadability(c.thumb, c.title, { forbiddenRules: req.channel.forbiddenRules }).some(
            (w) => w.severity === "error",
          ),
      ) ??
      ordered[0];

    const anchor = ANCHOR_BY_TRIGGER[req.trigger];
    const lessonNote = req.lessons.length ? ` 과거 회고 반영: "${req.lessons[0]}".` : "";
    return {
      thumbnailText: pick.thumb,
      videoTitle: pick.title.slice(0, 100),
      visualPrompt: buildVisualPrompt(req, anchor),
      psychRationale: RATIONALE[req.trigger](req.channel.targetAudience || "타깃 시청자", k.core) + lessonNote,
      layout: { anchor, accentColor: ACCENT_BY_TRIGGER[req.trigger], highlightWord: pick.highlight },
    };
  },
};
