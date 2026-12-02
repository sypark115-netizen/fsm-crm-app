import Link from 'next/link'
import { after } from 'next/server'
import { CheckCircle2, XCircle } from 'lucide-react'
import { getOrderByToken, recordPayment } from '@/lib/notion'
import { allowedPaymentAmounts, tokenFromOrderId } from '@/lib/cleanair/booking'
import { confirmTossPayment, isTossConfigured } from '@/lib/cleanair/toss'
import { formatWon } from '@/lib/cleanair/pricing'
import { sendCustomerMessage } from '@/lib/cleanair/alimtalk'
import { siteOrigin } from '@/lib/cleanair/server'
import { slotOf } from '@/lib/cleanair/availability'
import { notifyOwner } from '@/lib/cleanair/notify'
import TrackPurchase from './TrackPurchase'

export const metadata = { title: '결제 결과 | 클린에어 케어' }

type Search = Promise<Record<string, string | string[] | undefined>>
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''

async function confirm(sp: Awaited<Search>): Promise<{ ok: boolean; message: string; amount?: number; token?: string; demo?: boolean; orderId?: string }> {
  // 데모: 결제키 미설정 환경에서만 화면 흐름 확인용
  if (one(sp.demo) === '1' && !isTossConfigured()) {
    return { ok: true, message: '[데모] 결제가 시뮬레이션되었습니다. 실제 결제는 발생하지 않았습니다.', amount: Number(one(sp.amount)) || 0, demo: true }
  }
  const paymentKey = one(sp.paymentKey)
  const orderId = one(sp.orderId)
  const amount = Number(one(sp.amount))
  const token = tokenFromOrderId(orderId)
  if (!paymentKey || !token || !Number.isInteger(amount)) return { ok: false, message: '잘못된 결제 정보입니다.' }

  const order = await getOrderByToken(token)
  if (!order) return { ok: false, message: '예약 정보를 찾을 수 없습니다.' }
  if (!allowedPaymentAmounts(order.quoteAmount).includes(amount)) {
    return { ok: false, message: '결제 금액이 견적과 일치하지 않아 승인하지 않았습니다.' }
  }

  const result = await confirmTossPayment(paymentKey, orderId, amount)
  if (!result.ok) return { ok: false, message: result.error ?? '결제 승인 실패', token }
  if (!result.alreadyProcessed) {
    const kind = amount === order.quoteAmount ? '전액' : '예약금'
    await recordPayment(order.id, amount, `온라인 ${kind} 결제 ${formatWon(amount)} (${result.method ?? ''}, ${orderId})`)
    after(() =>
      sendCustomerMessage('PAID', order.phone, {
        고객명: order.customerName.startsWith('고객(') ? '고객' : order.customerName,
        방문일: order.visitDate?.slice(0, 10) ?? '',
        시간대: slotOf(order) ?? '협의',
        지역: order.address,
        견적금액: order.quoteAmount ?? 0,
        결제금액: amount,
        진행현황링크: `${siteOrigin()}/track/${token}`,
      })
    )
    after(() => notifyOwner(`💳 클린에어 케어 ${kind} 결제 ${formatWon(amount)} · ${order.customerName} · ${order.visitDate?.slice(0, 10) ?? ''}`))
  }
  return { ok: true, message: '결제가 완료되어 예약이 확정되었습니다.', amount, token, orderId }
}

export default async function PaySuccessPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams
  let r: Awaited<ReturnType<typeof confirm>>
  try {
    r = await confirm(sp)
  } catch (error) {
    console.error(error)
    r = { ok: false, message: '결제 확인 중 오류가 발생했습니다. 고객센터로 문의해주세요.' }
  }
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      {r.ok ? <CheckCircle2 className="size-16 text-sky-600" /> : <XCircle className="size-16 text-rose-500" />}
      <h1 className="text-2xl font-bold text-slate-900">{r.ok ? '예약 확정 완료' : '결제 확인 실패'}</h1>
      <p className="text-slate-600">{r.message}</p>
      {r.ok && r.amount && !r.demo ? <TrackPurchase amount={r.amount} orderId={r.orderId ?? ''} /> : null}
      {r.ok && r.amount ? <p className="text-lg font-semibold text-blue-900">결제금액 {formatWon(r.amount)}</p> : null}
      {r.ok && <p className="text-sm text-slate-500">담당 엔지니어 배정 후 방문 전날 연락드립니다.</p>}
      <div className="mt-4 flex w-full flex-col gap-2">
        {r.token && (
          <Link href={`/track/${r.token}`} className="rounded-xl bg-blue-900 py-3 font-semibold text-white">
            실시간 진행현황 보기
          </Link>
        )}
        <Link href="/cleanair" className="rounded-xl border border-slate-300 py-3 font-semibold text-slate-700">
          처음으로
        </Link>
      </div>
    </main>
  )
}
