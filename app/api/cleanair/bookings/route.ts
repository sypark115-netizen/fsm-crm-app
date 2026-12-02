import { NextRequest, NextResponse, after } from 'next/server'
import { randomUUID } from 'crypto'
import { createOrder, isNotionConfigured } from '@/lib/notion'
import { buildOrderInput, orderNameOf, validateBooking } from '@/lib/cleanair/booking'
import { notifyOwner } from '@/lib/cleanair/notify'
import { formatWon } from '@/lib/cleanair/pricing'

// 공개 엔드포인트(로그인 불필요). middleware matcher는 /api/orders만 보호한다.
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const result = validateBooking(body)
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
  const v = result.value

  const response = (token: string, demo: boolean) =>
    NextResponse.json(
      {
        token,
        demo,
        quote: v.quote,
        payNow: v.payNow,
        orderName: orderNameOf(v.quote),
        trackUrl: demo ? null : `/track/${token}`,
      },
      { status: 201 }
    )

  // 봇(허니팟 입력)은 성공처럼 응답하되 저장하지 않는다.
  if (v.req.website) return response(`demo-${randomUUID()}`, true)

  const demoForced = process.env.CLEANAIR_DEMO_MODE === '1' && process.env.NODE_ENV !== 'production'
  if (demoForced || !isNotionConfigured()) {
    if (!demoForced && process.env.NODE_ENV === 'production') {
      return NextResponse.json({ error: '예약 시스템 점검 중입니다. 전화로 문의해주세요.' }, { status: 503 })
    }
    // 로컬 개발: CRM 없이 화면 흐름만 확인
    return response(`demo-${randomUUID()}`, true)
  }

  try {
    const order = await createOrder(buildOrderInput(v))
    after(() =>
      notifyOwner(
        `🆕 클린에어 케어 예약 접수\n${v.req.visitDate} ${v.req.timeSlot} · ${v.req.region}\n${orderNameOf(v.quote)} · 견적 ${formatWon(v.quote.total)}\n연락처 ${v.req.phone} · 유입 ${v.inflowChannel}`
      )
    )
    return response(order.trackingToken, false)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: '예약 접수에 실패했습니다. 잠시 후 다시 시도해주세요.' }, { status: 502 })
  }
}
