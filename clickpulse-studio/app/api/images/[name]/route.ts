import { readFile } from "node:fs/promises";
import path from "node:path";
import { IMAGE_DIR } from "@/lib/ai/openai-image";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  // 경로 조작 방지: 생성기가 만드는 <cuid>.png 형식만 허용
  if (!/^[a-z0-9]+\.png$/i.test(name)) return new Response("Not found", { status: 404 });
  try {
    const buf = await readFile(path.join(IMAGE_DIR, name));
    return new Response(new Uint8Array(buf), {
      headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
