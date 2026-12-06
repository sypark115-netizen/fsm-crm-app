"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Ban, CheckCircle2, ChevronDown, Star } from "lucide-react";
import { TriggerBadge } from "@/components/TriggerBadge";
import { WarningList } from "@/components/WarningList";
import { FeedSimulator } from "@/components/FeedSimulator";
import { CanvasEditor } from "@/components/CanvasEditor";
import { checkReadability, hasBlockingWarning } from "@/lib/readability";
import type { CutoutLayer } from "@/lib/render";
import type { LayoutConfig, PsychTrigger, ReviewStatus } from "@/lib/schemas";
import type { ChannelDTO, VariantDTO } from "@/lib/serialize";

interface Draft {
  thumbnailText: string;
  videoTitle: string;
  layout: LayoutConfig;
}

const STATUS_STYLE: Record<ReviewStatus, string> = {
  pending: "bg-ink-700 text-gray-300",
  shortlisted: "bg-sky-500/15 text-sky-300",
  rejected: "bg-zinc-700/50 text-zinc-500",
  selected: "bg-emerald-500/20 text-emerald-300",
};
const STATUS_LABEL: Record<ReviewStatus, string> = { pending: "대기", shortlisted: "후보", rejected: "탈락", selected: "최종 채택" };

export function ReviewClient({
  channel,
  initialVariants,
  primaryTrigger,
  onExport,
}: {
  channel: ChannelDTO;
  initialVariants: VariantDTO[];
  primaryTrigger: PsychTrigger;
  /** PNG 저장 경로 주입(기본: 브라우저 다운로드) */
  onExport?: (blob: Blob, fileName: string) => Promise<void>;
}) {
  const [variants, setVariants] = useState(initialVariants);
  const [activeId, setActiveId] = useState(initialVariants[0]?.id ?? "");
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(initialVariants.map((v) => [v.id, { thumbnailText: v.thumbnailText, videoTitle: v.videoTitle, layout: v.layoutConfig }])),
  );
  const [cutout, setCutout] = useState<CutoutLayer | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openRationale, setOpenRationale] = useState<string | null>(null);
  const simRef = useRef<HTMLDivElement>(null);

  /** 모바일(1열)에서는 시뮬레이터가 카드 위에 있으므로, 다른 시안을 고르면 시뮬레이터로 올려 바로 확인하게 한다 */
  function pickVariant(id: string) {
    if (id === activeId) return;
    setActiveId(id);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      simRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  const active = variants.find((v) => v.id === activeId);
  const draft = active ? drafts[active.id] : null;

  // 편집 중인 상태 기준으로 실시간 가독성 재검사 (저장 시 서버가 동일 로직으로 재검증)
  const liveWarnings = useMemo(() => {
    const out: Record<string, ReturnType<typeof checkReadability>> = {};
    for (const v of variants) {
      const d = drafts[v.id];
      out[v.id] = checkReadability(d.thumbnailText, d.videoTitle, { forbiddenRules: channel.forbiddenRules, layout: d.layout });
    }
    return out;
  }, [variants, drafts, channel.forbiddenRules]);

  const isDirty = (v: VariantDTO) => {
    const d = drafts[v.id];
    return d.thumbnailText !== v.thumbnailText || d.videoTitle !== v.videoTitle || JSON.stringify(d.layout) !== JSON.stringify(v.layoutConfig);
  };

  async function patch(id: string, body: Record<string, unknown>) {
    setBusy(id);
    setError(null);
    try {
      const res = await fetch(`/api/variants/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "저장 실패");
      const updated: VariantDTO = data.variant;
      setVariants((vs) =>
        vs.map((v) => {
          if (v.id === id) return updated;
          // 서버 규칙과 동일: 다른 채택은 후보로 강등
          if (updated.reviewStatus === "selected" && v.reviewStatus === "selected") return { ...v, reviewStatus: "shortlisted" };
          return v;
        }),
      );
      return updated;
    } catch (err) {
      setError(err instanceof Error ? err.message : "저장 실패");
      return null;
    } finally {
      setBusy(null);
    }
  }

  function setStatus(v: VariantDTO, status: ReviewStatus) {
    const d = drafts[v.id];
    const next = v.reviewStatus === status ? "pending" : status;
    // 상태 변경 시 편집 중인 문구/레이아웃도 함께 저장 → 채택된 것이 곧 화면에 보이는 것
    void patch(v.id, { reviewStatus: next, thumbnailText: d.thumbnailText, videoTitle: d.videoTitle, layoutConfig: d.layout });
  }

  function updateDraft(patchDraft: Partial<Draft>) {
    if (!active) return;
    setDrafts((ds) => ({ ...ds, [active.id]: { ...ds[active.id], ...patchDraft } }));
  }

  const selected = variants.find((v) => v.reviewStatus === "selected");

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      {/* 좌측: 시안 카드 리스트 */}
      <section className="min-w-0 space-y-3">
        {selected && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
            <CheckCircle2 className="h-4 w-4" /> 최종 채택 완료 —
            <Link href="/history" className="font-semibold underline underline-offset-2">업로드 후 성과 기록하기</Link>
          </div>
        )}
        {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
        {variants.map((v) => {
          const d = drafts[v.id];
          const ws = liveWarnings[v.id];
          const blocked = hasBlockingWarning(ws);
          const isActive = v.id === activeId;
          return (
            <article
              key={v.id}
              onClick={() => pickVariant(v.id)}
              className={`card cursor-pointer p-4 transition ${isActive ? "border-pulse ring-1 ring-pulse/40" : "hover:border-ink-600"} ${v.reviewStatus === "rejected" ? "opacity-50" : ""}`}
            >
              <div className="mb-2 flex items-center gap-2">
                <TriggerBadge trigger={v.psychTrigger} primary={v.psychTrigger === primaryTrigger} />
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[v.reviewStatus]}`}>{STATUS_LABEL[v.reviewStatus]}</span>
                {isDirty(v) && <span className="text-[11px] text-amber-300">● 수정됨</span>}
              </div>
              <p className="text-lg font-black leading-tight">{d.thumbnailText}</p>
              <p className="mt-1 text-sm text-gray-300">{d.videoTitle}</p>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenRationale(openRationale === v.id ? null : v.id);
                }}
                className="mt-2 flex items-center gap-1 text-xs text-gray-400 hover:text-gray-200"
              >
                클릭 심리 근거 <ChevronDown className={`h-3 w-3 transition ${openRationale === v.id ? "rotate-180" : ""}`} />
              </button>
              {openRationale === v.id && (
                <div className="mt-1 space-y-1 rounded-lg bg-ink-800 p-2 text-xs text-gray-300">
                  <p>{v.psychRationale}</p>
                  <p className="text-gray-500">🎨 {v.visualPrompt}</p>
                </div>
              )}

              <div className="mt-3">
                <WarningList warnings={ws} />
              </div>

              <div className="mt-3 flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                <button className="btn-ghost flex-1 py-1.5 text-xs" disabled={busy === v.id} onClick={() => setStatus(v, "shortlisted")}>
                  <Star className={`h-3.5 w-3.5 ${v.reviewStatus === "shortlisted" ? "fill-sky-300 text-sky-300" : ""}`} /> 후보
                </button>
                <button className="btn-ghost flex-1 py-1.5 text-xs" disabled={busy === v.id} onClick={() => setStatus(v, "rejected")}>
                  <Ban className="h-3.5 w-3.5" /> 탈락
                </button>
                <button
                  className={`btn flex-1 py-1.5 text-xs ${v.reviewStatus === "selected" ? "bg-emerald-500 text-white" : "bg-emerald-600/20 text-emerald-200 hover:bg-emerald-600/30"}`}
                  disabled={busy === v.id || (blocked && v.reviewStatus !== "selected")}
                  title={blocked ? "Vision Lock 위반 시안은 채택할 수 없습니다" : undefined}
                  onClick={() => setStatus(v, "selected")}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> 최종 채택
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* 우측: 상단 모바일 시뮬레이터 + 하단 캔버스 에디터.
          모바일(1열)에서는 section 을 display:contents 로 풀어 순서를 시뮬레이터 → 시안 카드 → 에디터로 바꾼다.
          데스크톱(lg)에서는 section 이 다시 하나의 sticky 우측 열이 된다. */}
      {active && draft && (
        <section className="contents lg:sticky lg:top-[110px] lg:block lg:h-fit lg:space-y-5">
          <div ref={simRef} className="order-first -mx-4 scroll-mt-[175px] sm:scroll-mt-[110px] border-y border-ink-700 bg-ink-900 py-4 sm:mx-0 sm:rounded-2xl sm:border sm:p-4 lg:order-none">
            <FeedSimulator imageUrl={active.imageUrl} cutout={cutout} text={draft.thumbnailText} layout={draft.layout} title={draft.videoTitle} channelName={channel.name} />
          </div>
          <div className="card p-4">
            <CanvasEditor
              imageUrl={active.imageUrl}
              text={draft.thumbnailText}
              title={draft.videoTitle}
              layout={draft.layout}
              cutout={cutout}
              dirty={isDirty(active)}
              saving={busy === active.id}
              fileName={`clickpulse-${active.psychTrigger}-${active.id.slice(-6)}.png`}
              onText={(thumbnailText) => updateDraft({ thumbnailText })}
              onTitle={(videoTitle) => updateDraft({ videoTitle })}
              onLayout={(layout) => updateDraft({ layout })}
              onCutout={setCutout}
              onExport={onExport}
              onSave={() => void patch(active.id, { thumbnailText: draft.thumbnailText, videoTitle: draft.videoTitle, layoutConfig: draft.layout })}
            />
          </div>
        </section>
      )}
    </div>
  );
}
