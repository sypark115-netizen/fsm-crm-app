// 날짜·시간대별 예약 마감 계산 (오버부킹 방지)
import type { Order } from '@/types/order'
import { kstDate, TIME_SLOTS, type TimeSlot } from './booking'

export type SlotState = { open: boolean; left: number }
export type DayAvailability = Record<TimeSlot, SlotState>
export type Availability = Record<string, DayAvailability>

export const BOOKING_WINDOW_DAYS = 60

/** 시간대당 수용 팀 수. 하루 최대 = 오전+오후. '협의'는 하루가 다 차지 않으면 열림. */
export function slotCapacity(): number {
  const n = Number(process.env.CLEANAIR_SLOT_CAPACITY)
  return Number.isInteger(n) && n > 0 ? n : 2
}

/** 랜딩이 메모에 남긴 "희망: YYYY-MM-DD 오전" 에서 시간대 추출. 수동 등록 오더는 null */
export function slotOf(order: Pick<Order, 'memo'>): TimeSlot | null {
  const m = /희망: \d{4}-\d{2}-\d{2} (오전|오후|협의)/.exec(order.memo)
  return (m?.[1] as TimeSlot | undefined) ?? null
}

export function computeAvailability(
  orders: Pick<Order, 'visitDate' | 'memo'>[],
  capacity: number,
  dates: string[]
): Availability {
  const counts = new Map<string, { 오전: number; 오후: number; total: number }>()
  for (const o of orders) {
    if (!o.visitDate) continue
    const date = o.visitDate.slice(0, 10)
    const c = counts.get(date) ?? { 오전: 0, 오후: 0, total: 0 }
    const slot = slotOf(o)
    if (slot === '오전' || slot === '오후') c[slot] += 1
    c.total += 1 // 시간대 미정(협의·수동 등록)도 하루 총량은 차지한다
    counts.set(date, c)
  }
  const dayCap = capacity * 2
  const result: Availability = {}
  for (const date of dates) {
    const c = counts.get(date) ?? { 오전: 0, 오후: 0, total: 0 }
    const dayLeft = Math.max(0, dayCap - c.total)
    const slot = (used: number): SlotState => {
      const left = Math.min(Math.max(0, capacity - used), dayLeft)
      return { open: left > 0, left }
    }
    result[date] = { 오전: slot(c.오전), 오후: slot(c.오후), 협의: { open: dayLeft > 0, left: dayLeft } }
  }
  return result
}

export function bookingDates(now = new Date()): string[] {
  return Array.from({ length: BOOKING_WINDOW_DAYS }, (_, i) => kstDate(i + 1, now))
}

export function isSlotOpen(av: Availability, date: string, slot: TimeSlot): boolean {
  return av[date]?.[slot]?.open ?? true
}

export { TIME_SLOTS }
