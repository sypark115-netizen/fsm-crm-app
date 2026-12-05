import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status });
}

/** 라우트 핸들러 공통 에러 변환 */
export function handleRouteError(err: unknown) {
  if (err instanceof ZodError) {
    return jsonError(err.issues[0]?.message ?? "입력값이 올바르지 않습니다", 422, err.issues);
  }
  if (err instanceof SyntaxError) return jsonError("JSON 본문이 올바르지 않습니다", 400);
  console.error(err);
  return jsonError(err instanceof Error ? err.message : "서버 오류", 500);
}
