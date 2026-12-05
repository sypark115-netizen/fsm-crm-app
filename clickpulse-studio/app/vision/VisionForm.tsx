"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus, X } from "lucide-react";
import { PSYCH_TRIGGERS, TRIGGER_META, type PsychTrigger } from "@/lib/schemas";
import type { ChannelDTO } from "@/lib/serialize";

export function VisionForm({ initial }: { initial: ChannelDTO | null }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    targetAudience: initial?.targetAudience ?? "",
    visionStatement: initial?.visionStatement ?? "",
    toneAndManner: initial?.toneAndManner ?? "",
  });
  const [rules, setRules] = useState<string[]>(initial?.forbiddenRules ?? []);
  const [triggers, setTriggers] = useState<PsychTrigger[]>(initial?.defaultTriggers ?? []);
  const [tag, setTag] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const addTag = () => {
    const t = tag.trim();
    if (t && !rules.includes(t)) setRules([...rules, t]);
    setTag("");
  };
  const toggleTrigger = (t: PsychTrigger) =>
    setTriggers(triggers.includes(t) ? triggers.filter((x) => x !== t) : [...triggers, t]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/channel", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, forbiddenRules: rules, defaultTriggers: triggers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "저장 실패");
      setMsg({ ok: true, text: "저장되었습니다. 이제 스튜디오에서 생성할 수 있어요." });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "저장 실패" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="card space-y-5 p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="name">채널명</label>
          <input id="name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="예: 퇴근후 사이드랩" />
        </div>
        <div>
          <label className="label" htmlFor="aud">타깃 시청자</label>
          <input id="aud" className="input" value={form.targetAudience} onChange={(e) => setForm({ ...form, targetAudience: e.target.value })} placeholder="예: 30대 직장인, 부업 입문자" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="vision">채널 정체성 / 비전</label>
        <textarea id="vision" rows={3} className="input" value={form.visionStatement} onChange={(e) => setForm({ ...form, visionStatement: e.target.value })} placeholder="예: 과장 없이 직접 검증한 숫자로 현실적인 부업 경로를 보여준다" />
      </div>
      <div>
        <label className="label" htmlFor="tone">톤앤매너</label>
        <input id="tone" className="input" value={form.toneAndManner} onChange={(e) => setForm({ ...form, toneAndManner: e.target.value })} placeholder="예: 담백하고 신뢰감 있는, 밝은 색감" />
      </div>

      <div>
        <span className="label">금기 요소 (Forbidden Rules)</span>
        <div className="flex gap-2">
          <input
            className="input"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addTag();
              }
            }}
            placeholder="예: 충격, 경악, 100% 보장, 빨간 화살표 — Enter로 추가"
            maxLength={40}
          />
          <button type="button" className="btn-ghost" onClick={addTag} aria-label="금기 요소 추가">
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {rules.length === 0 && <span className="text-xs text-gray-500">아직 없음</span>}
          {rules.map((r) => (
            <span key={r} className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-1 text-xs text-red-200">
              {r}
              <button type="button" onClick={() => setRules(rules.filter((x) => x !== r))} aria-label={`${r} 삭제`}>
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      </div>

      <div>
        <span className="label">주력 심리 트리거 (자동 모드에서 우선 배치)</span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PSYCH_TRIGGERS.map((t) => {
            const m = TRIGGER_META[t];
            const on = triggers.includes(t);
            return (
              <button
                type="button"
                key={t}
                onClick={() => toggleTrigger(t)}
                className={`rounded-xl border p-3 text-left text-sm transition ${on ? "border-pulse bg-pulse/10" : "border-ink-600 bg-ink-800 hover:border-ink-600/80"}`}
              >
                <span className="font-bold" style={{ color: m.color }}>
                  {m.emoji} {m.label}
                </span>
                {on && <Check className="float-right h-4 w-4 text-pulse" />}
                <p className="mt-1 text-[11px] text-gray-400">{m.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} 비전 저장
        </button>
        {msg && <span className={`text-sm ${msg.ok ? "text-emerald-400" : "text-red-400"}`}>{msg.text}</span>}
      </div>
    </form>
  );
}
