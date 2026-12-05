/**
 * 썸네일 합성 렌더러 (브라우저 Canvas 2D).
 * 에디터(1280x720)·모바일 피드 시뮬레이터(360px)·PNG 내보내기가 모두 이 함수 하나를 쓴다 → 화면에 보이는 것이 곧 내보내지는 것.
 */
import type { LayoutConfig } from "./schemas";
import { CANVAS_H, CANVAS_W } from "./readability";

export interface CutoutLayer {
  img: HTMLImageElement;
  /** 0~1, 레이어 중심 */
  x: number;
  y: number;
  /** 캔버스 높이 대비 레이어 높이 비율 */
  scale: number;
}

export interface RenderInput {
  background: HTMLImageElement | null;
  cutout: CutoutLayer | null;
  text: string;
  layout: LayoutConfig;
}

export const FONT_STACK = `"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR", system-ui, sans-serif`;

/** 8자 넘는 한 줄 문구는 가운데에 가까운 띄어쓰기에서 2줄로 나눈다. 명시적 줄바꿈은 그대로 존중. */
export function splitLines(text: string): string[] {
  const t = text.trim();
  if (t.includes("\n")) return t.split("\n").map((l) => l.trim()).filter(Boolean);
  if (Array.from(t).length <= 8) return [t];
  const spaces = [...t.matchAll(/\s/g)].map((m) => m.index!);
  if (spaces.length === 0) return [t];
  const mid = t.length / 2;
  const cut = spaces.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a));
  return [t.slice(0, cut).trim(), t.slice(cut + 1).trim()].filter(Boolean);
}

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number) {
  const iw = img.naturalWidth || w;
  const ih = img.naturalHeight || h;
  const s = Math.max(w / iw, h / ih);
  const dw = iw * s;
  const dh = ih * s;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

/** 한 줄을 강조 단어만 accentColor 로 칠하는 세그먼트로 분리 */
function segments(line: string, highlight: string): { text: string; hl: boolean }[] {
  if (!highlight || !line.includes(highlight)) return [{ text: line, hl: false }];
  const parts = line.split(highlight);
  const out: { text: string; hl: boolean }[] = [];
  parts.forEach((p, i) => {
    if (p) out.push({ text: p, hl: false });
    if (i < parts.length - 1) out.push({ text: highlight, hl: true });
  });
  return out;
}

export function renderThumbnail(ctx: CanvasRenderingContext2D, w: number, h: number, input: RenderInput) {
  const { layout } = input;
  const k = w / CANVAS_W;
  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // 1) 배경 — 불투명 바탕을 먼저 깔아 PNG 에 반투명 픽셀이 남지 않게 함(업로드 시 검게 변하는 문제 방지)
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  if (input.background && input.background.complete && input.background.naturalWidth > 0) {
    drawCover(ctx, input.background, w, h);
  } else {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#111827");
    g.addColorStop(1, "#374151");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // 2) 텍스트 쪽 가독성 디밍
  if (layout.bgDim > 0) {
    const dir = layout.anchor === "right" ? [w, 0, 0, 0] : layout.anchor === "left" ? [0, 0, w, 0] : [0, h, 0, 0];
    const g = ctx.createLinearGradient(dir[0], dir[1], dir[2], dir[3]);
    g.addColorStop(0, `rgba(0,0,0,${layout.bgDim + 0.2})`);
    g.addColorStop(0.7, `rgba(0,0,0,${layout.bgDim * 0.4})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // 3) 누끼(인물/제품) 레이어
  if (input.cutout && input.cutout.img.naturalWidth > 0) {
    const c = input.cutout;
    const dh = h * c.scale;
    const dw = dh * (c.img.naturalWidth / c.img.naturalHeight);
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = 30 * k;
    ctx.drawImage(c.img, c.x * w - dw / 2, c.y * h - dh / 2, dw, dh);
    ctx.shadowBlur = 0;
  }

  // 4) 문구
  const lines = splitLines(input.text);
  if (lines.length) {
    const size = layout.fontSize * k;
    const lineH = size * 1.08;
    ctx.font = `900 ${size}px ${FONT_STACK}`;
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    const widths = lines.map((l) => ctx.measureText(l).width);
    const blockW = Math.max(...widths);
    const blockH = lineH * lines.length;
    const margin = 40 * k;
    const cx = Math.min(Math.max(layout.x * w, margin + blockW / 2), w - margin - blockW / 2);
    const top = Math.min(Math.max(layout.y * h - blockH / 2, margin), h - margin - blockH);

    lines.forEach((line, i) => {
      const lw = widths[i];
      let x = layout.anchor === "left" ? cx - blockW / 2 : layout.anchor === "right" ? cx + blockW / 2 - lw : cx - lw / 2;
      const y = top + lineH * i + lineH / 2;
      for (const seg of segments(line, layout.highlightWord)) {
        ctx.textAlign = "left";
        ctx.lineWidth = size * 0.16;
        ctx.strokeStyle = layout.strokeColor;
        ctx.strokeText(seg.text, x, y);
        ctx.fillStyle = seg.hl ? layout.accentColor : layout.textColor;
        ctx.fillText(seg.text, x, y);
        x += ctx.measureText(seg.text).width;
      }
    });
  }
  ctx.restore();
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith("data:") && !src.startsWith("blob:")) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`이미지를 불러오지 못했습니다: ${src.slice(0, 60)}`));
    img.src = src;
  });
}

/** 1280x720 PNG Blob 생성 (화면 크기와 무관하게 고해상도 오프스크린 렌더) */
export async function exportPng(input: RenderInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D 컨텍스트를 만들 수 없습니다");
  if ("fonts" in document) await document.fonts.ready;
  renderThumbnail(ctx, CANVAS_W, CANVAS_H, input);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG 변환 실패"))), "image/png"),
  );
}
