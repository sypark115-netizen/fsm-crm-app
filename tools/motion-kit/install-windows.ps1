# motion-kit 설치 스크립트 (Windows PowerShell)
# 실행: 이 폴더에서  powershell -ExecutionPolicy Bypass -File .\install-windows.ps1
# 하는 일:
#   1) Node.js(22.19+), Git, FFmpeg 확인 → 없으면 winget 으로 설치
#   2) Claude Code 플러그인 설치: hyperframes@hyperframes, bang-motion@bang-motion
#   3) kinetic-typography 스킬(iart-ai) 을 ~/.claude/skills 에 복사
#   4) 이 저장소의 film-frame-keyword 스킬 + 한글 폰트(Pretendard) 를 ~/.claude/skills 에 복사
# 옵션: -WithRemotion  → remotion-dev/skills 도 추가 설치

param([switch]$WithRemotion)
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$skills = Join-Path $HOME ".claude\skills"
$tmp = Join-Path $env:TEMP "motion-kit-src"

function Step($m) { Write-Host "`n== $m" -ForegroundColor Cyan }
function Has($c) { [bool](Get-Command $c -ErrorAction SilentlyContinue) }
function Refresh-Path {
  $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User")
}

Step "1/5 필수 프로그램 확인"
if (-not (Has winget)) { Write-Warning "winget 이 없습니다. Microsoft Store 의 '앱 설치 관리자'를 설치하거나 Node/Git/FFmpeg 를 직접 설치하세요." }

$needNode = $true
if (Has node) {
  $v = (node -v).TrimStart('v').Split('.')
  if ([int]$v[0] -gt 22 -or ([int]$v[0] -eq 22 -and [int]$v[1] -ge 19)) { $needNode = $false }
  else { Write-Host "Node $(node -v) 는 낮습니다 (22.19 이상 필요)." }
}
if ($needNode) { winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements; Refresh-Path }
if (-not (Has git)) { winget install -e --id Git.Git --accept-source-agreements --accept-package-agreements; Refresh-Path }
if (-not (Has ffmpeg)) { winget install -e --id Gyan.FFmpeg --accept-source-agreements --accept-package-agreements; Refresh-Path }
foreach ($c in "node", "git", "ffmpeg") {
  if (Has $c) { Write-Host "  OK $c" } else { Write-Warning "$c 를 찾지 못했습니다. 새 PowerShell 창에서 다시 실행하세요." }
}

Step "2/5 Claude Code 플러그인 (HyperFrames, Bang Motion)"
if (Has claude) {
  claude plugin marketplace add heygen-com/hyperframes
  claude plugin install hyperframes@hyperframes
  claude plugin marketplace add bangtutorial/bang-motion
  claude plugin install bang-motion@bang-motion
} else {
  Write-Warning "claude 명령이 없습니다. Claude Code 설치 후, Claude Code 안에서 아래를 입력하세요:"
  Write-Host "  /plugin marketplace add heygen-com/hyperframes"
  Write-Host "  /plugin install hyperframes@hyperframes"
  Write-Host "  /plugin marketplace add bangtutorial/bang-motion"
  Write-Host "  /plugin install bang-motion@bang-motion"
}

Step "3/5 kinetic-typography 스킬"
New-Item -ItemType Directory -Force -Path $skills, $tmp | Out-Null
$kt = Join-Path $tmp "kinetic-typography-skills"
if (Test-Path $kt) { Remove-Item -Recurse -Force $kt }
git clone --depth 1 https://github.com/iart-ai/kinetic-typography-skills $kt
$dst = Join-Path $skills "kinetic-typography"
if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }
Copy-Item -Recurse (Join-Path $kt "skills\kinetic-typography") $dst
Write-Host "  -> $dst"

Step "4/5 film-frame-keyword 스킬 + Pretendard 폰트"
$ff = Join-Path $skills "film-frame-keyword"
if (Test-Path $ff) { Remove-Item -Recurse -Force $ff }
Copy-Item -Recurse (Join-Path $here "skills\film-frame-keyword") $ff
$fonts = Join-Path $ff "assets\fonts"
New-Item -ItemType Directory -Force -Path $fonts | Out-Null
$base = "https://raw.githubusercontent.com/orioncactus/pretendard/main/packages/pretendard/dist/web/static/woff2"
foreach ($w in "ExtraBold", "Medium") {
  Invoke-WebRequest -UseBasicParsing -Uri "$base/Pretendard-$w.woff2" -OutFile (Join-Path $fonts "Pretendard-$w.woff2")
}
Invoke-WebRequest -UseBasicParsing -Uri "https://raw.githubusercontent.com/orioncactus/pretendard/main/LICENSE" -OutFile (Join-Path $fonts "OFL-LICENSE.txt")
Write-Host "  -> $ff"

Step "5/5 (선택) Remotion 스킬"
if ($WithRemotion) {
  $rm = Join-Path $tmp "remotion-skills"
  if (Test-Path $rm) { Remove-Item -Recurse -Force $rm }
  git clone --depth 1 https://github.com/remotion-dev/skills $rm
  Get-ChildItem (Join-Path $rm "skills") -Directory | ForEach-Object {
    $d = Join-Path $skills $_.Name
    if (Test-Path $d) { Remove-Item -Recurse -Force $d }
    Copy-Item -Recurse $_.FullName $d
  }
  Write-Host "  Remotion 스킬 설치 완료"
} else { Write-Host "  건너뜀 (-WithRemotion 으로 설치)" }

Write-Host "`n완료. Claude Code 를 새로 시작한 뒤 '/film-frame-keyword' 또는 '필름 프레임 효과로 키워드 강조 영상 만들어줘' 라고 요청하세요." -ForegroundColor Green
