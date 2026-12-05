import { TRIGGER_META, type PsychTrigger } from "@/lib/schemas";

export function TriggerBadge({ trigger, primary }: { trigger: PsychTrigger; primary?: boolean }) {
  const m = TRIGGER_META[trigger];
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold"
      style={{ backgroundColor: `${m.color}22`, color: m.color }}
    >
      <span aria-hidden>{m.emoji}</span>
      {m.label}
      {primary && <span className="ml-0.5 rounded bg-white/10 px-1 text-[10px]">주력</span>}
    </span>
  );
}
