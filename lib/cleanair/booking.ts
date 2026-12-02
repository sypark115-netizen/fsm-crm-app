import {
  calculateQuote,
  clampQty,
  formatPhone,
  formatWon,
  isValidMobile,
  payNowAmount,
  DEVICES,
  type PayMethod,
  type Quote,
  type Quantities,
} from './pricing'
import type { CustomerType, InflowChannel, NewOrderInput } from '@/types/order'

export const TIME_SLOTS = ['오전', '오후', '협의'] as const
export type TimeSlot = (typeof TIME_SLOTS)[number]
export const PAY_METHODS: PayMethod[] = ['deposit', 'full', 'onsite']

export interface Utm {
  source?: string
  medium?: string
  campaign?: string
  content?: string
}

export interface BookingRequest {
  quantities: Quantities
  outdoor: number
  visitDate: string
  timeSlot: TimeSlot
  region: string
  phone: string
  name?: string
  payMethod: PayMethod
  utm?: Utm
  /** 허니팟: 사람은 비워둔다 */
  website?: string
}

export interface ValidBooking {
  req: BookingRequest
  quote: Quote
  payNow: number
  customerType: CustomerType
  inflowChannel: InflowChannel
}

/** 한국 시간 기준 YYYY-MM-DD (offsetDays 만큼 이동) */
export function kstDate(offsetDays = 0, now = new Date()): string {
  const kst = new Date(now.getTime() + 9 * 3600_000 + offsetDays * 86400_000)
  return kst.toISOString().slice(0, 10)
}

export function inflowFromUtm(utm?: Utm): InflowChannel {
  const src = `${utm?.source ?? ''} ${utm?.medium ?? ''}`.toLowerCase()
  if (!src.trim()) return '홈페이지'
  if (/youtube|shorts|instagram|reels|tiktok|facebook|meta|video|영상/.test(src)) return '영상광고'
  if (/blog|naver/.test(src)) return '네이버블로그'
  if (/daangn|karrot|당근/.test(src)) return '당근마켓'
  if (/referral|friend|지인/.test(src)) return '지인소개'
  return '기타'
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export function validateBooking(body: unknown, now = new Date()): { ok: true; value: ValidBooking } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') return { ok: false, error: '잘못된 요청입니다.' }
  const b = body as Record<string, unknown>
  const rawQ = (b.quantities ?? {}) as Record<string, unknown>
  const quantities: Quantities = { stand: clampQty(rawQ.stand), ceiling12: clampQty(rawQ.ceiling12), ceiling4: clampQty(rawQ.ceiling4) }
  const quote = calculateQuote({ quantities, outdoor: clampQty(b.outdoor) })
  if (quote.unitCount === 0) return { ok: false, error: '세척할 기기를 1대 이상 선택해주세요.' }

  const visitDate = str(b.visitDate, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) return { ok: false, error: '희망 방문일을 선택해주세요.' }
  if (visitDate < kstDate(1, now) || visitDate > kstDate(90, now)) {
    return { ok: false, error: '방문일은 내일부터 90일 이내로 선택해주세요.' }
  }
  const timeSlot = str(b.timeSlot, 4) as TimeSlot
  if (!TIME_SLOTS.includes(timeSlot)) return { ok: false, error: '희망 시간대를 선택해주세요.' }

  const region = str(b.region, 60)
  if (region.length < 2) return { ok: false, error: '방문 지역(시/구)을 입력해주세요.' }

  const phone = formatPhone(str(b.phone, 20))
  if (!isValidMobile(phone)) return { ok: false, error: '휴대폰 번호를 정확히 입력해주세요.' }

  const payMethod = str(b.payMethod, 10) as PayMethod
  if (!PAY_METHODS.includes(payMethod)) return { ok: false, error: '결제 방식을 선택해주세요.' }

  const rawUtm = (b.utm ?? {}) as Record<string, unknown>
  const utm: Utm = {
    source: str(rawUtm.source, 40) || undefined,
    medium: str(rawUtm.medium, 40) || undefined,
    campaign: str(rawUtm.campaign, 60) || undefined,
    content: str(rawUtm.content, 60) || undefined,
  }

  const req: BookingRequest = {
    quantities,
    outdoor: quote.outdoor,
    visitDate,
    timeSlot,
    region,
    phone,
    name: str(b.name, 30) || undefined,
    payMethod,
    utm,
    website: str(b.website, 100),
  }
  // 천장형이 1대라도 있으면 상업공간(B2B)으로 분류해 영업 우선순위를 높인다.
  const customerType: CustomerType = quantities.ceiling12 + quantities.ceiling4 > 0 ? 'B2B/B2G' : 'B2C'
  return {
    ok: true,
    value: { req, quote, payNow: payNowAmount(payMethod, quote.total), customerType, inflowChannel: inflowFromUtm(utm) },
  }
}

export const PAY_METHOD_LABEL: Record<PayMethod, string> = {
  deposit: '예약금 온라인 결제 (잔금 현장결제)',
  full: '전액 온라인 선결제',
  onsite: '방문 후 현장결제',
}

export function orderNameOf(quote: Quote): string {
  return `클린에어 케어 분해세척 ${quote.unitCount}대${quote.outdoor ? ` + 실외기 ${quote.outdoor}대` : ''}`
}

export function buildOrderInput(v: ValidBooking): NewOrderInput {
  const { req, quote } = v
  const lines = quote.lines.map((l) => `- ${l.label} ${l.qty}대 × ${formatWon(l.unitPrice)} = ${formatWon(l.amount)}`)
  const utm = req.utm && Object.values(req.utm).some(Boolean)
    ? `UTM: ${[req.utm.source, req.utm.medium, req.utm.campaign, req.utm.content].map((x) => x ?? '-').join(' / ')}`
    : 'UTM: 없음(직접유입)'
  const memo = [
    `[클린에어 케어 랜딩 자동접수]`,
    `희망: ${req.visitDate} ${req.timeSlot} / 지역: ${req.region}`,
    ...lines,
    `정가 ${formatWon(quote.subtotal)} - 할인 ${formatWon(quote.discountAmount)}${quote.discountLabel ? `(${quote.discountLabel})` : ''} = 견적 ${formatWon(quote.total)}`,
    `결제방식: ${PAY_METHOD_LABEL[req.payMethod]}${v.payNow ? ` / 온라인 결제예정 ${formatWon(v.payNow)}` : ''}`,
    utm,
  ].join('\n')
  const deviceSummary = DEVICES.filter((d) => req.quantities[d.id] > 0).map((d) => `${d.name} ${req.quantities[d.id]}`).join(', ')
  return {
    customerName: req.name || `고객(${req.phone.slice(-4)})`,
    phone: req.phone,
    address: req.region,
    brand: '클린에어케어',
    customerType: v.customerType,
    inflowChannel: v.inflowChannel,
    visitDate: req.visitDate,
    quoteAmount: quote.total,
    memo,
    timelineLog: `[${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}] 랜딩 자동접수: ${deviceSummary}${quote.outdoor ? `, 실외기 ${quote.outdoor}` : ''} / ${req.timeSlot}`,
  }
}

/** 결제 승인 시 허용 금액 — 서버에 저장된 견적 기준으로만 판단 (클라이언트 금액 불신) */
export function allowedPaymentAmounts(quoteAmount: number | null): number[] {
  if (!quoteAmount || quoteAmount <= 0) return []
  return Array.from(new Set([payNowAmount('deposit', quoteAmount), quoteAmount]))
}

/** 토스 orderId = `${추적토큰(UUID 36자)}-${시도구분}` */
export function tokenFromOrderId(orderId: string): string | null {
  const m = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-[a-z0-9]{1,20}$/i.exec(orderId)
  return m ? m[1] : null
}
