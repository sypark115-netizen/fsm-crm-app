import Link from 'next/link'
import { XCircle } from 'lucide-react'

export const metadata = { title: '결제 실패 | 클린에어 케어' }

export default async function PayFailPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <XCircle className="size-16 text-rose-500" />
      <h1 className="text-2xl font-bold text-slate-900">결제가 완료되지 않았습니다</h1>
      <p className="text-slate-600">{sp.message ?? '결제가 취소되었거나 실패했습니다.'}</p>
      <p className="text-sm text-slate-500">예약 접수는 이미 완료되었습니다. 담당자가 연락드려 현장결제로 진행할 수 있습니다.</p>
      <Link href="/cleanair#quote" className="mt-4 w-full rounded-xl bg-blue-900 py-3 font-semibold text-white">
        다시 시도하기
      </Link>
    </main>
  )
}
