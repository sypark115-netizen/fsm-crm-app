"use client";

import { useState } from "react";
import { MoreVertical, Smartphone } from "lucide-react";
import { ThumbnailCanvas } from "./ThumbnailCanvas";
import type { CutoutLayer } from "@/lib/render";
import type { LayoutConfig } from "@/lib/schemas";
import { FEED_WIDTH } from "@/lib/readability";

interface Props {
  imageUrl: string;
  cutout: CutoutLayer | null;
  text: string;
  layout: LayoutConfig;
  title: string;
  channelName: string;
}

/** 경쟁 영상 자리 — 내 시안이 피드 속에서 눈에 띄는지 비교용 */
function DummyCard({ compact }: { compact: boolean }) {
  return compact ? (
    <div className="flex gap-2 px-3 py-2 opacity-60">
      <div className="h-[94px] w-[168px] shrink-0 rounded-lg bg-gradient-to-br from-zinc-600 to-zinc-800" />
      <div className="flex-1 space-y-1.5 pt-1">
        <div className="h-3 w-full rounded bg-zinc-700" />
        <div className="h-3 w-2/3 rounded bg-zinc-700" />
        <div className="h-2.5 w-1/2 rounded bg-zinc-800" />
      </div>
    </div>
  ) : (
    <div className="opacity-60">
      <div className="h-[202px] w-full bg-gradient-to-br from-zinc-600 to-zinc-800" />
      <div className="flex gap-3 px-3 py-3">
        <div className="h-9 w-9 shrink-0 rounded-full bg-zinc-700" />
        <div className="flex-1 space-y-1.5">
          <div className="h-3 w-full rounded bg-zinc-700" />
          <div className="h-2.5 w-1/2 rounded bg-zinc-800" />
        </div>
      </div>
    </div>
  );
}

export function FeedSimulator(p: Props) {
  const [mode, setMode] = useState<"home" | "list">("home");
  const compact = mode === "list";
  return (
    <div>
      <div className="mb-2 flex items-center gap-2 px-4 sm:px-0">
        <Smartphone className="h-4 w-4 text-pulse" />
        <h3 className="whitespace-nowrap text-sm font-bold">모바일 피드 시뮬레이터</h3>
        <span className="hidden text-[11px] text-gray-500 sm:inline">{FEED_WIDTH}px 실측</span>
        <div className="ml-auto flex rounded-lg border border-ink-600 p-0.5 text-[11px]">
          {(["home", "list"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`whitespace-nowrap rounded-md px-2 py-0.5 ${mode === m ? "bg-ink-600 text-white" : "text-gray-400"}`}>
              {m === "home" ? "홈 피드" : "목록/추천"}
            </button>
          ))}
        </div>
      </div>
      {/* 실제 기기 폭 360px 고정. 폰(sm 미만)에서는 베젤 없이 화면 그대로, 더 좁으면 가로 스크롤 — 축소 왜곡 없이 진짜 크기로 본다 */}
      <div className="overflow-x-auto">
        <div className="mx-auto w-[360px] overflow-hidden bg-[#0f0f0f] sm:w-[372px] sm:rounded-[28px] sm:border-[6px] sm:border-zinc-800 sm:shadow-2xl">
          <div className="flex items-center justify-between px-4 py-2 text-[11px] text-zinc-400">
            <span>9:41</span>
            <span className="font-bold text-zinc-200">홈</span>
            <span>5G ▮▮▮</span>
          </div>
          <div className="h-[520px] overflow-y-auto">
            {/* 폰에서는 내 시안이 첫 화면에 바로 보이도록 위쪽 비교용 카드를 숨긴다 */}
            <div className="hidden sm:block">
              <DummyCard compact={compact} />
            </div>
            {compact ? (
              <div className="flex gap-2 px-3 py-2">
                <div className="relative shrink-0">
                  <ThumbnailCanvas imageUrl={p.imageUrl} cutout={p.cutout} text={p.text} layout={p.layout} width={168} className="rounded-lg" />
                  <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 text-[10px] font-semibold text-white">12:34</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[13px] leading-[18px] text-zinc-100">{p.title}</p>
                  <p className="mt-1 text-[11px] text-zinc-400">{p.channelName}</p>
                  <p className="text-[11px] text-zinc-400">조회수 1.2만회 · 3시간 전</p>
                </div>
              </div>
            ) : (
              <div>
                <div className="relative">
                  <ThumbnailCanvas imageUrl={p.imageUrl} cutout={p.cutout} text={p.text} layout={p.layout} width={FEED_WIDTH} />
                  <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1 text-[11px] font-semibold text-white">12:34</span>
                </div>
                <div className="flex gap-3 px-3 py-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pulse text-sm font-black text-white">
                    {p.channelName.slice(0, 1)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[14px] leading-5 text-zinc-100">{p.title}</p>
                    <p className="mt-0.5 text-[12px] text-zinc-400">
                      {p.channelName} · 조회수 1.2만회 · 3시간 전
                    </p>
                  </div>
                  <MoreVertical className="h-4 w-4 shrink-0 text-zinc-400" />
                </div>
              </div>
            )}
            <DummyCard compact={compact} />
            <DummyCard compact={compact} />
          </div>
        </div>
      </div>
    </div>
  );
}
