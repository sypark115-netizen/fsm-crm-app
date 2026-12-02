import { after, type NextRequest } from 'next/server'
import { createLandingLead } from '@/lib/notion'
import { notifyOwner } from '@/lib/notify'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { customerTypeFor, estimateFrom, formatWon, leadMemo, receiptCode, validateLead } from '@/lib/reservation'

/** 공개 엔드포인트(로그인 불필요): 랜딩 1단계 접수 */
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return Response.json({ error: '요청 형식이 올바르지 않습니다.' }, { status: 400 })
  }

  // 허니팟: 사람에게는 보이지 않는 필드. 채워져 있으면 봇으로 보고 성공처럼 응답만 한다.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return Response.json({ token: null, receipt: null }, { status: 201 })
  }

  if (!rateLimit(`lead:${clientIp(request.headers)}`, 5, 10 * 60 * 1000)) {
    return Response.json({ error: '요청이 많습니다. 잠시 후 다시 시도하거나 전화로 문의해주세요.' }, { status: 429 })
  }

  const result = validateLead(body)
  if (!result.ok) {
    return Response.json({ error: '입력값을 확인해주세요.', fields: result.errors }, { status: 400 })
  }
  const lead = result.value

  try {
    const order = await createLandingLead({
      phone: lead.phone,
      customerType: customerTypeFor(lead.spaceType),
      memo: leadMemo(lead),
    })
    after(() =>
      notifyOwner(
        [
          '🔔 [에어컨레벨업] 신규 예약 접수',
          `연락처: ${lead.phone}`,
          `공간: ${lead.spaceType} / ${lead.unitCount}대 (예상 ${formatWon(estimateFrom(lead.unitCount))}~)`,
          '→ 빠르게 콜백해주세요.',
        ].join('\n')
      )
    )
    return Response.json({ token: order.trackingToken, receipt: receiptCode(order.trackingToken) }, { status: 201 })
  } catch (error) {
    console.error(error)
    return Response.json({ error: '접수 중 오류가 발생했습니다. 전화로 문의해주시면 바로 도와드리겠습니다.' }, { status: 502 })
  }
}
