"use client";

import { useEffect, useRef, useState } from "react";
import { CANVAS_H, CANVAS_W } from "@/lib/readability";
import { loadImage, renderThumbnail, type CutoutLayer } from "@/lib/render";
import type { LayoutConfig } from "@/lib/schemas";

const cache = new Map<string, Promise<HTMLImageElement>>();
function cachedImage(src: string) {
  if (!cache.has(src)) cache.set(src, loadImage(src));
  return cache.get(src)!;
}

export function useBackground(src: string) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    let alive = true;
    setImg(null);
    if (src) cachedImage(src).then((i) => alive && setImg(i)).catch(() => alive && setImg(null));
    return () => {
      alive = false;
    };
  }, [src]);
  return img;
}

/** 지정 폭으로 썸네일을 그린다. 내부 해상도는 devicePixelRatio 를 반영해 선명하게. */
export function ThumbnailCanvas({
  imageUrl,
  cutout,
  text,
  layout,
  width,
  className,
}: {
  imageUrl: string;
  cutout: CutoutLayer | null;
  text: string;
  layout: LayoutConfig;
  width: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bg = useBackground(imageUrl);
  // 웹폰트가 늦게 로드되면 대체 글꼴로 그린 상태가 남지 않도록 다시 그린다
  const [fontTick, setFontTick] = useState(0);
  useEffect(() => {
    if (!("fonts" in document)) return;
    const bump = () => setFontTick((n) => n + 1);
    document.fonts.addEventListener("loadingdone", bump);
    return () => document.fonts.removeEventListener("loadingdone", bump);
  }, []);
  const height = Math.round((width * CANVAS_H) / CANVAS_W);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    renderThumbnail(ctx, c.width, c.height, { background: bg, cutout, text, layout });
  }, [bg, cutout, text, layout, width, height, fontTick]);

  return <canvas ref={ref} style={{ width, height }} className={className} />;
}
