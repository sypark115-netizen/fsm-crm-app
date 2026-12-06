---
name: film-frame-keyword
description: 영상·쇼츠·카드뉴스 영상에서 핵심 키워드나 개념을 강조하는 그래픽 장면을 만든다. 필름 스트립/필름 프레임 질감(스프로킷 구멍, 그레인, 플리커, 게이트 흔들림)으로 키워드 프레임에 멈춰 확대하는 장면, 또는 키노트·파워포인트 슬라이드처럼 텍스트·카드·도형이 밀려나고(push) 변형(morph)되고 뒤집히며(flip) 제자리로 이동(magic move)하는 장면. "필름 효과로 키워드 강조", "필름 프레임 질감", "슬라이드 전환처럼", "PPT처럼 카드가 넘어가게", "키노트 매직무브", "핵심 단어 강조 장면", "쇼츠에 키워드 모션" 같은 요청에 사용한다. HyperFrames(/hyperframes) 위에서 동작하며 MP4로 렌더한다.
---

# film-frame-keyword

핵심 키워드를 **필름 프레임 질감** 또는 **프레젠테이션 슬라이드 전환**으로 강조하는 장면을 만드는 스킬.
렌더 엔진은 HyperFrames(HTML → 결정적 MP4)다. 이 스킬을 쓰기 전에 반드시 `/hyperframes` 스킬을 먼저 읽고 그 계약(Contract)을 지킨다.

## 준비물 (설치 확인)

- `/hyperframes` 스킬(플러그인 `hyperframes@hyperframes`)과 Node.js 22.19 이상, FFmpeg.
- 한글 폰트: 프로젝트 `assets/fonts/` 에 `Pretendard-ExtraBold.woff2`, `Pretendard-Medium.woff2`.
  이 스킬 폴더의 `assets/fonts/` 에 설치 스크립트가 받아 두었으면 거기서 복사한다. 없으면 사용자에게 알리고 Noto Sans KR 등 다른 한글 woff2 로 `@font-face` 를 바꾼다(HyperFrames 내장 폰트에는 한글이 없다).

## 장면 템플릿 (assets/)

| 파일 | 장면 | 길이 |
| --- | --- | --- |
| `film-strip.html` | 필름 스트립이 흘러오다 키워드 프레임에 멈춤 → 그 프레임으로 줌인 → 형광펜 밑줄 + 보조 문구. 그레인·플리커·게이트 흔들림·스크래치 포함 | 6초 |
| `keynote-slide.html` | 슬라이드1(제목+카드 3장 등장) → 키노트 푸시 전환 → 도형이 키워드 알약으로 모프 → 숫자 카드 플립 → 키워드 매직 무브 + 마무리 문구 | 6초 |
| `index.example.html` | 두 장면을 이어 붙인 루트 컴포지션 예시 | 12초 |

변수(키워드, 보조 문구, 카드 문구, 강조색)는 각 파일 맨 위 주석과 `data-composition-variables` 에 적혀 있다. 문구만 바꿀 때는 호스트의 `data-variable-values` 로 바꾸고, 템플릿 내부는 건드리지 않는다.

## 작업 순서

1. 요청에서 **강조할 키워드 1개**와 앞뒤 맥락(앞 프레임 단어 3개, 뒤 1개 / 또는 문제 카드 3장, 숫자 3개)을 뽑는다. 키워드는 한 줄 12자 이내로 줄인다. 근거 없는 숫자는 만들지 말고 사용자에게 묻는다.
2. 형식 선택: 감성·회고·다큐 톤이면 `film-strip`, 설명·제안·영업 톤이면 `keynote-slide`, 둘 다면 순서대로 이어 붙인다. 세로(9:16) 쇼츠면 `data-width="1080" data-height="1920"` 로 바꾸고 `/hyperframes` 의 `references/types/vertical.md` 를 따라 레이아웃 수치를 다시 잡는다.
3. 새 프로젝트: `npx hyperframes init <dir> --skip-skills --skill=hyperframes` (CLI 실행 방식은 `/hyperframes` 의 plugin-installation 규칙대로). 템플릿을 `compositions/` 로, 폰트를 `assets/fonts/` 로 복사하고 `index.html` 을 `index.example.html` 구조로 만든다.
4. 레지스트리에 이미 있는 전환·카드는 직접 짜지 말고 가져다 쓴다(`/hyperframes-registry`): `page-slide`, `line-by-line-slide`, `grid-card-assemble`, `card-resize`, `zoom-through-transition`, `transitions-3d`, `titlecard-lockup`, `spotlight-card`.
5. `npx hyperframes check --json` → 오류 모두 수정. `npx hyperframes snapshot --review` 로 키 프레임을 직접 보고 확인한다: 키워드가 80% 타이틀 세이프 안에 있는지, 줌인 후 글자가 잘리지 않는지, 밑줄이 글자 뒤에 깔리는지.
6. 사용자가 미리보기를 승인하면 렌더한다.

## 지켜야 할 규칙

- 결정성: `Math.random()`, `Date.now()`, 타이머, `repeat: -1` 금지. 그레인은 `feTurbulence` 의 `seed` 를 `steps()` 로 트윈, 플리커·흔들림은 고정 배열 값을 `tl.set` 으로 찍는다(템플릿 방식 그대로).
- GSAP 가 움직이는 요소에 CSS `transform` 을 쓰지 않는다. 흔들림(#fs-weave)과 이동·확대(#fs-strip)처럼 **역할별로 래퍼를 분리**한다.
- `.clip` 요소 자체의 display/visibility 를 트윈하지 않는다. 자식을 움직인다.
- `from` 대신 `fromTo` 를 쓴다(장면 재시크 시 드리프트 방지).
- 강조는 한 장면에 하나. 키워드 외 텍스트는 채도·크기를 낮춰 대비를 만든다.
- 실사 영상 위에 필름 질감을 씌울 때 그레이드·그레인은 CSS 필터가 아니라 `npx hyperframes media-treatment`(`/media-use`)로 한다. 이 템플릿의 오버레이 질감은 그래픽 장면 전용이다.

## 변형 아이디어

- 필름: 키워드 프레임만 컬러, 나머지 흑백 / 프레임 번호를 날짜로 바꿔 연혁 표현 / 스트립을 세로로 돌려 쇼츠용 롤.
- 슬라이드: 카드 3장 → 하나로 합쳐지는 `grid-card-assemble` / 키워드를 `zoom-through-transition` 으로 뚫고 다음 장면 진입.
