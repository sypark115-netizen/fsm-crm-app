// 카카오 알림톡 발송 (솔라피 https://developers.solapi.com). 알림톡 실패 시 솔라피가 같은 내용을 문자로 대체 발송.
// 필요한 환경변수: SOLAPI_API_KEY, SOLAPI_API_SECRET, SOLAPI_SENDER(발신번호)
// 알림톡용(선택): SOLAPI_PFID(카카오 채널 ID), SOLAPI_TPL_BOOKED / SOLAPI_TPL_PAID / SOLAPI_TPL_REMIND (검수 승인 템플릿 ID)
// 템플릿 ID가 없으면 같은 내용을 문자(LMS)로 보낸다. 솔라피 키가 없으면 발송을 생략한다.
import { createHmac, randomBytes } from 'crypto'
import { formatWon } from './pricing'

export type MessageKind = 'BOOKED' | 'PAID' | 'REMIND'

export interface MessageVars {
  고객명: string
  방문일: string
  시간대: string
  지역: string
  견적금액: number
  결제금액?: number
  진행현황링크: string
}

/** 카카오 검수 신청 시 이 문구 그대로 템플릿을 등록한다 (#{변수} 치환) */
export const TEMPLATES: Record<MessageKind, string> = {
  BOOKED: [
    '[클린에어 케어] 예약 접수 안내',
    '#{고객명}님, 에어컨 분해세척 예약이 접수되었습니다.',
    '',
    '■ 방문 희망일: #{방문일} #{시간대}',
    '■ 지역: #{지역}',
    '■ 예상 견적: #{견적금액}',
    '',
    '담당 엔지니어 배정 후 연락드립니다.',
    '진행현황: #{진행현황링크}',
  ].join('\n'),
  PAID: [
    '[클린에어 케어] 결제 완료 · 예약 확정',
    '#{고객명}님, #{결제금액} 결제가 완료되어 예약이 확정되었습니다.',
    '',
    '■ 방문일: #{방문일} #{시간대}',
    '■ 총 견적: #{견적금액} (결제금액 차감 후 잔금 현장결제)',
    '',
    '진행현황: #{진행현황링크}',
  ].join('\n'),
  REMIND: [
    '[클린에어 케어] 내일 방문 안내',
    '#{고객명}님, 내일(#{방문일} #{시간대}) 에어컨 분해세척 방문 예정입니다.',
    '',
    '작업 공간 확보(에어컨 주변 1m)와 주차 가능 여부를 확인해주세요.',
    '일정 변경은 이 메시지에 회신 또는 고객센터로 연락주세요.',
    '진행현황: #{진행현황링크}',
  ].join('\n'),
}

const TEMPLATE_ENV: Record<MessageKind, string> = { BOOKED: 'SOLAPI_TPL_BOOKED', PAID: 'SOLAPI_TPL_PAID', REMIND: 'SOLAPI_TPL_REMIND' }

export function templateVariables(v: MessageVars): Record<string, string> {
  return {
    '#{고객명}': v.고객명,
    '#{방문일}': v.방문일,
    '#{시간대}': v.시간대,
    '#{지역}': v.지역,
    '#{견적금액}': formatWon(v.견적금액),
    '#{결제금액}': formatWon(v.결제금액 ?? 0),
    '#{진행현황링크}': v.진행현황링크,
  }
}

export function renderTemplate(kind: MessageKind, v: MessageVars): string {
  const vars = templateVariables(v)
  return TEMPLATES[kind].replace(/#\{[^}]+\}/g, (k) => vars[k] ?? k)
}

export function isMessagingConfigured(): boolean {
  return Boolean(process.env.SOLAPI_API_KEY && process.env.SOLAPI_API_SECRET && process.env.SOLAPI_SENDER)
}

export function buildSolapiMessage(kind: MessageKind, to: string, v: MessageVars, env: Record<string, string | undefined> = process.env) {
  const text = renderTemplate(kind, v)
  const templateId = env[TEMPLATE_ENV[kind]]
  const message: Record<string, unknown> = {
    to: to.replace(/\D/g, ''),
    from: (env.SOLAPI_SENDER ?? '').replace(/\D/g, ''),
    text,
  }
  if (env.SOLAPI_PFID && templateId) {
    message.kakaoOptions = { pfId: env.SOLAPI_PFID, templateId, variables: templateVariables(v), disableSms: false }
  } else {
    message.subject = '클린에어 케어'
  }
  return { message }
}

function authHeader(key: string, secret: string): string {
  const date = new Date().toISOString()
  const salt = randomBytes(16).toString('hex')
  const signature = createHmac('sha256', secret).update(date + salt).digest('hex')
  return `HMAC-SHA256 apiKey=${key}, date=${date}, salt=${salt}, signature=${signature}`
}

/** 발송 성공 여부 반환. 실패해도 예외를 던지지 않는다(예약·결제 흐름을 막지 않기 위해). */
export async function sendCustomerMessage(kind: MessageKind, to: string, v: MessageVars): Promise<boolean> {
  if (!isMessagingConfigured()) {
    console.info(`[알림톡 생략: 미설정] ${kind} → ${to.slice(-4)}`)
    return false
  }
  try {
    const res = await fetch('https://api.solapi.com/messages/v4/send', {
      method: 'POST',
      headers: {
        Authorization: authHeader(process.env.SOLAPI_API_KEY!, process.env.SOLAPI_API_SECRET!),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(buildSolapiMessage(kind, to, v)),
      signal: AbortSignal.timeout(5_000),
    })
    if (!res.ok) {
      console.error('알림톡 발송 실패', res.status, await res.text().catch(() => ''))
      return false
    }
    return true
  } catch (error) {
    console.error('알림톡 발송 오류', error)
    return false
  }
}
