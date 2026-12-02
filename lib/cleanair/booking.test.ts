import { describe, it, expect } from 'vitest'
import { validateBooking, inflowFromUtm, allowedPaymentAmounts, tokenFromOrderId, buildOrderInput, kstDate } from './booking'

const now = new Date('2026-12-02T03:00:00Z') // KST 12:00
const base = {
  quantities: { stand: 1, ceiling12: 0, ceiling4: 1 },
  outdoor: 0,
  visitDate: '2026-12-05',
  timeSlot: '오후',
  region: '수원시 영통구',
  phone: '01012345678',
  payMethod: 'deposit',
}

describe('validateBooking', () => {
  it('서버가 견적을 재계산 (클라이언트 금액 무시)', () => {
    const r = validateBooking({ ...base, total: 1 }, now)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.value.quote.total).toBe(234_000)
    expect(r.value.payNow).toBe(30_000)
    expect(r.value.req.phone).toBe('010-1234-5678')
    expect(r.value.customerType).toBe('B2B/B2G')
  })
  it('기기 0대 / 과거·당일 날짜 / 잘못된 번호 거부', () => {
    expect(validateBooking({ ...base, quantities: {} }, now).ok).toBe(false)
    expect(validateBooking({ ...base, visitDate: kstDate(0, now) }, now).ok).toBe(false)
    expect(validateBooking({ ...base, visitDate: kstDate(1, now) }, now).ok).toBe(true)
    expect(validateBooking({ ...base, phone: '0212345678' }, now).ok).toBe(false)
    expect(validateBooking({ ...base, timeSlot: '새벽' }, now).ok).toBe(false)
    expect(validateBooking(null, now).ok).toBe(false)
  })
  it('CRM 입력값 생성', () => {
    const r = validateBooking({ ...base, utm: { source: 'youtube', campaign: 'shorts_ceiling' } }, now)
    if (!r.ok) throw new Error()
    const input = buildOrderInput(r.value)
    expect(input.brand).toBe('클린에어케어')
    expect(input.inflowChannel).toBe('영상광고')
    expect(input.quoteAmount).toBe(234_000)
    expect(input.customerName).toBe('고객(5678)')
    expect(input.memo).toContain('youtube')
  })
})

describe('helpers', () => {
  it('UTM → 유입경로', () => {
    expect(inflowFromUtm({ source: 'instagram' })).toBe('영상광고')
    expect(inflowFromUtm({ source: 'naver', medium: 'blog' })).toBe('네이버블로그')
    expect(inflowFromUtm({})).toBe('홈페이지')
  })
  it('결제 허용 금액은 예약금 또는 전액뿐', () => {
    expect(allowedPaymentAmounts(234_000)).toEqual([30_000, 234_000])
    expect(allowedPaymentAmounts(null)).toEqual([])
  })
  it('orderId → 토큰', () => {
    const t = '123e4567-e89b-42d3-a456-426614174000'
    expect(tokenFromOrderId(`${t}-mabc12`)).toBe(t)
    expect(tokenFromOrderId('demo-xyz')).toBeNull()
  })
})
