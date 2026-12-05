import { describe, expect, it, vi } from "vitest";
import { VisionLockError, generateAllAngles, generateAngle, orderTriggers } from "./pipeline";
import { mockTextGenerator } from "./ai/mock-text";
import { LayoutConfigSchema, PSYCH_TRIGGERS, type VariantDraft } from "./schemas";
import type { AngleRequest, TextGenerator } from "./ai/types";

const channel = {
  name: "퇴근후 사이드랩",
  targetAudience: "30대 직장인",
  visionStatement: "과장 없이 직접 검증한 숫자로 부업 경로를 보여준다",
  toneAndManner: "담백, 신뢰",
  forbiddenRules: ["충격", "100% 보장"],
};
const base = {
  channel,
  channelDefaults: ["desire" as const],
  workingTitle: "월 50만원 부업 3개월 실험 결과",
  sourceSummary: "퇴근 후 2시간 스마트스토어 3개월 기록, 순수익 52만원",
  keyHook: "퇴근 후 2시간 스마트스토어 수익 공개",
  lessons: [],
};

describe("orderTriggers", () => {
  it("선택 트리거가 맨 앞, 4개 모두 포함", () => {
    expect(orderTriggers("fear", [])).toEqual(["fear", "curiosity", "desire", "fun"]);
  });
  it("auto 는 채널 기본 트리거 우선", () => {
    expect(orderTriggers("auto", ["fun", "desire"])).toEqual(["fun", "desire", "curiosity", "fear"]);
  });
});

describe("generateAllAngles (mock)", () => {
  it("4가지 심리 각도를 모두 생성하고 Zod/가드레일을 통과", async () => {
    const res = await generateAllAngles({ ...base, selectedTrigger: "auto" }, mockTextGenerator, mockTextGenerator);
    expect(res.map((r) => r.trigger).sort()).toEqual([...PSYCH_TRIGGERS].sort());
    expect(res[0].trigger).toBe("desire");
    for (const r of res) {
      expect(() => LayoutConfigSchema.parse(r.layout)).not.toThrow();
      expect(r.warnings.some((w) => w.severity === "error")).toBe(false);
      expect(r.draft.thumbnailText).not.toBe(r.draft.videoTitle);
    }
  });

  it("입력에 금기 요소가 있으면 생성 전에 차단(Vision Lock)", async () => {
    await expect(
      generateAllAngles({ ...base, keyHook: "충격 수익 공개", selectedTrigger: "auto" }, mockTextGenerator, mockTextGenerator),
    ).rejects.toBeInstanceOf(VisionLockError);
  });
});

describe("generateAngle 재시도·폴백", () => {
  const req: AngleRequest = { ...base, trigger: "fear", isPrimary: true };
  const good: VariantDraft = {
    thumbnailText: "이러면 망함",
    videoTitle: "부업 시작 전 피해야 할 실수 3가지",
    visualPrompt: "dramatic red light",
    psychRationale: "손실 회피",
    layout: { anchor: "center", accentColor: "#ef4444", highlightWord: "망함" },
  };

  it("경고가 있으면 사유를 피드백으로 1회 재시도하고 더 나은 결과 채택", async () => {
    const fn = vi
      .fn<TextGenerator["generateAngle"]>()
      .mockResolvedValueOnce({ ...good, thumbnailText: "충격 실수 공개합니다 지금 바로 확인" })
      .mockResolvedValueOnce(good);
    const live: TextGenerator = { name: "live", generateAngle: fn };
    const r = await generateAngle(live, mockTextGenerator, req);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn.mock.calls[1][0].retryFeedback).toContain("금기");
    expect(r.draft.thumbnailText).toBe("이러면 망함");
    expect(r.warnings).toEqual([]);
  });

  it("AI 출력이 스키마를 어기면 Mock 으로 폴백", async () => {
    const bad: TextGenerator = { name: "live", generateAngle: async () => ({ nope: true }) as unknown as VariantDraft };
    const r = await generateAngle(bad, mockTextGenerator, req);
    expect(r.generator).toBe("mock(fallback)");
    expect(r.draft.psychRationale).toContain("Mock 대체");
  });
});

describe("extractKeywords", () => {
  it("훅에서 가장 구체적인 단어를 핵심으로, 숫자는 단위와 함께", async () => {
    const { extractKeywords } = await import("./ai/mock-text");
    const k = extractKeywords("퇴근 후 2시간 스마트스토어 수익 공개", "월 50만원 부업 3개월 실험 결과");
    expect(k.core).toBe("스마트스토어");
    expect(k.second).not.toBe("스마트스토어");
    expect(k.num).toBe("2시간");
  });
});
