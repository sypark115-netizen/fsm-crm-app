import { describe, expect, it } from "vitest";
import { charCount, checkReadability, titleOverlapRatio } from "./readability";
import { findForbiddenHits } from "./guardrails";

const codes = (ws: { code: string }[]) => ws.map((w) => w.code).sort();

describe("checkReadability", () => {
  it("짧고 제목과 다른 문구는 통과", () => {
    expect(checkReadability("이게 진짜였다", "3개월 부업 기록으로 확인한 사실")).toEqual([]);
  });

  it("공백 제외 18자 초과 시 too_long", () => {
    const t = "가나다라마바사아자차카타파하가나다라마"; // 19자
    expect(charCount(t)).toBe(19);
    expect(codes(checkReadability(t, "제목"))).toContain("too_long");
    expect(codes(checkReadability("가나다라마바사아자차카타파하가나다라", "제목"))).not.toContain("too_long"); // 18자
  });

  it("4단어 초과 시 too_many_words", () => {
    expect(codes(checkReadability("하나 둘 셋 넷 다섯", "제목"))).toContain("too_many_words");
    expect(codes(checkReadability("하나 둘 셋 넷", "제목"))).not.toContain("too_many_words");
  });

  it("제목과 단어 50% 이상 중복 시 title_overlap (조사 포함 부분일치)", () => {
    expect(titleOverlapRatio("월급 공개", "월급이 얼마인지 공개합니다")).toBe(1);
    expect(codes(checkReadability("월급 진실", "제 월급을 보여드립니다"))).toContain("title_overlap");
    expect(codes(checkReadability("이러면 망함", "부업 시작 전 피해야 할 실수"))).not.toContain("title_overlap");
  });

  it("금기 요소는 error 로 차단", () => {
    const ws = checkReadability("충격 반전", "제목", { forbiddenRules: ["충격"] });
    expect(ws.find((w) => w.code === "forbidden_rule")?.severity).toBe("error");
  });

  it("모바일 축소 시 글자가 너무 작으면 경고", () => {
    expect(codes(checkReadability("작다", "제목", { layout: { fontSize: 40 } }))).toContain("mobile_font_small");
    expect(codes(checkReadability("크다", "제목", { layout: { fontSize: 140 } }))).not.toContain("mobile_font_small");
  });
});

describe("findForbiddenHits", () => {
  it("대소문자·공백 무시", () => {
    expect(findForbiddenHits("100 % 보장 수익", ["100%보장"])).toEqual(["100%보장"]);
    expect(findForbiddenHits("CLICKBAIT title", ["clickbait"])).toEqual(["clickbait"]);
  });
});
