import "server-only";
import { prisma } from "./db";
import {
  StringArraySchema,
  TriggerArraySchema,
  parseJsonColumn,
  type GenerateRequest,
} from "./schemas";
import { generateAllAngles } from "./pipeline";
import { getImageGenerator, getTextGenerator, mockImageGenerator, mockTextGenerator } from "./ai";
import type { Channel } from "@prisma/client";

export function channelToContext(ch: Channel) {
  return {
    name: ch.name,
    targetAudience: ch.targetAudience,
    visionStatement: ch.visionStatement,
    toneAndManner: ch.toneAndManner,
    forbiddenRules: parseJsonColumn(ch.forbiddenRules, StringArraySchema, []),
  };
}

export async function getActiveChannel() {
  return prisma.channel.findFirst({ orderBy: { createdAt: "asc" } });
}

/**
 * 학습 루프: 성과 기록 중 회고 메모가 있는 항목을 CTR 높은 순으로 최대 5개.
 * 각 메모에 CTR·트리거를 붙여 생성 프롬프트 컨텍스트로 넘긴다.
 */
export async function getTopLessons(channelId: string, limit = 5): Promise<string[]> {
  const rows = await prisma.feedback.findMany({
    where: { lessonLearned: { not: "" }, project: { channelId } },
    orderBy: { ctrPercent: "desc" },
    take: limit,
    include: { variant: { select: { psychTrigger: true, thumbnailText: true } } },
  });
  return rows.map(
    (r) => `[CTR ${r.ctrPercent}% · ${r.variant.psychTrigger} · "${r.variant.thumbnailText}"] ${r.lessonLearned}`,
  );
}

export async function createProjectWithVariants(input: GenerateRequest) {
  const channel = await prisma.channel.findUnique({ where: { id: input.channelId } });
  if (!channel) throw new Error("채널 비전이 설정되지 않았습니다. /vision 에서 먼저 저장하세요.");

  const lessons = await getTopLessons(channel.id);
  const results = await generateAllAngles(
    {
      channel: channelToContext(channel),
      channelDefaults: parseJsonColumn(channel.defaultTriggers, TriggerArraySchema, []),
      workingTitle: input.workingTitle,
      sourceSummary: input.sourceSummary,
      keyHook: input.keyHook,
      selectedTrigger: input.selectedTrigger,
      lessons,
    },
    getTextGenerator(),
    mockTextGenerator,
  );

  const project = await prisma.project.create({
    data: {
      channelId: channel.id,
      workingTitle: input.workingTitle,
      sourceSummary: input.sourceSummary,
      keyHook: input.keyHook,
      selectedTrigger: input.selectedTrigger,
      status: "reviewing",
    },
  });

  // 배경 이미지도 병렬 생성. 실패 시 Mock 배경으로 대체.
  const imageGen = getImageGenerator();
  await Promise.all(
    results.map(async (r) => {
      const variant = await prisma.variant.create({
        data: {
          projectId: project.id,
          thumbnailText: r.draft.thumbnailText,
          videoTitle: r.draft.videoTitle,
          visualPrompt: r.draft.visualPrompt,
          layoutConfig: JSON.stringify(r.layout),
          psychTrigger: r.trigger,
          psychRationale: r.draft.psychRationale,
          readabilityWarnings: JSON.stringify(r.warnings),
        },
      });
      const imgReq = {
        id: variant.id,
        visualPrompt: r.draft.visualPrompt,
        trigger: r.trigger,
        accentColor: r.layout.accentColor,
        textAnchor: r.layout.anchor,
      };
      let imageUrl: string;
      try {
        imageUrl = await imageGen.generate(imgReq);
      } catch (err) {
        console.error(`[image:${r.trigger}] ${imageGen.name} 실패 → mock 대체`, err);
        imageUrl = await mockImageGenerator.generate(imgReq);
      }
      await prisma.variant.update({ where: { id: variant.id }, data: { imageUrl } });
    }),
  );

  return { project, lessonsUsed: lessons.length };
}
