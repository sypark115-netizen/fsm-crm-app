import Link from "next/link";
import { getActiveChannel, getTopLessons } from "@/lib/service";
import { serializeChannel } from "@/lib/serialize";
import { VisionLockBadge } from "@/components/VisionLockBadge";
import { StudioForm } from "./StudioForm";

export const dynamic = "force-dynamic";

export default async function StudioPage() {
  const row = await getActiveChannel();
  if (!row) {
    return (
      <div className="card mx-auto max-w-lg p-6 text-center">
        <p className="font-bold">Vision Lock: 채널 비전이 없습니다</p>
        <p className="mt-1 text-sm text-gray-400">가드레일 없이 생성하지 않습니다. 먼저 채널 비전을 설정하세요.</p>
        <Link href="/vision" className="btn-primary mt-4">비전 설정하러 가기</Link>
      </div>
    );
  }
  const channel = serializeChannel(row);
  const lessons = await getTopLessons(channel.id);
  return (
    <div>
      <VisionLockBadge channel={channel} />
      <h1 className="text-2xl font-black">썸네일·제목 생성 스튜디오</h1>
      <p className="mb-5 mt-1 text-sm text-gray-400">호기심·두려움·욕망·재미 4가지 심리 각도의 시안을 병렬로 만들고 바로 검수 화면으로 이동합니다.</p>
      <StudioForm channel={channel} lessons={lessons} />
    </div>
  );
}
