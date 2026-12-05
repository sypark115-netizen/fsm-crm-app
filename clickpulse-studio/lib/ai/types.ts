import type { PsychTrigger, TextAnchor, VariantDraft } from "../schemas";

export interface ChannelContext {
  name: string;
  targetAudience: string;
  visionStatement: string;
  toneAndManner: string;
  forbiddenRules: string[];
}

export interface AngleRequest {
  channel: ChannelContext;
  workingTitle: string;
  sourceSummary: string;
  keyHook: string;
  trigger: PsychTrigger;
  /** 사용자가 고른 주력 트리거인지 */
  isPrimary: boolean;
  /** /history 에서 성과가 좋았던 회고 메모 */
  lessons: string[];
  /** 가드레일·가독성 재시도 시 직전 실패 사유 */
  retryFeedback?: string;
}

/** 한 심리 각도에 대한 썸네일 문구 + 제목 쌍을 생성. 반환값은 호출자가 Zod로 재검증한다. */
export interface TextGenerator {
  readonly name: string;
  generateAngle(req: AngleRequest): Promise<VariantDraft>;
}

export interface ImageRequest {
  id: string;
  visualPrompt: string;
  trigger: PsychTrigger;
  accentColor: string;
  /** 문구 위치 — 피사체는 반대편에 배치해 문구와 겹치지 않게 한다 */
  textAnchor: TextAnchor;
}

/** 배경 이미지 생성. 반환값은 <img>/<canvas> 에서 바로 쓸 수 있는 URL. */
export interface ImageGenerator {
  readonly name: string;
  generate(req: ImageRequest): Promise<string>;
}
