import { notFound } from 'next/navigation'
import { CheckCircle2, Circle, CalendarDays, Camera, Receipt } from 'lucide-react'
import { getOrderByToken, mapOrderStatusToTrackingStatus } from '@/lib/notion'
import type { TrackingStatus } from '@/types/order'

export const metadata = { title: '작업 진행현황', robots: { index: false } }

const STEPS: TrackingStatus[] = ['기사 배정 중', '이동 중 / 작업 중', '완료']
const won = (n: number) => `${n.toLocaleString('ko-KR')}원`

export default async function TrackPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const order = await getOrderByToken(token)
  if (!order) notFound()

  const trackingStatus = mapOrderStatusToTrackingStatus(order.status)
  const current = STEPS.indexOf(trackingStatus)
  const balance = order.quoteAmount != null ? Math.max(0, order.quoteAmount - (order.paymentAmount ?? 0)) : null

  return (
    <main className="mx-auto min-h-dvh max-w-md bg-slate-50 px-5 py-8 break-keep">
      <p className="text-sm font-bold text-sky-600">{order.brand}</p>
      <h1 className="mt-1 text-2xl font-extrabold text-slate-900">작업 진행현황</h1>

      <ol className="mt-6 space-y-0 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
        {STEPS.map((step, i) => {
          const done = i <= current
          return (
            <li key={step} className="flex gap-3">
              <div className="flex flex-col items-center">
                {done ? <CheckCircle2 className="size-6 text-sky-500" /> : <Circle className="size-6 text-slate-300" />}
                {i < STEPS.length - 1 && <span className={`my-1 h-8 w-0.5 ${i < current ? 'bg-sky-400' : 'bg-slate-200'}`} />}
              </div>
              <p className={`pt-0.5 ${i === current ? 'font-extrabold text-blue-900' : done ? 'text-slate-700' : 'text-slate-400'}`}>
                {step}
                {i === current && <span className="ml-2 rounded-full bg-sky-100 px-2 py-0.5 text-xs text-sky-700">현재</span>}
              </p>
            </li>
          )
        })}
      </ol>

      <div className="mt-4 space-y-3 rounded-2xl bg-white p-5 text-sm ring-1 ring-slate-200">
        {order.visitDate && (
          <p className="flex items-center gap-2">
            <CalendarDays className="size-4 text-slate-400" /> 방문예정일 <b className="ml-auto">{order.visitDate.slice(0, 10)}</b>
          </p>
        )}
        {order.quoteAmount != null && (
          <p className="flex items-center gap-2">
            <Receipt className="size-4 text-slate-400" /> 견적금액 <b className="ml-auto">{won(order.quoteAmount)}</b>
          </p>
        )}
        {(order.paymentAmount ?? 0) > 0 && (
          <p className="flex items-center gap-2 pl-6">
            결제완료 <b className="ml-auto text-sky-700">{won(order.paymentAmount!)}</b>
          </p>
        )}
        {balance != null && (order.paymentAmount ?? 0) > 0 && (
          <p className="flex items-center gap-2 pl-6">
            잔금(현장결제) <b className="ml-auto">{won(balance)}</b>
          </p>
        )}
      </div>

      {order.photoLink && (
        <a href={order.photoLink} target="_blank" rel="noopener noreferrer" className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-blue-900 py-4 font-bold text-white">
          <Camera className="size-5" /> 세척 전/후 사진 리포트 보기
        </a>
      )}
      <p className="mt-6 text-center text-xs text-slate-400">작업 상태가 바뀌면 이 페이지에 반영됩니다. 새로고침해 확인하세요.</p>
    </main>
  )
}
