# motion-kit — 키워드 강조 모션 그래픽 (필름 프레임 · 슬라이드 전환)

핵심 키워드나 개념을 **필름 스트립/필름 프레임 질감** 또는 **키노트·파워포인트식 슬라이드 전환**(텍스트·카드·도형이 밀려나고 변형되고 뒤집힘)으로 강조하는 영상 장면을 Claude Code에서 만들기 위한 설치 묶음입니다.

![미리보기](preview.png)

위: `film-strip` 장면 (스트립 흐름 → 키워드 프레임 정지 → 줌인 → 형광펜 밑줄). 아래: `keynote-slide` 장면 (카드 등장 → 푸시 전환 → 도형 모프 → 숫자 카드 플립 → 매직 무브).

## 무엇이 설치되나

| 구성 | 출처 | 역할 | 라이선스 |
| --- | --- | --- | --- |
| **HyperFrames** 플러그인 (`/hyperframes`, `/slideshow`, `/hyperframes-registry` 등) | [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | 렌더 엔진. HTML+GSAP 를 프레임 단위로 MP4 렌더. 레지스트리에 `page-slide`, `line-by-line-slide`, `grid-card-assemble`, `zoom-through-transition`, `transitions-3d` 같은 슬라이드·카드 전환 부품 포함 | Apache-2.0 |
| **Bang Motion** 플러그인 (`/bang-motion`) | [bangtutorial/bang-motion](https://github.com/bangtutorial/bang-motion) | 오프너·키네틱 타이포·설명 영상 스타일 규칙 | MIT |
| **kinetic-typography** 스킬 | [iart-ai/kinetic-typography-skills](https://github.com/iart-ai/kinetic-typography-skills) | 글자 단위 분할 등장, 스태거, 타이틀 카드 기법 | MIT |
| **film-frame-keyword** 스킬 (이 저장소) | `skills/film-frame-keyword` | 필름 스트립 질감 + 키노트식 전환 **완성 템플릿 2종**과 작업 절차. 이 기능만 다루는 공개 스킬은 찾지 못해 직접 만듦 | — |
| Pretendard 폰트 (설치 시 다운로드) | [orioncactus/pretendard](https://github.com/orioncactus/pretendard) | 한글 렌더용 (HyperFrames 내장 폰트에는 한글이 없음) | OFL-1.1 |
| (선택) Remotion 공식 스킬 | [remotion-dev/skills](https://github.com/remotion-dev/skills) | React 기반 대안 엔진. `-WithRemotion` 으로 설치. Remotion 은 회사 규모에 따라 유료 라이선스가 필요할 수 있음 | Remotion License |

## 설치 (내 PC)

먼저 이 저장소를 PC로 받습니다.

```bash
git clone https://github.com/sypark115-netizen/fsm-crm-app
cd fsm-crm-app
git checkout claude/clever-cannon-nnef79
cd tools/motion-kit
```

**Windows** (PowerShell):

```powershell
powershell -ExecutionPolicy Bypass -File .\install-windows.ps1
# Remotion 까지:  ... -File .\install-windows.ps1 -WithRemotion
```

**macOS / Linux**:

```bash
bash install-mac-linux.sh            # Remotion 까지: --with-remotion
```

스크립트가 하는 일:

1. Node.js 22.19+, Git, FFmpeg 확인 → 없으면 설치 (Windows: winget, macOS: brew)
2. `claude plugin` 으로 HyperFrames, Bang Motion 플러그인 설치
3. kinetic-typography, film-frame-keyword 스킬을 `~/.claude/skills/` 에 복사
4. Pretendard 폰트를 film-frame-keyword 스킬 폴더에 다운로드

`claude` 명령이 PATH 에 없으면 스크립트가 Claude Code 안에서 입력할 `/plugin ...` 명령을 대신 출력합니다.

## 사용

설치 후 Claude Code 를 새로 시작하고 이렇게 요청합니다.

- `/film-frame-keyword 필름 프레임 효과로 '골든타임 48시간'을 강조하는 6초 장면 만들어줘`
- `키노트 슬라이드처럼 카드가 넘어가면서 '48시간 회신'이 강조되는 영상 만들어줘`
- `쇼츠(9:16)로, 필름 스트립 → 슬라이드 전환 순서로 12초짜리 만들어줘`

Claude 는 HyperFrames 프로젝트를 만들고, 템플릿을 복사해 문구를 바꾸고, `check` → 스냅샷 확인 → 미리보기(HyperFrames 앱) → 승인 후 MP4 렌더 순으로 진행합니다.

## 알아둘 점

- **사용 통계**: HyperFrames 스킬은 처음 실행할 때 사용 기록(usage note)을 HeyGen 에 보내겠다고 묻습니다. 원치 않으면 그때 "no" 라고 답하면 됩니다.
- **템플릿 검증 범위**: 두 템플릿은 GSAP 로 키 프레임을 직접 렌더해 화면을 확인했습니다(위 미리보기). HyperFrames CLI 의 `check`·실제 MP4 렌더는 설치 후 PC 에서 처음 돌리게 됩니다. 오류가 나면 Claude 에게 `check` 결과를 보여주고 고쳐 달라고 하면 됩니다.
- 필름 질감(그레인·플리커·흔들림)은 그래픽 장면용입니다. 실사 영상 위에 씌울 때는 `npx hyperframes media-treatment` 를 쓰도록 스킬에 적혀 있습니다.
