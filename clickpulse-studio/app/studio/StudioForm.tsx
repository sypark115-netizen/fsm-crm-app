"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lightbulb, Loader2, Sparkles } from "lucide-react";
import { PSYCH_TRIGGERS, TRIGGER_META, type SelectedTrigger } from "@/lib/schemas";
import { findForbiddenHits } from "@/lib/guardrails";
import type { ChannelDTO } from "@/lib/serialize";

const SAMPLE = {
  workingTitle: "월 50만원 부업 3개월 실험 결과",
  keyHook: "퇴근 후 2시간 스마트스토어 수익 공개",
  sourceSummary:
    "직장인이 퇴근 후 하루 2시간씩 스마트스토어를 3개월 운영한 기록. 첫 달 매출 0원, 둘째 달 상품 소싱을 바꾸고 상세페이지를 다시 만들며 첫 주문 발생. 셋째 달 순수익 52만원. 광고비로 날린 돈, 반품 처리 실수, 실제 시간 투입표를 숫자로 전부 공개하고 처음 시작하는 사람이 피해야 할 세 가지를 정리한다.",
};

export function StudioForm({ channel, lessons }: { channel: ChannelDTO; lessons: string[] }) {
  const router = useRouter();
  const [form, setForm] = useState({ workingTitle: "", keyHook: "", sourceSummary: "" });
  const [trigger, setTrigger] = useState<SelectedTrigger>("auto");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 클라이언트 사전 Vision Lock 검사 (서버에서도 동일하게 재검사)
  const hits = findForbiddenHits(`${form.workingTitle} ${form.keyHook}`, channel.forbiddenRules);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelId: channel.id, ...form, selectedTrigger: trigger }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "생성 실패");
      router.push(`/review/${data.projectId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "생성 실패");
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <form onSubmit={submit} className="card space-y-4 p-5">
        <div className="flex justify-end">
          <button type="button" className="text-xs text-gray-400 underline-offset-2 hover:underline" onClick={() => setForm(SAMPLE)}>
            예시 입력 채우기
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="wt">가제 (Working Title)</label>
            <input id="wt" className="input" value={form.workingTitle} onChange={(e) => setForm({ ...form, workingTitle: e.target.value })} required maxLength={100} />
          </div>
          <div>
            <label className="label" htmlFor="hook">핵심 훅</label>
            <input id="hook" className="input" value={form.keyHook} onChange={(e) => setForm({ ...form, keyHook: e.target.value })} required maxLength={120} placeholder="시청자가 끝까지 보게 만드는 한 줄" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="sum">영상 요약 / 스크립트</label>
          <textarea id="sum" rows={8} className="input" value={form.sourceSummary} onChange={(e) => setForm({ ...form, sourceSummary: e.target.value })} required minLength={10} maxLength={8000} />
          <p className="mt-1 text-right text-[11px] text-gray-500">{form.sourceSummary.length}/8000</p>
        </div>
        <div>
          <span className="label">심리 트리거</span>
          <div className="flex flex-wrap gap-2">
            {(["auto", ...PSYCH_TRIGGERS] as const).map((t) => {
              const on = trigger === t;
              const label = t === "auto" ? "✨ 자동 (채널 기본)" : `${TRIGGER_META[t].emoji} ${TRIGGER_META[t].label}`;
              return (
                <button type="button" key={t} onClick={() => setTrigger(t)} className={`rounded-full border px-3 py-1.5 text-sm ${on ? "border-pulse bg-pulse/15 text-white" : "border-ink-600 text-gray-300 hover:bg-ink-800"}`}>
                  {label}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] text-gray-500">선택한 트리거는 주력 시안으로 맨 앞에 배치되며, 4가지 각도는 항상 모두 생성됩니다.</p>
        </div>
        {hits.length > 0 && (
          <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">Vision Lock: 금기 요소 “{hits.join(", ")}”가 포함되어 생성할 수 없습니다.</p>
        )}
        {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
        <button className="btn-primary w-full py-3" disabled={loading || hits.length > 0}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? "4가지 심리 각도 생성 중…" : "4각도 시안 생성"}
        </button>
      </form>

      <aside className="card h-fit p-4">
        <h2 className="mb-2 flex items-center gap-1.5 text-sm font-bold">
          <Lightbulb className="h-4 w-4 text-amber-300" /> 자동 반영될 성과 회고
        </h2>
        {lessons.length === 0 ? (
          <p className="text-xs text-gray-500">아직 기록된 회고가 없습니다. /history 에서 CTR과 회고를 남기면 다음 생성 프롬프트에 자동으로 들어갑니다.</p>
        ) : (
          <ul className="space-y-2">
            {lessons.map((l) => (
              <li key={l} className="rounded-lg bg-ink-800 p-2 text-xs text-gray-300">{l}</li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
