import { describe, it, expect } from 'vitest'
import { calculateQuote, formatPhone, isValidMobile, payNowAmount, clampQty } from './pricing'

const q = (stand: number, ceiling12: number, ceiling4: number, outdoor = 0) =>
  calculateQuote({ quantities: { stand, ceiling12, ceiling4 }, outdoor })

describe('calculateQuote', () => {
  it('0대면 0원', () => {
    const r = q(0, 0, 0, 3)
    expect(r.total).toBe(0)
    expect(r.outdoor).toBe(0) // 실내기 없이 실외기만 불가
  })
  it('1대는 할인 없음, 다음 구간 안내', () => {
    const r = q(1, 0, 0)
    expect(r.subtotal).toBe(110_000)
    expect(r.discountAmount).toBe(0)
    expect(r.total).toBe(110_000)
    expect(r.nextTier).toEqual({ unitsNeeded: 1, rate: 0.1 })
  })
  it('2대부터 10% 할인', () => {
    const r = q(1, 1, 0)
    expect(r.subtotal).toBe(240_000)
    expect(r.discountRate).toBe(0.1)
    expect(r.discountAmount).toBe(24_000)
    expect(r.total).toBe(216_000)
  })
  it('4대는 10%, 5대부터 15%', () => {
    expect(q(0, 0, 4).total).toBe(540_000) // 600,000 - 60,000
    const r = q(1, 2, 2)
    expect(r.unitCount).toBe(5)
    expect(r.subtotal).toBe(110_000 + 260_000 + 300_000)
    expect(r.discountRate).toBe(0.15)
    expect(r.discountAmount).toBe(100_500)
    expect(r.total).toBe(569_500)
    expect(r.nextTier).toBeNull()
  })
  it('실외기 옵션은 할인 대상에 포함되나 대수 산정에서는 제외', () => {
    const r = q(1, 0, 0, 1)
    expect(r.unitCount).toBe(1)
    expect(r.subtotal).toBe(140_000)
    expect(r.discountAmount).toBe(0)
    const r2 = q(2, 0, 0, 2)
    expect(r2.subtotal).toBe(280_000)
    expect(r2.total).toBe(252_000)
  })
  it('실외기는 실내기 대수로 제한', () => {
    expect(q(2, 0, 0, 9).outdoor).toBe(2)
  })
  it('음수·소수·문자열 입력 방어', () => {
    expect(clampQty(-3)).toBe(0)
    expect(clampQty(2.7)).toBe(2)
    expect(clampQty('abc')).toBe(0)
    expect(clampQty(999)).toBe(30)
  })
  it('모든 조합에서 총액 = 정가 - 할인 이고 정수', () => {
    for (let a = 0; a <= 6; a++)
      for (let b = 0; b <= 6; b++)
        for (let c = 0; c <= 6; c++)
          for (let o = 0; o <= 3; o++) {
            const r = q(a, b, c, o)
            expect(Number.isInteger(r.total)).toBe(true)
            expect(r.total).toBe(r.subtotal - r.discountAmount)
            const units = a + b + c
            const rate = units >= 5 ? 0.15 : units >= 2 ? 0.1 : 0
            expect(r.discountAmount).toBe(Math.floor(r.subtotal * rate))
          }
  })
})

describe('payNowAmount', () => {
  it('예약금/전액/현장', () => {
    expect(payNowAmount('deposit', 216_000)).toBe(30_000)
    expect(payNowAmount('full', 216_000)).toBe(216_000)
    expect(payNowAmount('onsite', 216_000)).toBe(0)
  })
})

describe('formatPhone', () => {
  it('자동 하이픈', () => {
    expect(formatPhone('010')).toBe('010')
    expect(formatPhone('0101234')).toBe('010-1234')
    expect(formatPhone('01012345678')).toBe('010-1234-5678')
    expect(formatPhone('010-1234-56789')).toBe('010-1234-5678')
    expect(isValidMobile('010-1234-5678')).toBe(true)
    expect(isValidMobile('010-123-567')).toBe(false)
  })
})
