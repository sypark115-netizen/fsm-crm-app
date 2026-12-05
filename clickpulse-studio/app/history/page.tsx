import { prisma } from "@/lib/db";
import { serializeVariant } from "@/lib/serialize";
import { HistoryClient, type HistoryItem } from "./HistoryClient";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const rows = await prisma.variant.findMany({
    where: { reviewStatus: "selected" },
    include: {
      project: { select: { id: true, workingTitle: true, createdAt: true, status: true } },
      feedbacks: { orderBy: { recordedAt: "desc" } },
    },
    orderBy: { project: { createdAt: "desc" } },
  });

  const items: HistoryItem[] = rows.map((r) => ({
    variant: serializeVariant(r),
    project: { id: r.project.id, workingTitle: r.project.workingTitle, createdAt: r.project.createdAt.toISOString(), status: r.project.status },
    feedbacks: r.feedbacks.map((f) => ({
      id: f.id,
      ctrPercent: f.ctrPercent,
      impressions: f.impressions,
      creatorNotes: f.creatorNotes,
      lessonLearned: f.lessonLearned,
      recordedAt: f.recordedAt.toISOString(),
    })),
  }));

  return (
    <div>
      <h1 className="text-2xl font-black">성과 로그 & 학습 루프</h1>
      <p className="mb-5 mt-1 text-sm text-gray-400">
        채택 시안의 실제 CTR과 회고를 남기세요. 회고 메모는 CTR 높은 순으로 다음 생성 프롬프트에 자동 반영됩니다.
      </p>
      <HistoryClient items={items} />
    </div>
  );
}
