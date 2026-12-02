// 클린에어 케어 견적 계산 — 클라이언트(실시간 표시)와 서버(결제 금액 검증)가 같은 함수를 쓴다.

export type DeviceId = 'stand' | 'ceiling12' | 'ceiling4'

export interface DeviceOption {
  id: DeviceId
  name: string
  desc: string
  price: number
}

export const DEVICES: DeviceOption[] = [
  { id: 'stand', name: '가정용 스탠드형', desc: '거실·안방 스탠드 에어컨', price: 110_000 },
  { id: 'ceiling12', name: '천장형 1way / 2way', desc: '소형 매장·사무실 시스템 에어컨', price: 130_000 },
  { id: 'ceiling4', name: '천장형 4way', desc: '사무실·매장·학원 대형 시스템', price: 150_000 },
]

export const OUTDOOR_PRICE = 30_000
export const MAX_PER_DEVICE = 30
export const DEPOSIT_AMOUNT = 30_000

export type Quantities = Record<DeviceId, number>

export interface QuoteInput {
  quantities: Quantities
  outdoor: number
}

export interface QuoteLine {
  label: string
  unitPrice: number
  qty: number
  amount: number
}

export interface Quote {
  lines: QuoteLine[]
  unitCount: number
  outdoor: number
  subtotal: number
  discountRate: number
  discountLabel: string | null
  discountAmount: number
  total: number
  nextTier: { unitsNeeded: number; rate: number } | null
}

export const EMPTY_QUANTITIES: Quantities = { stand: 0, ceiling12: 0, ceiling4: 0 }

export function clampQty(value: unknown, max = MAX_PER_DEVICE): number {
  const n = Math.floor(Number(value))
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.min(n, max)
}

/** 실내기 대수 기준 할인 구간. 실외기는 대수 산정에서 제외(옵션). */
export function discountFor(unitCount: number): { rate: number; label: string | null } {
  if (unitCount >= 5) return { rate: 0.15, label: '기업/매장 대량 세척 15% 할인' }
  if (unitCount >= 2) return { rate: 0.1, label: '다대수 패키지 10% 할인' }
  return { rate: 0, label: null }
}

export function calculateQuote(input: QuoteInput): Quote {
  const quantities: Quantities = {
    stand: clampQty(input.quantities.stand),
    ceiling12: clampQty(input.quantities.ceiling12),
    ceiling4: clampQty(input.quantities.ceiling4),
  }
  const unitCount = quantities.stand + quantities.ceiling12 + quantities.ceiling4
  // 실외기 세척은 실내기 대수를 넘을 수 없다.
  const outdoor = Math.min(clampQty(input.outdoor), unitCount)

  const lines: QuoteLine[] = DEVICES.filter((d) => quantities[d.id] > 0).map((d) => ({
    label: d.name,
    unitPrice: d.price,
    qty: quantities[d.id],
    amount: d.price * quantities[d.id],
  }))
  if (outdoor > 0) {
    lines.push({ label: '실외기 고압 세척', unitPrice: OUTDOOR_PRICE, qty: outdoor, amount: OUTDOOR_PRICE * outdoor })
  }

  const subtotal = lines.reduce((sum, l) => sum + l.amount, 0)
  const { rate, label } = discountFor(unitCount)
  // 정수 원 단위, 할인액은 내림(고객에게 불리한 반올림 방지는 총액에서 처리)
  const discountAmount = Math.floor((subtotal * Math.round(rate * 100)) / 100)
  const total = subtotal - discountAmount

  let nextTier: Quote['nextTier'] = null
  if (unitCount >= 1 && unitCount < 2) nextTier = { unitsNeeded: 2 - unitCount, rate: 0.1 }
  else if (unitCount >= 2 && unitCount < 5) nextTier = { unitsNeeded: 5 - unitCount, rate: 0.15 }

  return { lines, unitCount, outdoor, subtotal, discountRate: rate, discountLabel: label, discountAmount, total, nextTier }
}

export type PayMethod = 'deposit' | 'full' | 'onsite'

/** 지금 온라인으로 결제할 금액 (현장결제는 0원) */
export function payNowAmount(method: PayMethod, total: number): number {
  if (method === 'full') return total
  if (method === 'deposit') return Math.min(DEPOSIT_AMOUNT, total)
  return 0
}

export const formatWon = (n: number) => `${n.toLocaleString('ko-KR')}원`

/** 숫자만 남기고 010-0000-0000 형태로 포맷 */
export function formatPhone(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 11)
  if (d.length < 4) return d
  if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`
  if (d.length === 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`
}

export function isValidMobile(phone: string): boolean {
  return /^01[016789]-\d{3,4}-\d{4}$/.test(phone)
}
