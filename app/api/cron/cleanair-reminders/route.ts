import { NextRequest, NextResponse } from 'next/server'
import { appendTimeline, isNotionConfigured, listOrdersByVisitDate } from '@/lib/notion'
import { kstDate } from '@/lib/cleanair/booking'
import { slotOf } from '@/lib/cleanair/availability'
import { sendCustomerMessage, isMessagingConfigured } from '@/lib/cleanair/alimtalk'
import { siteOrigin } from '@/lib/cleanair/server'

const MARK = '방문 전날 리마인드 발송'

/**
 * 내일 방문 예정인 클린에어 케어 오더에 리마인드 알림톡 발송.
 * Vercel Cron(vercel.json) 또는 외부 스케줄러가 `Authorization: Bearer ${CRON_SECRET}` 로 호출.
 * 타임라인에 발송 기록을 남겨 하루에 여러 번 호출돼도 중복 발송하지 않는다.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  if (!isNotionConfigured()) return NextResponse.json({ error: 'notion not configured' }, { status: 503 })

  const tomorrow = kstDate(1)
  const orders = await listOrdersByVisitDate(tomorrow, tomorrow)
  const targets = orders.filter(
    (o) => o.brand === '클린에어케어' && o.phone && !o.timelineLog.includes(MARK) && !['작업완료', '결제완료', '리뷰완료'].includes(o.status)
  )
  let sent = 0
  for (const o of targets) {
    const ok = await sendCustomerMessage('REMIND', o.phone, {
      고객명: o.customerName.startsWith('고객(') ? '고객' : o.customerName,
      방문일: tomorrow,
      시간대: slotOf(o) ?? '협의',
      지역: o.address,
      견적금액: o.quoteAmount ?? 0,
      진행현황링크: `${siteOrigin(request.nextUrl.origin)}/track/${o.trackingToken}`,
    })
    if (ok) {
      await appendTimeline(o.id, MARK)
      sent++
    }
  }
  return NextResponse.json({ date: tomorrow, candidates: targets.length, sent, messaging: isMessagingConfigured() })
}
