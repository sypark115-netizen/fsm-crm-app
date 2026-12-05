import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { FeedbackInputSchema } from "@/lib/schemas";
import { handleRouteError, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const feedbacks = await prisma.feedback.findMany({ orderBy: { recordedAt: "desc" } });
  return NextResponse.json({ feedbacks });
}

export async function POST(req: Request) {
  try {
    const input = FeedbackInputSchema.parse(await req.json());
    const variant = await prisma.variant.findUnique({ where: { id: input.variantId } });
    if (!variant) return jsonError("시안을 찾을 수 없습니다", 404);
    if (variant.reviewStatus !== "selected") return jsonError("최종 채택된 시안에만 성과를 기록할 수 있습니다", 409);

    const [feedback] = await prisma.$transaction([
      prisma.feedback.create({
        data: {
          projectId: variant.projectId,
          variantId: variant.id,
          ctrPercent: input.ctrPercent,
          impressions: input.impressions,
          creatorNotes: input.creatorNotes,
          lessonLearned: input.lessonLearned,
        },
      }),
      prisma.project.update({ where: { id: variant.projectId }, data: { status: "published" } }),
    ]);
    return NextResponse.json({ feedback }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
