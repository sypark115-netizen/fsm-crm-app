'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, X, CalendarPlus, MapPinned, CreditCard, Loader2 } from 'lucide-react'
import { formatWon, type PayMethod, type Quote } from '@/lib/cleanair/pricing'
import { requestTossPayment, tossClientKey } from './toss'
import { track } from './analytics'

export interface BookingResult {
  token: string
  demo: boolean
  quote: Quote
  payNow: number
  orderName: string
  trackUrl: string | null
  visitDate: string
  timeSlot: string
  region: string
  phone: string
  payMethod: PayMethod
}

const SLOT_TIME: Record<string, [string, string]> = { 오전: ['090000', '120000'], 오후: ['130000', '180000'], 협의: ['090000', '180000'] }

function downloadIcs(r: BookingResult) {
  const d = r.visitDate.replaceAll('-', '')
  const [s, e] = SLOT_TIME[r.timeSlot] ?? SLOT_TIME['협의']
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CleanAir Care//KO',
    'BEGIN:VEVENT',
    `UID:${r.token}@cleanair-care`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART;TZID=Asia/Seoul:${d}T${s}`,
    `DTEND;TZID=Asia/Seoul:${d}T${e}`,
    `SUMMARY:클린에어 케어 방문 세척 (${r.timeSlot})`,
    `LOCATION:${r.region}`,
    `DESCRIPTION:${r.orderName} / 예상 견적 ${formatWon(r.quote.total)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'cleanair-care-booking.ics'
  a.click()
  URL.revokeObjectURL(url)
}

export default function BookingModal({ result: r, onClose }: { result: BookingResult; onClose: () => void }) {
  const router = useRouter()
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  async function pay() {
    setPaying(true)
    setPayError('')
    track('InitiateCheckout', { value: r.payNow, eventId: r.token })
    try {
      // 결제키가 없거나 CRM 미연동(데모 예약)이면 결제 흐름만 시뮬레이션
      if (!tossClientKey() || r.demo) {
        router.push(`/cleanair/pay/success?demo=1&amount=${r.payNow}`)
        return
      }
      await requestTossPayment({
        amount: r.payNow,
        orderId: `${r.token}-${Date.now().toString(36)}`,
        orderName: r.orderName,
        customerMobilePhone: r.phone.replaceAll('-', ''),
      })
    } catch (err) {
      setPayError(err instanceof Error ? err.message : '결제창을 열지 못했습니다.')
      setPaying(false)
    }
  }

  const q = r.quote
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="booking-done-title" onClick={onClose}>
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-8 text-sky-500" />
            <div>
              <h2 id="booking-done-title" className="text-xl font-extrabold text-slate-900">
                예약 신청이 접수되었습니다
              </h2>
              <p className="text-sm text-slate-500">{r.payNow > 0 ? '결제를 완료하면 일정이 즉시 확정됩니다.' : '담당자가 곧 연락드려 일정을 확정합니다.'}</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="닫기" className="rounded-full p-1 text-slate-400 hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </div>
        {r.demo && <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">데모 모드: CRM(노션)이 연결되지 않아 저장되지 않았습니다.</p>}

        <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-2xl bg-slate-50 p-4 text-sm">
          <dt className="text-slate-500">방문 일정</dt>
          <dd className="font-semibold">
            {r.visitDate} · {r.timeSlot}
          </dd>
          <dt className="text-slate-500">방문 지역</dt>
          <dd className="font-semibold">{r.region}</dd>
          <dt className="text-slate-500">연락처</dt>
          <dd className="font-semibold">{r.phone}</dd>
        </dl>

        <h3 className="mt-5 mb-2 font-bold text-slate-900">예상 견적서</h3>
        <table className="w-full text-sm">
          <tbody>
            {q.lines.map((l) => (
              <tr key={l.label} className="border-b border-slate-100">
                <td className="py-2">{l.label}</td>
                <td className="py-2 text-right text-slate-500">
                  {formatWon(l.unitPrice)} × {l.qty}
                </td>
                <td className="py-2 text-right">{formatWon(l.amount)}</td>
              </tr>
            ))}
            <tr>
              <td className="pt-3 text-slate-500" colSpan={2}>
                정가 합계
              </td>
              <td className="pt-3 text-right">{formatWon(q.subtotal)}</td>
            </tr>
            {q.discountAmount > 0 && (
              <tr className="text-rose-600">
                <td colSpan={2}>{q.discountLabel}</td>
                <td className="text-right">-{formatWon(q.discountAmount)}</td>
              </tr>
            )}
            <tr className="text-lg font-extrabold text-blue-900">
              <td className="pt-2" colSpan={2}>
                총 예상 금액
              </td>
              <td className="pt-2 text-right">{formatWon(q.total)}</td>
            </tr>
          </tbody>
        </table>

        <div className="mt-6 space-y-2">
          {r.payNow > 0 && (
            <button onClick={pay} disabled={paying} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-900 py-4 text-lg font-extrabold text-white disabled:opacity-60">
              {paying ? <Loader2 className="size-5 animate-spin" /> : <CreditCard className="size-5" />}
              {formatWon(r.payNow)} 결제하고 예약 확정
            </button>
          )}
          {payError && <p className="text-sm text-rose-600" role="alert">{payError}</p>}
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => downloadIcs(r)} className="flex items-center justify-center gap-1.5 rounded-xl py-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-300">
              <CalendarPlus className="size-4" /> 내 캘린더에 추가
            </button>
            {r.trackUrl ? (
              <a href={r.trackUrl} className="flex items-center justify-center gap-1.5 rounded-xl py-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-300">
                <MapPinned className="size-4" /> 진행현황 보기
              </a>
            ) : (
              <button onClick={onClose} className="rounded-xl py-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-300">
                닫기
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
