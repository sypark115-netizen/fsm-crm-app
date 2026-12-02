import { describe, it, expect } from 'vitest'
import { buildSolapiMessage, renderTemplate } from './alimtalk'

const vars = { 고객명: '홍길동', 방문일: '2026-12-05', 시간대: '오후', 지역: '수원시', 견적금액: 234000, 결제금액: 30000, 진행현황링크: 'https://x/track/t' }

describe('alimtalk', () => {
  it('템플릿 치환', () => {
    const t = renderTemplate('PAID', vars)
    expect(t).toContain('30,000원 결제가 완료')
    expect(t).toContain('234,000원')
    expect(t).not.toMatch(/#\{/)
  })
  it('템플릿 ID 있으면 알림톡, 없으면 문자', () => {
    const env = { SOLAPI_SENDER: '02-123-4567', SOLAPI_PFID: 'KA01', SOLAPI_TPL_BOOKED: 'TPL1' }
    const a = buildSolapiMessage('BOOKED', '010-1234-5678', vars, env).message
    expect(a.to).toBe('01012345678')
    expect(a.from).toBe('021234567')
    expect(a.kakaoOptions).toMatchObject({ pfId: 'KA01', templateId: 'TPL1' })
    const s = buildSolapiMessage('REMIND', '010-1234-5678', vars, env).message
    expect(s.kakaoOptions).toBeUndefined()
    expect(s.subject).toBe('클린에어 케어')
  })
})
