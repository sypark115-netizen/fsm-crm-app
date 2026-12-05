"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { TriggerBadge } from "@/components/TriggerBadge";
import { ThumbnailCanvas } from "@/components/ThumbnailCanvas";
import type { VariantDTO } from "@/lib/serialize";

export interface HistoryItem {
  variant: VariantDTO;
  project: { id: string; workingTitle: string; createdAt: string; status: string };
  feedbacks: { id: string; ctrPercent: number; impressions: number; creatorNotes: string; lessonLearned: string; recordedAt: string }[];
}

function FeedbackForm({ variantId, onDone }: { variantId: string; onDone: () => void }) {
  const [f, setF] = useState({ ctrPercent: "", impressions: "", creatorNotes: "", lessonLearned: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const ctr = Number(f.ctrPercent);
    if (f.ctrPercent === "" || Number.isNaN(ctr) || ctr < 0 || ctr > 100) {
      setError("CTR은 0~100 사이 숫자로 입력하세요.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId,
          ctrPercent: ctr,
          impressions: f.impressions ? Math.max(0, Math.round(Number(f.impressions))) : 0,
          creatorNotes: f.creatorNotes,
          lessonLearned: f.lessonLearned,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "저장 실패");
      setF({ ctrPercent: "", impressions: "", creatorNotes: "", lessonLearned: "" });
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "저장 실패");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-3 space-y-2 rounded-xl bg-ink-800 p-3">
      <div className="grid grid-cols-2 gap-2">
        <label>
          <span className="label">CTR (%)</span>
          <input className="input" inputMode="decimal" value={f.ctrPercent} onChange={(e) => setF({ ...f, ctrPercent: e.target.value })} placeholder="예: 7.4" />
        </label>
        <label>
          <span className="label">노출수</span>
          <input className="input" inputMode="numeric" value={f.impressions} onChange={(e) => setF({ ...f, impressions: e.target.value })} placeholder="예: 18200" />
        </label>
      </div>
      <label className="block">
        <span className="label">크리에이터 메모</span>
        <textarea rows={2} className="input" value={f.creatorNotes} onChange={(e) => setF({ ...f, creatorNotes: e.target.value })} placeholder="업로드 시간, 경쟁 영상, 특이사항" />
      </label>
      <label className="block">
        <span className="label">회고 (다음 생성에 반영)</span>
        <input className="input" value={f.lessonLearned} onChange={(e) => setF({ ...f, lessonLearned: e.target.value })} maxLength={500} placeholder="예: 숫자를 문구 앞에 두니 CTR이 올랐다" />
      </label>
      {error && <p className="text-xs text-red-400">{error}</p>}
      <button className="btn-primary" disabled={saving}>
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} 성과 저장
      </button>
    </form>
  );
}

export function HistoryClient({ items }: { items: HistoryItem[] }) {
  const router = useRouter();
  const [openId, setOpenId] = useState<string | null>(null);

  if (items.length === 0) {
    return (
      <div className="card p-6 text-center text-sm text-gray-400">
        아직 최종 채택된 시안이 없습니다. <Link href="/studio" className="text-pulse underline">스튜디오</Link>에서 생성 후 검수 화면에서 &lsquo;최종 채택&rsquo;하세요.
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {items.map(({ variant: v, project, feedbacks }) => {
        const latest = feedbacks[0];
        return (
          <article key={v.id} className="card overflow-hidden">
            <Link href={`/review/${project.id}`}>
              <ThumbnailCanvas imageUrl={v.imageUrl} cutout={null} text={v.thumbnailText} layout={v.layoutConfig} width={320} className="mx-auto block" />
            </Link>
            <div className="p-4">
              <div className="mb-1 flex items-center gap-2">
                <TriggerBadge trigger={v.psychTrigger} />
                <span className="text-[11px] text-gray-500">{new Date(project.createdAt).toLocaleDateString("ko-KR")}</span>
                {latest && <span className="ml-auto text-lg font-black text-emerald-300">{latest.ctrPercent}%</span>}
              </div>
              <p className="font-bold">{v.videoTitle}</p>
              <p className="text-xs text-gray-500">{project.workingTitle}</p>

              {feedbacks.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {feedbacks.map((f) => (
                    <li key={f.id} className="rounded-lg bg-ink-800 p-2 text-xs">
                      <span className="font-semibold text-gray-200">CTR {f.ctrPercent}%</span>
                      {f.impressions > 0 && <span className="text-gray-500"> · 노출 {f.impressions.toLocaleString("ko-KR")}</span>}
                      <span className="text-gray-500"> · {new Date(f.recordedAt).toLocaleDateString("ko-KR")}</span>
                      {f.lessonLearned && <p className="mt-0.5 text-amber-200">💡 {f.lessonLearned}</p>}
                      {f.creatorNotes && <p className="mt-0.5 text-gray-400">{f.creatorNotes}</p>}
                    </li>
                  ))}
                </ul>
              )}

              {openId === v.id ? (
                <FeedbackForm
                  variantId={v.id}
                  onDone={() => {
                    setOpenId(null);
                    router.refresh();
                  }}
                />
              ) : (
                <button className="btn-ghost mt-3 w-full" onClick={() => setOpenId(v.id)}>
                  <Plus className="h-4 w-4" /> CTR·회고 기록
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
