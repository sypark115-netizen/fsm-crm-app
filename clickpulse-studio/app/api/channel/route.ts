import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ChannelInputSchema } from "@/lib/schemas";
import { getActiveChannel } from "@/lib/service";
import { handleRouteError } from "@/lib/http";
import { serializeChannel } from "@/lib/serialize";

export const dynamic = "force-dynamic";

/** MVP: 단일 활성 채널 조회 */
export async function GET() {
  const ch = await getActiveChannel();
  return NextResponse.json({ channel: ch ? serializeChannel(ch) : null });
}

/** 활성 채널 생성 또는 갱신 */
export async function PUT(req: Request) {
  try {
    const input = ChannelInputSchema.parse(await req.json());
    const data = {
      name: input.name,
      targetAudience: input.targetAudience,
      visionStatement: input.visionStatement,
      toneAndManner: input.toneAndManner,
      forbiddenRules: JSON.stringify([...new Set(input.forbiddenRules)]),
      defaultTriggers: JSON.stringify([...new Set(input.defaultTriggers)]),
    };
    const existing = await getActiveChannel();
    const ch = existing
      ? await prisma.channel.update({ where: { id: existing.id }, data })
      : await prisma.channel.create({ data });
    return NextResponse.json({ channel: serializeChannel(ch) });
  } catch (err) {
    return handleRouteError(err);
  }
}
