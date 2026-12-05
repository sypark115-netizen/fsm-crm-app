import Link from "next/link";
import { Lock } from "lucide-react";
import type { ChannelDTO } from "@/lib/serialize";

/** 생성·검수 화면 상단에 고정되는 Vision Lock 배지 */
export function VisionLockBadge({ channel }: { channel: ChannelDTO }) {
  return (
    <div className="sticky top-[57px] z-20 -mx-4 mb-5 border-b border-ink-700 bg-ink-950/95 px-4 py-2 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-300">
          <Lock className="h-3 w-3" /> Vision Lock
        </span>
        <span className="font-semibold text-gray-200">{channel.name}</span>
        <span className="max-w-xl truncate text-gray-400" title={channel.visionStatement}>
          {channel.visionStatement}
        </span>
        <span className="text-gray-500">타깃: {channel.targetAudience}</span>
        {channel.forbiddenRules.length > 0 && (
          <span className="flex flex-wrap gap-1">
            {channel.forbiddenRules.map((r) => (
              <span key={r} className="rounded bg-red-500/15 px-1.5 py-0.5 text-red-300 line-through decoration-red-400/60">
                {r}
              </span>
            ))}
          </span>
        )}
        <Link href="/vision" className="ml-auto text-gray-400 underline-offset-2 hover:underline">
          수정
        </Link>
      </div>
    </div>
  );
}
