# ClickPulse Studio

클릭 심리(호기심·두려움·욕망·재미) 기반 유튜브 썸네일·제목 생성 + 모바일 피드 검수 스튜디오. 개발 원칙은 [`CLAUDE.md`](./CLAUDE.md).

```bash
npm install          # postinstall 에서 prisma generate
npm run db:push      # SQLite(prisma/dev.db) 생성
npm run dev          # http://localhost:3000
```

API 키 없이도 Realistic Mock 모드로 전체 기능이 동작합니다. 실제 API를 쓰려면 `.env.local`:

```bash
ANTHROPIC_API_KEY=sk-ant-...   # 문구·제목 생성 (Claude)
OPENAI_API_KEY=sk-...          # 배경 이미지 생성
```
