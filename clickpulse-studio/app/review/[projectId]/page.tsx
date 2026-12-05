import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { serializeChannel, serializeVariant } from "@/lib/serialize";
import { orderTriggers } from "@/lib/pipeline";
import { VisionLockBadge } from "@/components/VisionLockBadge";
import { ReviewClient } from "./ReviewClient";

export const dynamic = "force-dynamic";

export default async function ReviewPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { variants: true, channel: true },
  });
  if (!project) notFound();

  const channel = serializeChannel(project.channel);
  const sel = project.selectedTrigger as Parameters<typeof orderTriggers>[0];
  const order = orderTriggers(sel, channel.defaultTriggers);
  const variants = project.variants
    .map(serializeVariant)
    .sort((a, b) => order.indexOf(a.psychTrigger) - order.indexOf(b.psychTrigger));

  return (
    <div>
      <VisionLockBadge channel={channel} />
      <div className="mb-4">
        <p className="text-xs text-gray-500">Human-on-the-Loop 검수</p>
        <h1 className="text-xl font-black sm:text-2xl">{project.workingTitle}</h1>
        <p className="text-sm text-gray-400">훅: {project.keyHook}</p>
      </div>
      <ReviewClient channel={channel} initialVariants={variants} primaryTrigger={order[0]} />
    </div>
  );
}
