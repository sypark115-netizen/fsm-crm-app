import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import type { ImageGenerator } from "./types";

const MODEL = process.env.OPENAI_IMAGE_MODEL || "gpt-image-1";
export const IMAGE_DIR = path.join(process.cwd(), "data", "images");

const ImageResponseSchema = z.object({
  data: z.array(z.object({ b64_json: z.string().min(1) })).min(1),
});

/** OpenAI Images API → data/images/<id>.png 저장 → /api/images/<id>.png 로 서빙. */
export const openaiImageGenerator: ImageGenerator = {
  name: `openai:${MODEL}`,
  async generate(req) {
    const res = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({ model: MODEL, prompt: req.visualPrompt, size: "1536x1024", n: 1 }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!res.ok) {
      throw new Error(`이미지 API 오류 ${res.status}: ${(await res.text()).slice(0, 200)}`);
    }
    const parsed = ImageResponseSchema.parse(await res.json());
    await mkdir(IMAGE_DIR, { recursive: true });
    const file = `${req.id}.png`;
    await writeFile(path.join(IMAGE_DIR, file), Buffer.from(parsed.data[0].b64_json, "base64"));
    return `/api/images/${file}`;
  },
};
