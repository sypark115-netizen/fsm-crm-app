import { NextResponse } from 'next/server'
import { loadAvailability } from '@/lib/cleanair/server'
import { slotCapacity } from '@/lib/cleanair/availability'

export async function GET() {
  try {
    const days = await loadAvailability()
    return NextResponse.json(
      { capacity: slotCapacity(), days },
      { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } }
    )
  } catch (error) {
    console.error(error)
    // 조회 실패 시 예약을 막지 않는다 — 최종 판단은 접수 API에서 다시 한다.
    return NextResponse.json({ capacity: slotCapacity(), days: {} }, { status: 200 })
  }
}
