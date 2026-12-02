'use client'

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { Minus, Plus, Fan, AirVent, LayoutGrid, Wind, BadgePercent, MapPin, Smartphone, Loader2, CreditCard, Wallet, Banknote, type LucideIcon } from 'lucide-react'
import {
  DEVICES,
  DEPOSIT_AMOUNT,
  MAX_PER_DEVICE,
  OUTDOOR_PRICE,
  formatPhone,
  formatWon,
  isValidMobile,
  payNowAmount,
  type DeviceId,
  type PayMethod,
  type Quantities,
  type Quote,
} from '@/lib/cleanair/pricing'
import { type TimeSlot, type Utm } from '@/lib/cleanair/booking'
import { bookingDates, type Availability } from '@/lib/cleanair/availability'
import DateSlotPicker from './DateSlotPicker'
import { track } from './analytics'
import BookingModal, { type BookingResult } from './BookingModal'

const DEVICE_ICON: Record<DeviceId, LucideIcon> = { stand: Fan, ceiling12: AirVent, ceiling4: LayoutGrid }

interface Props {
  quantities: Quantities
  setQuantities: Dispatch<SetStateAction<Quantities>>
  outdoor: number
  setOutdoor: Dispatch<SetStateAction<number>>
  quote: Quote
  utm: Utm
}

export default function QuoteBooking({ quantities, setQuantities, outdoor, setOutdoor, quote, utm }: Props) {
  const [visitDate, setVisitDate] = useState('')
  const [timeSlot, setTimeSlot] = useState<TimeSlot | ''>('')
  const [region, setRegion] = useState('')
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [payMethod, setPayMethod] = useState<PayMethod>('deposit')
  const [agree, setAgree] = useState(false)
  const [website, setWebsite] = useState('') // 허니팟
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<BookingResult | null>(null)
  const [dates] = useState(() => bookingDates())
  const [availability, setAvailability] = useState<Availability>({})
  const [avLoading, setAvLoading] = useState(true)
  const quoteStarted = useRef(false)

  const refreshAvailability = useCallback(async () => {
    setAvLoading(true)
    try {
      const res = await fetch('/api/cleanair/availability', { cache: 'no-store' })
      const data = await res.json()
      setAvailability(data.days ?? {})
    } catch {
      /* 조회 실패 시 전부 열린 것으로 보고 접수 단계에서 서버가 최종 확인 */
    } finally {
      setAvLoading(false)
    }
  }, [])

  useEffect(() => {
    // 외부 시스템(예약 현황 API) 동기화
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshAvailability()
  }, [refreshAvailability])

  const pickDate = (d: string) => {
    setVisitDate(d)
    // 새 날짜에서 기존 시간대가 마감이면 선택 해제
    if (timeSlot && availability[d] && !availability[d][timeSlot].open) setTimeSlot('')
  }

  const changeQty = (id: DeviceId, delta: number) => {
    const next = { ...quantities, [id]: Math.min(MAX_PER_DEVICE, Math.max(0, quantities[id] + delta)) }
    setQuantities(next)
    if (!quoteStarted.current && delta > 0) {
      quoteStarted.current = true
      track('QuoteStart')
    }
    setOutdoor((o) => Math.min(o, next.stand + next.ceiling12 + next.ceiling4)) // 실외기는 실내기 대수 이내
  }

  const payNow = payNowAmount(payMethod, quote.total)
  const missing: string[] = []
  if (quote.unitCount === 0) missing.push('기기 선택')
  if (!visitDate) missing.push('방문일')
  if (!timeSlot) missing.push('시간대')
  if (region.trim().length < 2) missing.push('지역')
  if (!isValidMobile(phone)) missing.push('연락처')
  if (!agree) missing.push('개인정보 동의')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (missing.length) {
      setError(`${missing.join(', ')}을(를) 확인해주세요.`)
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch('/api/cleanair/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantities, outdoor, visitDate, timeSlot, region, phone, name, payMethod, utm, website }),
      })
      const data = await res.json()
      if (res.status === 409) {
        setTimeSlot('')
        refreshAvailability()
      }
      if (!res.ok) throw new Error(data.error ?? '예약 접수에 실패했습니다.')
      track('Lead', { value: quote.total, eventId: data.token, units: quote.unitCount })
      setResult({ ...data, visitDate, timeSlot, region, phone, payMethod })
    } catch (err) {
      setError(err instanceof Error ? err.message : '예약 접수에 실패했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <form onSubmit={submit} className="min-w-0 space-y-6" noValidate>
        {/* STEP 1 */}
        <Card step="1" title="기기 종류와 대수를 선택하세요" hint="여러 종류 동시 선택 가능">
          <div className="space-y-3">
            {DEVICES.map((d) => {
              const Icon = DEVICE_ICON[d.id]
              const qty = quantities[d.id]
              return (
                <div key={d.id} className={`flex items-center gap-3 rounded-2xl p-3 ring-1 transition ${qty ? 'bg-sky-50 ring-sky-300' : 'ring-slate-200'}`}>
                  <span className={`rounded-xl p-2.5 ${qty ? 'bg-blue-900 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    <Icon className="size-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-900">{d.name}</p>
                    <p className="truncate text-xs text-slate-500">{d.desc}</p>
                    <p className="text-sm font-semibold text-blue-900">{formatWon(d.price)} / 대</p>
                  </div>
                  <Stepper value={qty} onMinus={() => changeQty(d.id, -1)} onPlus={() => changeQty(d.id, 1)} label={d.name} max={MAX_PER_DEVICE} />
                </div>
              )
            })}
            <div className={`flex items-center gap-3 rounded-2xl border-2 border-dashed p-3 transition ${outdoor ? 'border-sky-300 bg-sky-50' : 'border-slate-200'}`}>
              <span className="rounded-xl bg-slate-100 p-2.5 text-slate-500">
                <Wind className="size-6" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-slate-900">
                  실외기 고압 세척 추가 <span className="text-xs font-medium text-slate-400">(옵션)</span>
                </p>
                <p className="text-sm font-semibold text-blue-900">+{formatWon(OUTDOOR_PRICE)} / 대</p>
              </div>
              <Stepper
                value={outdoor}
                onMinus={() => setOutdoor((o) => Math.max(0, o - 1))}
                onPlus={() => setOutdoor((o) => Math.min(quote.unitCount, o + 1))}
                label="실외기"
                max={quote.unitCount}
              />
            </div>
          </div>
        </Card>

        {/* STEP 2 */}
        <Card step="2" title="다대수 할인이 자동 적용됩니다">
          <div className="grid grid-cols-3 gap-2 text-center text-sm">
            {[
              { min: 1, label: '1대', rate: '정가' },
              { min: 2, label: '2대 이상', rate: '10% 할인' },
              { min: 5, label: '5대 이상', rate: '15% 할인' },
            ].map((t, i, arr) => {
              const on = quote.unitCount >= t.min && (i === arr.length - 1 || quote.unitCount < arr[i + 1].min)
              return (
                <div key={t.label} className={`rounded-xl px-2 py-3 ring-1 transition ${on ? 'bg-blue-900 text-white ring-blue-900' : 'text-slate-500 ring-slate-200'}`}>
                  <p className="font-bold">{t.label}</p>
                  <p className={on ? 'text-sky-200' : ''}>{t.rate}</p>
                </div>
              )
            })}
          </div>
          {quote.nextTier && (
            <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">
              <BadgePercent className="size-4 shrink-0" />
              {quote.nextTier.unitsNeeded}대만 더 추가하면 전체 {Math.round(quote.nextTier.rate * 100)}% 할인!
            </p>
          )}
        </Card>

        {/* STEP 3 */}
        <Card step="3" title="간편 예약 정보 입력" hint="회원가입 없음" id="booking">
          <div className="grid gap-4 sm:grid-cols-2">
            <DateSlotPicker
              dates={dates}
              availability={availability}
              loading={avLoading}
              visitDate={visitDate}
              timeSlot={timeSlot}
              onDate={pickDate}
              onSlot={setTimeSlot}
            />
            <Field icon={MapPin} label="방문 지역 (시/구)">
              <input value={region} onChange={(e) => setRegion(e.target.value)} placeholder="예) 수원시 영통구" className="w-full min-w-0 bg-transparent outline-none" maxLength={60} />
            </Field>
            <Field icon={Smartphone} label="연락처">
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(formatPhone(e.target.value))}
                placeholder="010-0000-0000"
                className="w-full min-w-0 bg-transparent outline-none"
              />
            </Field>
            <Field label="성함 / 상호 (선택)">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="예) 홍길동 / OO카페" className="w-full min-w-0 bg-transparent outline-none" maxLength={30} />
            </Field>
            <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" aria-hidden />
          </div>

          <p className="mt-5 mb-2 text-sm font-semibold text-slate-700">결제 방식</p>
          <div className="grid gap-2 sm:grid-cols-3">
            <PayOption icon={CreditCard} on={payMethod === 'deposit'} onClick={() => setPayMethod('deposit')} title={`예약금 ${formatWon(DEPOSIT_AMOUNT)}`} desc="일정 즉시 확정 · 추천" badge />
            <PayOption icon={Wallet} on={payMethod === 'full'} onClick={() => setPayMethod('full')} title="전액 선결제" desc={quote.total ? formatWon(quote.total) : '견적 금액'} />
            <PayOption icon={Banknote} on={payMethod === 'onsite'} onClick={() => setPayMethod('onsite')} title="방문 후 결제" desc="상담 후 일정 확정" />
          </div>

          <label className="mt-5 flex items-start gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-4 accent-blue-900" />
            <span>
              [필수] 예약 안내를 위한 개인정보(연락처·지역) 수집·이용에 동의합니다. <span className="text-slate-400">(보유기간: 서비스 완료 후 1년)</span>
            </span>
          </label>

          {error && <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-900 py-4 text-lg font-extrabold text-white shadow-lg shadow-blue-900/20 transition hover:bg-blue-800 disabled:opacity-60"
          >
            {submitting && <Loader2 className="size-5 animate-spin" />}
            {payMethod === 'onsite' || !quote.total ? '무료 방문 견적 및 예약 신청하기' : `예약 신청 후 ${formatWon(payNow)} 결제하기`}
          </button>
          <p className="mt-2 text-center text-xs text-slate-400">신청 즉시 접수 · 예약금은 방문 2일 전까지 전액 환불</p>
        </Card>
      </form>

      <SummaryCard quote={quote} payNow={payNow} payMethod={payMethod} />
      {result && <BookingModal result={result} onClose={() => setResult(null)} />}
    </div>
  )
}

function SummaryCard({ quote, payNow, payMethod }: { quote: Quote; payNow: number; payMethod: PayMethod }) {
  return (
    <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
      <div className="rounded-3xl bg-gradient-to-br from-blue-950 to-blue-900 p-6 text-white shadow-xl">
        <p className="text-sm font-bold text-sky-300">실시간 예상 견적</p>
        {quote.lines.length === 0 ? (
          <p className="mt-6 mb-4 text-sky-100">왼쪽에서 기기 대수를 선택하면 즉시 계산됩니다.</p>
        ) : (
          <ul className="mt-4 space-y-2 text-sm">
            {quote.lines.map((l) => (
              <li key={l.label} className="flex justify-between gap-2">
                <span className="text-sky-100">
                  {l.label} × {l.qty}
                </span>
                <span>{formatWon(l.amount)}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 space-y-1.5 border-t border-white/15 pt-4 text-sm">
          <div className="flex justify-between">
            <span className="text-sky-100">정가 합계</span>
            <span className={quote.discountAmount ? 'line-through opacity-70' : ''}>{formatWon(quote.subtotal)}</span>
          </div>
          <div className="flex justify-between text-amber-300">
            <span>{quote.discountLabel ?? '다대수 할인'}</span>
            <span>-{formatWon(quote.discountAmount)}</span>
          </div>
        </div>
        <div className="mt-4 flex items-end justify-between">
          <span className="text-sm text-sky-100">총 예상 금액</span>
          <span className="text-3xl font-extrabold" aria-live="polite">
            {formatWon(quote.total)}
          </span>
        </div>
        {quote.discountAmount > 0 && (
          <p className="mt-2 text-right text-sm font-bold text-amber-300">{formatWon(quote.discountAmount)} 절약 ({Math.round(quote.discountRate * 100)}%)</p>
        )}
        {quote.total > 0 && (
          <p className="mt-4 rounded-xl bg-white/10 px-3 py-2 text-sm">
            {payMethod === 'onsite' ? '오늘 결제 0원 · 방문 후 결제' : `오늘 결제 ${formatWon(payNow)}${payMethod === 'deposit' ? ` · 잔금 ${formatWon(quote.total - payNow)} 현장결제` : ''}`}
          </p>
        )}
      </div>
      <p className="mt-3 px-2 text-xs text-slate-400">* 기본 분해세척 기준 예상 금액입니다. 현장 추가 작업은 사전 동의 후 진행합니다.</p>
    </aside>
  )
}

function Card({ step, title, hint, id, children }: { step: string; title: string; hint?: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 md:p-6">
      <div className="mb-4 flex items-center gap-2">
        <span className="flex size-7 items-center justify-center rounded-full bg-sky-500 text-sm font-extrabold text-white">{step}</span>
        <h3 className="text-base font-extrabold text-slate-900 sm:text-lg">{title}</h3>
        {hint && <span className="ml-auto shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">{hint}</span>}
      </div>
      {children}
    </section>
  )
}

function Stepper({ value, onMinus, onPlus, label, max }: { value: number; onMinus: () => void; onPlus: () => void; label: string; max: number }) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <button type="button" onClick={onMinus} disabled={value <= 0} aria-label={`${label} 빼기`} className="flex size-9 items-center justify-center rounded-full ring-1 ring-slate-300 disabled:opacity-30">
        <Minus className="size-4" />
      </button>
      <span className="w-7 text-center text-lg font-extrabold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" onClick={onPlus} disabled={value >= max} aria-label={`${label} 추가`} className="flex size-9 items-center justify-center rounded-full bg-blue-900 text-white disabled:opacity-30">
        <Plus className="size-4" />
      </button>
    </div>
  )
}

function Field({ icon: Icon, label, children }: { icon?: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
      <span className="flex items-center gap-2 rounded-xl px-3 py-3 ring-1 ring-slate-300 focus-within:ring-2 focus-within:ring-sky-500">
        {Icon && <Icon className="size-4 shrink-0 text-slate-400" />}
        {children}
      </span>
    </label>
  )
}

function PayOption({ icon: Icon, on, onClick, title, desc, badge }: { icon: LucideIcon; on: boolean; onClick: () => void; title: string; desc: string; badge?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} className={`relative flex items-center gap-2 rounded-xl p-3 text-left ring-1 transition ${on ? 'bg-sky-50 ring-2 ring-sky-500' : 'ring-slate-300'}`}>
      {badge && <span className="absolute -top-2 right-2 rounded-full bg-amber-400 px-2 text-[10px] font-bold text-blue-950">BEST</span>}
      <Icon className={`size-5 shrink-0 ${on ? 'text-blue-900' : 'text-slate-400'}`} />
      <span>
        <span className="block text-sm font-bold text-slate-900">{title}</span>
        <span className="block text-xs text-slate-500">{desc}</span>
      </span>
    </button>
  )
}
