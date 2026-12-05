"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BarChart3, LayoutDashboard, ShieldCheck, Wand2 } from "lucide-react";

const LINKS = [
  { href: "/", label: "대시보드", icon: LayoutDashboard },
  { href: "/vision", label: "비전 설정", icon: ShieldCheck },
  { href: "/studio", label: "새 스튜디오", icon: Wand2 },
  { href: "/history", label: "성과 기록", icon: BarChart3 },
];

export function Nav({ mode }: { mode: { text: "live" | "mock"; image: "live" | "mock" } }) {
  const path = usePathname();
  const isMock = mode.text === "mock" || mode.image === "mock";
  return (
    <header className="sticky top-0 z-30 border-b border-ink-700 bg-ink-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 sm:px-6">
        <Link href="/" className="mr-2 flex items-center gap-2 font-black tracking-tight">
          <Activity className="h-5 w-5 text-pulse" />
          <span>
            Click<span className="text-pulse">Pulse</span>
          </span>
        </Link>
        <nav className="flex flex-1 gap-1 overflow-x-auto">
          {LINKS.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? path === "/" : path.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm ${
                  active ? "bg-ink-700 text-white" : "text-gray-400 hover:bg-ink-800 hover:text-gray-200"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
        </nav>
        <span
          title={`텍스트: ${mode.text} / 이미지: ${mode.image}`}
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
            isMock ? "bg-amber-500/15 text-amber-300" : "bg-emerald-500/15 text-emerald-300"
          }`}
        >
          {mode.text === "live" && mode.image === "live" ? "LIVE API" : mode.text === "live" ? "LIVE 텍스트 · Mock 이미지" : "MOCK 모드"}
        </span>
      </div>
    </header>
  );
}
