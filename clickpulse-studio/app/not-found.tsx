import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card mx-auto max-w-md p-6 text-center">
      <p className="font-bold">페이지를 찾을 수 없습니다</p>
      <Link href="/" className="btn-ghost mt-4">대시보드로</Link>
    </div>
  );
}
