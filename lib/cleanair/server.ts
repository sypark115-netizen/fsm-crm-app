// 서버 전용: 노션 데이터로 예약 가능 현황 조회
import { isNotionConfigured, listOrdersByVisitDate } from '@/lib/notion'
import { bookingDates, computeAvailability, slotCapacity, type Availability } from './availability'
import type { Order } from '@/types/order'

export async function loadAvailability(now = new Date()): Promise<Availability> {
  const dates = bookingDates(now)
  let orders: Pick<Order, 'visitDate' | 'memo'>[] = []
  if (isNotionConfigured() && process.env.CLEANAIR_DEMO_MODE !== '1') {
    orders = await listOrdersByVisitDate(dates[0], dates[dates.length - 1])
  }
  return computeAvailability(orders, slotCapacity(), dates)
}

export function siteOrigin(fallback?: string): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || fallback || 'http://localhost:3000').replace(/\/$/, '')
}
