import type { PsychTrigger } from "../schemas";
import type { ImageGenerator, ImageRequest } from "./types";

/**
 * Realistic Mock 배경: 트리거별 무드의 1280x720 SVG(data URL).
 * 외부 네트워크 없이도 캔버스 합성·PNG 내보내기·모바일 시뮬레이터를 그대로 검증할 수 있다.
 */

const PALETTE: Record<PsychTrigger, [string, string, string]> = {
  curiosity: ["#0b1026", "#1e3a8a", "#38bdf8"],
  fear: ["#1a0505", "#7f1d1d", "#ef4444"],
  desire: ["#1c1203", "#b45309", "#fde047"],
  fun: ["#1e0b3a", "#7c3aed", "#f472b6"],
};

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function mockBackgroundSvg(req: ImageRequest): string {
  const [c0, c1, c2] = PALETTE[req.trigger];
  const h = hash(req.id + req.visualPrompt);
  // 문구 반대편에 피사체 배치 (Zero Friction: 문구가 얼굴을 가리지 않게)
  const jitter = h % 120;
  const cx = req.textAnchor === "left" ? 900 + jitter : req.textAnchor === "right" ? 300 + jitter : 580 + jitter;
  const cy = req.textAnchor === "top" ? 470 : req.textAnchor === "bottom" ? 250 : 300 + ((h >> 8) % 120);
  const rays = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2 + (h % 100) / 50;
    const x = cx + Math.cos(a) * 1400;
    const y = cy + Math.sin(a) * 1400;
    return `<path d="M${cx},${cy} L${x.toFixed(0)},${y.toFixed(0)} L${(cx + Math.cos(a + 0.12) * 1400).toFixed(0)},${(cy + Math.sin(a + 0.12) * 1400).toFixed(0)} Z" fill="${c2}" opacity="0.07"/>`;
  }).join("");
  // 인물 실루엣 자리(누끼 PNG 를 올릴 위치 가이드 역할)
  const subject = `<g opacity="0.85"><circle cx="${cx}" cy="${cy - 40}" r="95" fill="${c0}"/><path d="M${cx - 190},720 Q${cx - 170},${cy + 70} ${cx},${cy + 60} Q${cx + 170},${cy + 70} ${cx + 190},720 Z" fill="${c0}"/></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
<defs>
<radialGradient id="g" cx="${(cx / 1280).toFixed(2)}" cy="${(cy / 720).toFixed(2)}" r="0.9"><stop offset="0" stop-color="${c2}"/><stop offset="0.35" stop-color="${c1}"/><stop offset="1" stop-color="${c0}"/></radialGradient>
<linearGradient id="v" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="0.55"/><stop offset="0.6" stop-color="#000" stop-opacity="0"/></linearGradient>
</defs>
<rect width="1280" height="720" fill="url(#g)"/>${rays}${subject}
<rect width="1280" height="720" fill="url(#v)"/>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const mockImageGenerator: ImageGenerator = {
  name: "mock",
  async generate(req) {
    return mockBackgroundSvg(req);
  },
};
