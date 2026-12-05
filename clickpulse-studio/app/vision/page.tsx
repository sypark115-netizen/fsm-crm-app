import { getActiveChannel } from "@/lib/service";
import { serializeChannel } from "@/lib/serialize";
import { VisionForm } from "./VisionForm";

export const dynamic = "force-dynamic";

export default async function VisionPage() {
  const ch = await getActiveChannel();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-black">채널 비전 & 가드레일</h1>
      <p className="mb-6 mt-1 text-sm text-gray-400">
        모든 생성은 이 기준(Vision Lock)을 먼저 통과합니다. 금기 요소는 입력·문구·제목·이미지 프롬프트 전부에서 차단됩니다.
      </p>
      <VisionForm initial={ch ? serializeChannel(ch) : null} />
    </div>
  );
}
