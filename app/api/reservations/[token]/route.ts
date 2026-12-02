import { after, type NextRequest } from 'next/server'
import { getOrderByToken, updateLeadDetails } from '@/lib/notion'
import { notifyOwner } from '@/lib/notify'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { appendMemo, detailMemo, validateDetail } from '@/lib/reservation'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** 공개 엔드포인트: 랜딩 2단계 정보 보강. 추적토큰(UUID)을 가진 사람만, '신규문의' 상태일 때만 수정 가능. */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!UUID_RE.test(token)) {
    return Response.json({ error: '접수 정보를 찾을 수 없습니다.' }, { status: 404 })
  }

  if (!rateLimit(`detail:${clientIp(request.headers)}`, 10, 10 * 60 * 1000)) {
    return Response.json({ error: '요청이 많습니다. 잠시 후 다시 시도해주세요.' }, { status: 429 })
  }

  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return Response.json({ error: '요청 형식이 올바르지 않습니다.' }, { status: 400 })
  }

  const result = validateDetail(body)
  if (!result.ok) {
    return Response.json({ error: '입력값을 확인해주세요.', fields: result.errors }, { status: 400 })
  }
  const detail = result.value

  try {
    const order = await getOrderByToken(token)
    if (!order) return Response.json({ error: '접수 정보를 찾을 수 없습니다.' }, { status: 404 })
    if (order.status !== '신규문의') {
      return Response.json({ error: '이미 상담이 진행 중입니다. 변경 사항은 전화로 알려주세요.' }, { status: 409 })
    }

    const addition = detailMemo(detail)
    await updateLeadDetails(order.id, {
      customerName: detail.name || undefined,
      address: detail.region || undefined,
      memo: appendMemo(order.memo, addition),
    })
    after(() => notifyOwner(`📝 [에어컨레벨업] 상세정보 추가 (${order.phone})\n${addition}`))
    return Response.json({ ok: true })
  } catch (error) {
    console.error(error)
    return Response.json({ error: '저장 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.' }, { status: 502 })
  }
}
