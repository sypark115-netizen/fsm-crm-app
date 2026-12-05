import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { serializeVariant } from "@/lib/serialize";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: { variants: true, channel: { select: { name: true } } },
  });
  if (!project) return jsonError("프로젝트를 찾을 수 없습니다", 404);
  return NextResponse.json({ project: { ...project, variants: project.variants.map(serializeVariant) } });
}
