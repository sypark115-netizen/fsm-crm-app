import Link from "next/link";
import { ArrowRight, BarChart3, ShieldCheck, Wand2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { getActiveChannel } from "@/lib/service";
import { serializeChannel } from "@/lib/serialize";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  draft: "초안",
  reviewing: "검수 중",
  approved: "채택 완료",
  published: "성과 기록됨",
};

export default async function Dashboard() {
  const [channelRow, projects, counts, avg] = await Promise.all([
    getActiveChannel(),
    prisma.project.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { _count: { select: { variants: true } } } }),
    prisma.project.groupBy({ by: ["status"], _count: true }),
    prisma.feedback.aggregate({ _avg: { ctrPercent: true }, _count: true }),
  ]);
  const channel = channelRow ? serializeChannel(channelRow) : null;
  const countOf = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;

  const actions = [
    { href: "/vision", icon: ShieldCheck, title: "채널 비전 & 가드레일", desc: channel ? "비전·금기 요소 수정" : "먼저 채널 비전을 설정하세요", hot: !channel },
    { href: "/studio", icon: Wand2, title: "새 썸네일 스튜디오", desc: "4가지 심리 각도 시안 생성", hot: !!channel },
    { href: "/history", icon: BarChart3, title: "성과 기록 & 학습", desc: "CTR·회고를 다음 생성에 반영", hot: false },
  ];

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
          클릭은 심리, 검수는 <span className="text-pulse">모바일</span>에서.
        </h1>
        <p className="mt-1 text-sm text-gray-400">
          채널 비전 → 4각도 시안 → 360px 피드 검수 → 성과 회고까지 한 흐름으로.
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {actions.map(({ href, icon: Icon, title, desc, hot }) => (
          <Link key={href} href={href} className={`card group flex items-start gap-3 p-4 hover:border-pulse/60 ${hot ? "border-pulse/60" : ""}`}>
            <Icon className="mt-0.5 h-5 w-5 text-pulse" />
            <div className="flex-1">
              <p className="font-bold">{title}</p>
              <p className="text-xs text-gray-400">{desc}</p>
            </div>
            <ArrowRight className="h-4 w-4 text-gray-500 transition group-hover:translate-x-0.5 group-hover:text-pulse" />
          </Link>
        ))}
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["검수 중", countOf("reviewing")],
          ["채택 완료", countOf("approved")],
          ["성과 기록", avg._count],
          ["평균 CTR", avg._avg.ctrPercent != null ? `${avg._avg.ctrPercent.toFixed(1)}%` : "—"],
        ].map(([k, v]) => (
          <div key={k as string} className="card p-4">
            <p className="text-xs text-gray-400">{k}</p>
            <p className="mt-1 text-2xl font-black">{v}</p>
          </div>
        ))}
      </section>

      <section className="card p-4">
        <h2 className="mb-3 font-bold">최근 프로젝트</h2>
        {projects.length === 0 ? (
          <p className="text-sm text-gray-500">아직 프로젝트가 없습니다.</p>
        ) : (
          <ul className="divide-y divide-ink-700">
            {projects.map((p) => (
              <li key={p.id}>
                <Link href={`/review/${p.id}`} className="flex items-center gap-3 py-2.5 text-sm hover:text-white">
                  <span className="flex-1 truncate">{p.workingTitle}</span>
                  <span className="text-xs text-gray-500">{p._count.variants}개 시안</span>
                  <span className="rounded-full bg-ink-700 px-2 py-0.5 text-xs text-gray-300">{STATUS_LABEL[p.status] ?? p.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
