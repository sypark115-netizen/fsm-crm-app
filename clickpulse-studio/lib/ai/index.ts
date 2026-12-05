import "server-only";
import { anthropicTextGenerator } from "./anthropic-text";
import { mockImageGenerator } from "./mock-image";
import { mockTextGenerator } from "./mock-text";
import { openaiImageGenerator } from "./openai-image";
import type { ImageGenerator, TextGenerator } from "./types";

/** 키가 있으면 실제 API, 없으면 Realistic Mock. */
export function getTextGenerator(): TextGenerator {
  return process.env.ANTHROPIC_API_KEY ? anthropicTextGenerator : mockTextGenerator;
}

export function getImageGenerator(): ImageGenerator {
  return process.env.OPENAI_API_KEY ? openaiImageGenerator : mockImageGenerator;
}

export function getAiMode() {
  return {
    text: process.env.ANTHROPIC_API_KEY ? "live" : "mock",
    image: process.env.OPENAI_API_KEY ? "live" : "mock",
  } as const;
}

export { mockImageGenerator, mockTextGenerator };
