import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { StringArraySchema, VariantPatchSchema, parseJsonColumn, parseLayout } from "@/lib/schemas";
import { checkReadability, hasBlockingWarning } from "@/lib/readability";
import { handleRouteError, jsonError } from "@/lib/http";
import { serializeVariant } from "@/lib/serialize";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const patch = VariantPatchSchema.parse(await req.json());
    const current = await prisma.variant.findUnique({
      where: { id },
      include: { project: { include: { channel: true } } },
    });
    if (!current) return jsonError("시안을 찾을 수 없습니다", 404);

    const thumbnailText = patch.thumbnailText ?? current.thumbnailText;
    const videoTitle = patch.videoTitle ?? current.videoTitle;
    const layout = patch.layoutConfig ?? parseLayout(current.layoutConfig);
    const forbiddenRules = parseJsonColumn(current.project.channel.forbiddenRules, StringArraySchema, []);
    // 텍스트·레이아웃이 바뀌면 서버에서 가독성/가드레일 재검사 (클라이언트 결과를 신뢰하지 않음)
    const warnings = checkReadability(thumbnailText, videoTitle, { forbiddenRules, layout });

    if (patch.reviewStatus === "selected" && hasBlockingWarning(warnings)) {
      return jsonError("Vision Lock 위반(금기 요소) 시안은 최종 채택할 수 없습니다. 문구를 수정하세요.", 409, warnings);
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (patch.reviewStatus === "selected") {
        // 프로젝트당 최종 채택은 1개 — 기존 채택은 후보로 강등
        await tx.variant.updateMany({
          where: { projectId: current.projectId, reviewStatus: "selected", NOT: { id } },
          data: { reviewStatus: "shortlisted" },
        });
        await tx.project.update({ where: { id: current.projectId }, data: { status: "approved" } });
      } else if (patch.reviewStatus && current.reviewStatus === "selected") {
        await tx.project.update({ where: { id: current.projectId }, data: { status: "reviewing" } });
      }
      return tx.variant.update({
        where: { id },
        data: {
          thumbnailText,
          videoTitle,
          layoutConfig: JSON.stringify(layout),
          readabilityWarnings: JSON.stringify(warnings),
          ...(patch.reviewStatus ? { reviewStatus: patch.reviewStatus } : {}),
        },
      });
    });
    return NextResponse.json({ variant: serializeVariant(updated) });
  } catch (err) {
    return handleRouteError(err);
  }
}
