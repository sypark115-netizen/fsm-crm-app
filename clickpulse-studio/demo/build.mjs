// ClickPulse 브라우저 데모를 index.html 한 파일로 묶는다: node demo/build.mjs [출력경로]
import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const out = resolve(process.argv[2] ?? resolve(here, "dist/index.html"));

const css = await postcss([tailwind({ base: root })]).process(await readFile(resolve(here, "demo.css"), "utf8"), {
  from: resolve(here, "demo.css"),
});

const js = await build({
  entryPoints: [resolve(here, "main.tsx")],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  target: "es2020",
  jsx: "automatic",
  loader: { ".css": "empty" },
  define: { "process.env.NODE_ENV": '"production"' },
  alias: {
    "next/link": resolve(here, "shims/next-link.tsx"),
    "next/navigation": resolve(here, "shims/next-navigation.ts"),
    "@": root,
  },
  legalComments: "none",
});

const script = js.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>ClickPulse Studio 데모</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
<style>
/*
VOICE: 크리에이터 동료처럼 짧고 단호하게 — 실제 앱 화면 그대로
IDEA: 클릭 심리 4각도 시안을 360px 피드에서 검수하는 흐름을 직접 눌러보게 한다
PICTURE: 어두운 편집실 위에 썸네일이 빛나는 YouTube 피드
COLOUR: ink 계열 다크 + pulse #ff3b5c 강조 (실제 앱 테마와 동일)
TYPE: Pretendard 900 문구 / 시스템 산세리프 본문
LAYOUT: 데스크톱 2열(카드 | 시뮬레이터+에디터), 모바일 1열(시뮬레이터 → 카드 → 에디터)
*/
${css.css}
</style>
</head>
<body class="min-h-screen antialiased">
<div id="root"></div>
<script>${script}</script>
</body>
</html>
`;
await mkdir(dirname(out), { recursive: true });
await writeFile(out, html);
console.log(`wrote ${out} (${(html.length / 1024).toFixed(0)} KB)`);
