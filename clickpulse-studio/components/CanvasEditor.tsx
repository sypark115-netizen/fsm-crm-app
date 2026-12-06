"use client";

import { useEffect, useRef, useState } from "react";
import { Download, ImagePlus, Loader2, Save, Trash2 } from "lucide-react";
import { ThumbnailCanvas, useBackground } from "./ThumbnailCanvas";
import { exportPng, type CutoutLayer } from "@/lib/render";
import { ANCHOR_PRESETS, TEXT_ANCHORS, type LayoutConfig, type TextAnchor } from "@/lib/schemas";

const ANCHOR_LABEL: Record<TextAnchor, string> = { left: "좌", right: "우", center: "중앙", top: "상단", bottom: "하단" };

interface Props {
  imageUrl: string;
  text: string;
  title: string;
  layout: LayoutConfig;
  cutout: CutoutLayer | null;
  dirty: boolean;
  saving: boolean;
  fileName: string;
  onText: (t: string) => void;
  onTitle: (t: string) => void;
  onLayout: (l: LayoutConfig) => void;
  onCutout: (c: CutoutLayer | null) => void;
  onSave: () => void;
  /** 내보낸 PNG 처리 방식 주입(기본: 브라우저 다운로드). 다운로드가 막힌 환경(예: 임베드 데모)에서 대체 저장 경로를 넘긴다. */
  onExport?: (blob: Blob, fileName: string) => Promise<void>;
}

function Slider({ label, value, min, max, step, onChange, fmt }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; fmt?: (v: number) => string }) {
  return (
    <label className="block text-xs text-gray-400">
      <span className="flex justify-between">
        <span>{label}</span>
        <span className="tabular-nums text-gray-300">{fmt ? fmt(value) : value}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[#ff3b5c]" />
    </label>
  );
}

export function CanvasEditor(p: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const bg = useBackground(p.imageUrl);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<LayoutConfig>) => p.onLayout({ ...p.layout, ...patch });

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!/^image\/(png|webp)$/.test(f.type)) {
      setError("투명 배경 PNG/WebP 누끼 이미지만 지원합니다.");
      return;
    }
    setError(null);
    const img = new Image();
    img.onload = () => p.onCutout({ img, x: p.layout.anchor === "right" ? 0.28 : 0.72, y: 0.58, scale: 0.9 });
    img.onerror = () => setError("이미지를 읽지 못했습니다.");
    img.src = URL.createObjectURL(f);
  }

  async function download() {
    setExporting(true);
    setError(null);
    try {
      const blob = await exportPng({ background: bg, cutout: p.cutout, text: p.text, layout: p.layout });
      if (p.onExport) {
        await p.onExport(blob, p.fileName);
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = p.fileName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "내보내기 실패");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <h3 className="text-sm font-bold">실시간 캔버스 에디터</h3>
        <span className="text-[11px] text-gray-500">1280×720 PNG</span>
        <div className="ml-auto flex gap-1.5">
          <button className="btn-ghost py-1.5" onClick={p.onSave} disabled={!p.dirty || p.saving}>
            {p.saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} 저장
          </button>
          <button className="btn-primary py-1.5" onClick={download} disabled={exporting}>
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} PNG
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-ink-700">
        <ResponsiveCanvas {...p} />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-3">
          <label className="block">
            <span className="label">썸네일 문구 (줄바꿈 = 수동 줄나눔)</span>
            <textarea rows={2} className="input" value={p.text} onChange={(e) => p.onText(e.target.value)} maxLength={60} />
          </label>
          <label className="block">
            <span className="label">영상 제목</span>
            <input className="input" value={p.title} onChange={(e) => p.onTitle(e.target.value)} maxLength={100} />
          </label>
          <label className="block">
            <span className="label">강조 단어</span>
            <input className="input" value={p.layout.highlightWord} onChange={(e) => set({ highlightWord: e.target.value.slice(0, 20) })} placeholder="문구 안의 단어" />
          </label>
          <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400">
            {(
              [
                ["강조", "accentColor"],
                ["글자", "textColor"],
                ["외곽선", "strokeColor"],
              ] as const
            ).map(([l, key]) => (
              <label key={key} className="flex items-center gap-1.5">
                <input type="color" value={p.layout[key]} onChange={(e) => set({ [key]: e.target.value })} className="h-7 w-9 cursor-pointer rounded border border-ink-600 bg-transparent" />
                {l}
              </label>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <div>
            <span className="label">텍스트 위치</span>
            <div className="flex flex-wrap gap-1">
              {TEXT_ANCHORS.map((a) => (
                <button key={a} onClick={() => set({ anchor: a, ...ANCHOR_PRESETS[a] })} className={`rounded-md px-2.5 py-1 text-xs ${p.layout.anchor === a ? "bg-pulse text-white" : "bg-ink-700 text-gray-300"}`}>
                  {ANCHOR_LABEL[a]}
                </button>
              ))}
            </div>
          </div>
          <Slider label="가로 위치" value={p.layout.x} min={0} max={1} step={0.01} onChange={(x) => set({ x })} fmt={(v) => `${Math.round(v * 100)}%`} />
          <Slider label="세로 위치" value={p.layout.y} min={0} max={1} step={0.01} onChange={(y) => set({ y })} fmt={(v) => `${Math.round(v * 100)}%`} />
          <Slider label="글자 크기 (1280 기준)" value={p.layout.fontSize} min={40} max={260} step={2} onChange={(fontSize) => set({ fontSize })} fmt={(v) => `${v}px`} />
          <Slider label="배경 어둡게" value={p.layout.bgDim} min={0} max={0.8} step={0.05} onChange={(bgDim) => set({ bgDim })} fmt={(v) => `${Math.round(v * 100)}%`} />
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-dashed border-ink-600 p-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-300">인물/제품 누끼 레이어</span>
          <span className="text-[11px] text-gray-500">로컬 PNG · 서버에 업로드되지 않음 · 모든 시안에 공통 적용</span>
          <input ref={fileRef} type="file" accept="image/png,image/webp" className="hidden" onChange={onFile} />
          <div className="ml-auto flex gap-1">
            <button className="btn-ghost py-1 text-xs" onClick={() => fileRef.current?.click()}>
              <ImagePlus className="h-3.5 w-3.5" /> 추가
            </button>
            {p.cutout && (
              <button className="btn-ghost py-1 text-xs" onClick={() => p.onCutout(null)} aria-label="누끼 제거">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
        {p.cutout && (
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            <Slider label="가로" value={p.cutout.x} min={0} max={1} step={0.01} onChange={(x) => p.onCutout({ ...p.cutout!, x })} fmt={(v) => `${Math.round(v * 100)}%`} />
            <Slider label="세로" value={p.cutout.y} min={0} max={1} step={0.01} onChange={(y) => p.onCutout({ ...p.cutout!, y })} fmt={(v) => `${Math.round(v * 100)}%`} />
            <Slider label="크기" value={p.cutout.scale} min={0.2} max={1.6} step={0.02} onChange={(scale) => p.onCutout({ ...p.cutout!, scale })} fmt={(v) => `${Math.round(v * 100)}%`} />
          </div>
        )}
      </div>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </div>
  );
}

/** 컨테이너 폭에 맞춰 미리보기 (실제 내보내기는 항상 1280×720) */
function ResponsiveCanvas(p: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(200, Math.floor(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="w-full">
      <ThumbnailCanvas imageUrl={p.imageUrl} cutout={p.cutout} text={p.text} layout={p.layout} width={width} className="block" />
    </div>
  );
}
