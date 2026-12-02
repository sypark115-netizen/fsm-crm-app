import { describe, it, expect } from 'vitest'
import { computeAvailability, slotOf } from './availability'

const o = (visitDate: string, slot?: string) => ({ visitDate, memo: slot ? `[x]\n희망: ${visitDate} ${slot} / 지역: 수원` : '' })

describe('availability', () => {
  it('메모에서 시간대 추출', () => {
    expect(slotOf(o('2026-12-05', '오후'))).toBe('오후')
    expect(slotOf(o('2026-12-05'))).toBeNull()
  })
  it('시간대 정원 차면 마감, 하루 총량 공유', () => {
    const av = computeAvailability([o('2026-12-05', '오전'), o('2026-12-05', '오전'), o('2026-12-05', '오후')], 2, ['2026-12-05', '2026-12-06'])
    expect(av['2026-12-05'].오전).toEqual({ open: false, left: 0 })
    expect(av['2026-12-05'].오후).toEqual({ open: true, left: 1 })
    expect(av['2026-12-05'].협의).toEqual({ open: true, left: 1 })
    expect(av['2026-12-06'].오전.left).toBe(2)
  })
  it('수동 등록(시간대 없음) 오더가 하루를 채우면 전부 마감', () => {
    const av = computeAvailability([o('2026-12-05'), o('2026-12-05'), o('2026-12-05'), o('2026-12-05')], 2, ['2026-12-05'])
    expect(av['2026-12-05'].오전.open).toBe(false)
    expect(av['2026-12-05'].오후.open).toBe(false)
    expect(av['2026-12-05'].협의.open).toBe(false)
  })
  it('방문일 문자열에 시간이 붙어도 날짜로 집계', () => {
    const av = computeAvailability([{ visitDate: '2026-12-05T10:00:00.000+09:00', memo: '' }], 1, ['2026-12-05'])
    expect(av['2026-12-05'].협의.left).toBe(1)
  })
})
