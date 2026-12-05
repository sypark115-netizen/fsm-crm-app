/**
 * Vision Lock 가드레일.
 * 금기 요소(Forbidden Rules)는 짧은 단어/구 단위로 저장되며,
 * 생성 입력과 출력 양쪽에서 대소문자·공백을 무시하고 포함 여부를 검사한다.
 */

function normalize(s: string): string {
  return s.toLowerCase().replace(/\s+/g, "");
}

/** text 안에 포함된 금기 요소 목록(원문 표기)을 반환. */
export function findForbiddenHits(text: string, rules: string[]): string[] {
  const hay = normalize(text);
  const hits = new Set<string>();
  for (const rule of rules) {
    const needle = normalize(rule);
    if (needle && hay.includes(needle)) hits.add(rule);
  }
  return [...hits];
}

/** 프롬프트에 넣을 가드레일 블록. */
export function guardrailPromptBlock(rules: string[]): string {
  if (rules.length === 0) return "금기 요소: (없음)";
  return [
    "금기 요소(Forbidden Rules) — 썸네일 문구·제목·이미지 프롬프트 어디에도 등장하면 안 됨:",
    ...rules.map((r) => `- ${r}`),
  ].join("\n");
}
