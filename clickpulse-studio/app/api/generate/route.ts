import { NextResponse } from "next/server";
import { GenerateRequestSchema } from "@/lib/schemas";
import { createProjectWithVariants } from "@/lib/service";
import { VisionLockError } from "@/lib/pipeline";
import { handleRouteError, jsonError } from "@/lib/http";
import { getAiMode } from "@/lib/ai";

export const dynamic = "force-dynamic";
// 실 API 모드에서 4각도 텍스트 + 이미지 생성 시간을 고려
export const maxDuration = 300;

export async function POST(req: Request) {
  try {
    const input = GenerateRequestSchema.parse(await req.json());
    const { project, lessonsUsed } = await createProjectWithVariants(input);
    return NextResponse.json({ projectId: project.id, lessonsUsed, mode: getAiMode() }, { status: 201 });
  } catch (err) {
    if (err instanceof VisionLockError) return jsonError(err.message, 422, { forbiddenHits: err.hits });
    return handleRouteError(err);
  }
}
