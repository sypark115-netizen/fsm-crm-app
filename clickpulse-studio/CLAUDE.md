# ClickPulse Studio — 개발 기준

## 제품 목표
단순 이미지 생성기가 아니다. 시청자의 **클릭 심리 트리거(호기심·두려움·욕망·재미)** 를 자극하는
썸네일 문구 + 영상 제목 한 쌍을 만들고, 크리에이터가 **모바일 환경에서 빠르게 검수·선별(Human-on-the-Loop)**
하도록 돕는 CTR 최적화 스튜디오다. 흐름: `/vision` → `/studio` → `/review/[projectId]` → `/history` → (회고가 다음 생성에 반영).

## 절대 원칙
1. **Vision Lock** — 모든 생성은 채널 비전과 금기 요소(Forbidden Rules) 가드레일을 먼저 통과한다.
   - 채널이 없으면 생성 화면 자체를 막는다. 입력(가제·훅)에 금기 요소가 있으면 생성 전 422로 차단(`assertVisionLock`).
   - 출력(문구·제목·이미지 프롬프트)의 금기 요소는 `severity: "error"` 경고 → 최종 채택(Select) 불가(서버 409 + UI 비활성).
   - 금기 요소를 프롬프트에 "Avoid: X" 형태로 나열하지 않는다(이미지 모델이 그려 넣고, 가드레일 검사에도 걸림).
2. **Pairing First** — 썸네일 문구와 제목은 중복되지 않고 서로 보완하는 한 쌍. 썸네일 = 감정/질문, 제목 = 맥락/검색 키워드.
   단어 50% 이상 중복은 경고.
3. **Zero Friction Review** — 무검증 업로드(Meat Proxy)를 막기 위해 360px 모바일 피드 시뮬레이터와 가독성 경고가 검수 화면의 최우선 UI다.
   에디터·시뮬레이터·PNG 내보내기는 **같은 렌더 함수**(`lib/render.ts`)를 써서 "보이는 것 = 내보내는 것"을 보장한다.
   - 검수 화면 배치: 데스크톱은 좌측 시안 카드 / 우측 시뮬레이터+에디터, **모바일(lg 미만)은 시뮬레이터 → 시안 카드 → 에디터** 순서.
     폰에서는 베젤 없이 실제 360px 로 그리고, 시안을 탭하면 시뮬레이터로 스크롤한다. 페이지 가로 스크롤이 생기면 안 된다.

## 가독성 규칙 (`lib/readability.ts` 가 단일 원천)
| 코드 | 조건 | 심각도 |
|---|---|---|
| `too_long` | 썸네일 문구 **공백 제외** 18자 초과 | warn |
| `too_many_words` | 4단어 초과 | warn |
| `title_overlap` | 썸네일 단어 중 제목에도 있는 비율 ≥ 50% (2글자 이상은 부분일치 — 한국어 조사 대응) | warn |
| `mobile_font_small` | 360px 피드 환산 글자 높이 < 14px | warn |
| `forbidden_rule` | 금기 요소 포함 (대소문자·공백 무시) | **error** |
| `empty_text` | 문구 없음 | **error** |

클라이언트는 편집 중 실시간으로 같은 함수를 돌리고, 서버는 PATCH 때 **반드시 재계산**한다(클라이언트 결과를 신뢰하지 않음).

## 코딩 규칙
- **Realistic Mock 기본 지원**: `.env.local` 에 키가 없어도 전체 플로우·가독성 검사·캔버스 렌더링·PNG 내보내기가 동작해야 한다.
  - `ANTHROPIC_API_KEY` 있으면 `lib/ai/anthropic-text.ts`(Claude, structured output), 없으면 `lib/ai/mock-text.ts`.
  - `OPENAI_API_KEY` 있으면 `lib/ai/openai-image.ts`(`data/images/*.png` 저장 → `/api/images/[name]`), 없으면 `lib/ai/mock-image.ts`(SVG data URL).
  - 선택은 `lib/ai/index.ts` 한 곳에서만. 새 공급자는 `TextGenerator` / `ImageGenerator` 인터페이스를 구현해 추가한다.
  - 실 API 호출이 실패하면 그 각도만 Mock 으로 폴백하고 근거 문구에 `[실 API 오류로 Mock 대체]` 를 남긴다. 조용히 숨기지 않는다.
- **모든 AI 출력은 Zod 로 검증**: `VariantDraftSchema.parse()` 를 통과하지 못한 출력은 저장하지 않는다. API 입력도 전부 Zod(`lib/schemas.ts`).
- SQLite 는 enum/Json 컬럼을 쓰지 않는다 → Prisma 에선 `String`, 허용 값·JSON 구조는 `lib/schemas.ts` 가 SSOT. 읽을 땐 `parseJsonColumn` / `serialize*` 로만.
- 생성 파이프라인 순수 로직은 `lib/pipeline.ts`(DB 비의존, 테스트 대상), DB 오케스트레이션은 `lib/service.ts`.
- 4각도는 항상 모두 생성(`Promise.all` 병렬). 사용자가 고른 트리거는 "주력"으로 맨 앞. `auto` 는 채널 `defaultTriggers` 순서.
- 경고가 있으면 실패 사유를 `retryFeedback` 으로 넣어 **1회 재시도** 후 더 나은 쪽 채택.
- 학습 루프: `/history` 의 `lessonLearned` 를 CTR 내림차순 최대 5개 생성 컨텍스트에 주입(`getTopLessons`).
- 프로젝트당 최종 채택(`selected`)은 1개. 새로 채택하면 기존 채택은 `shortlisted` 로 강등, 프로젝트 `approved`. 성과 기록 시 `published`.
- 누끼(PNG) 레이어는 로컬 object URL 로만 사용하고 서버에 업로드하지 않는다.
- 이 앱은 상위 `fsm-crm-app` 과 독립된 Next.js 15 프로젝트다. 상위 tsconfig/eslint 는 이 폴더를 제외한다.

## 검증 명령
```bash
npm run db:push     # prisma db push
npm run typecheck   # tsc --noEmit
npm test            # vitest (가독성·가드레일·파이프라인)
npm run build
```
