import { AlertTriangle, CheckCircle2, OctagonX } from "lucide-react";
import type { ReadabilityWarning } from "@/lib/schemas";

export function WarningList({ warnings, compact }: { warnings: ReadabilityWarning[]; compact?: boolean }) {
  if (warnings.length === 0) {
    return (
      <p className="flex items-center gap-1 text-xs text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5" /> 가독성·가드레일 통과
      </p>
    );
  }
  return (
    <ul className="space-y-1">
      {warnings.map((w, i) => (
        <li
          key={`${w.code}-${i}`}
          className={`flex items-start gap-1.5 text-xs ${w.severity === "error" ? "text-red-300" : "text-amber-300"}`}
        >
          {w.severity === "error" ? (
            <OctagonX className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          ) : (
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          )}
          <span className={compact ? "line-clamp-1" : ""}>{w.message}</span>
        </li>
      ))}
    </ul>
  );
}
