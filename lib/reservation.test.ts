import { describe, it, expect } from 'vitest'
import {
  appendMemo,
  customerTypeFor,
  detailMemo,
  estimateFrom,
  formatPhone,
  isValidMobile,
  leadMemo,
  receiptCode,
  todayKst,
  validateDetail,
  validateLead,
} from './reservation'

describe('formatPhone', () => {
  it('입력 중에도 하이픈을 자동으로 넣는다', () => {
    expect(formatPhone('010')).toBe('010')
    expect(formatPhone('01012')).toBe('010-12')
    expect(formatPhone('01012345678')).toBe('010-1234-5678')
    expect(formatPhone('0111234567')).toBe('011-123-4567')
    expect(formatPhone('010-1234-56789999')).toBe('010-1234-5678')
  })
})

describe('isValidMobile', () => {
  it('휴대폰 번호만 통과시킨다', () => {
    expect(isValidMobile('010-1234-5678')).toBe(true)
    expect(isValidMobile('011-123-4567')).toBe(true)
    expect(isValidMobile('02-123-4567')).toBe(false)
    expect(isValidMobile('010-123')).toBe(false)
  })
})

describe('estimateFrom', () => {
  it('대당 6만원부터로 계산한다', () => {
    expect(estimateFrom(1)).toBe(60000)
    expect(estimateFrom(4)).toBe(240000)
    expect(estimateFrom(0)).toBe(60000)
  })
})

describe('customerTypeFor', () => {
  it('상가·학교는 B2B/B2G, 가정·기타는 B2C', () => {
    expect(customerTypeFor('상가·사무실')).toBe('B2B/B2G')
    expect(customerTypeFor('학교·공공기관')).toBe('B2B/B2G')
    expect(customerTypeFor('가정용')).toBe('B2C')
    expect(customerTypeFor('기타')).toBe('B2C')
  })
})

describe('validateLead', () => {
  const valid = { phone: '01012345678', spaceType: '상가·사무실', unitCount: 4, consent: true }

  it('정상 입력을 정규화한다', () => {
    const r = validateLead({ ...valid, utm: { source: 'youtube', medium: 'shorts', junk: 'x' } })
    expect(r).toEqual({
      ok: true,
      value: { phone: '010-1234-5678', spaceType: '상가·사무실', unitCount: 4, consent: true, utm: { source: 'youtube', medium: 'shorts' } },
    })
  })

  it('누락·형식 오류를 필드별로 돌려준다', () => {
    const r = validateLead({ phone: '02-123-4567', spaceType: '공장', unitCount: 0, consent: false })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['consent', 'phone', 'spaceType', 'unitCount'])
  })

  it('동의는 true 값만 인정한다', () => {
    const r = validateLead({ ...valid, consent: 'true' })
    expect(r.ok).toBe(false)
  })
})

describe('validateDetail', () => {
  it('모두 비어 있어도 통과한다', () => {
    const r = validateDetail({}, '2026-12-02')
    expect(r.ok).toBe(true)
  })

  it('과거 날짜와 잘못된 선택지를 막는다', () => {
    const r = validateDetail({ preferredDate: '2026-12-01', maker: '다이킨', email: 'abc' }, '2026-12-02')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['email', 'maker', 'preferredDate'])
  })

  it('오늘 날짜는 허용한다', () => {
    expect(validateDetail({ preferredDate: '2026-12-02' }, '2026-12-02').ok).toBe(true)
  })
})

describe('todayKst', () => {
  it('UTC 15시 이후는 한국 날짜로 다음 날이다', () => {
    expect(todayKst(new Date('2026-12-02T15:30:00Z'))).toBe('2026-12-03')
    expect(todayKst(new Date('2026-12-02T14:59:00Z'))).toBe('2026-12-02')
  })
})

describe('메모', () => {
  const now = new Date('2026-12-02T09:53:00Z')

  it('1단계 메모에 공간·대수·예상금액·UTM을 남긴다', () => {
    const memo = leadMemo({ phone: '010-1234-5678', spaceType: '가정용', unitCount: 2, consent: true, utm: { source: 'youtube' } }, now)
    expect(memo).toContain('공간: 가정용 / 대수: 2대 / 예상: 120,000원~')
    expect(memo).toContain('UTM: source=youtube')
  })

  it('2단계 메모는 입력한 항목만 남긴다', () => {
    const memo = detailMemo(
      { name: '홍길동', region: '안양시', unitType: '천장형 4way', maker: '삼성', preferredDate: '2026-12-10', timeSlot: '오전', docs: ['견적서'], notes: '오전 희망' },
      now
    )
    expect(memo).toContain('기기: 천장형 4way / 삼성')
    expect(memo).toContain('희망일정: 2026-12-10 오전')
    expect(memo).toContain('요청서류: 견적서')
    expect(memo).not.toContain('이메일')
  })

  it('appendMemo는 길이 한도를 넘으면 앞부분을 자른다', () => {
    const merged = appendMemo('a'.repeat(1900), 'NEW', 1900)
    expect(merged.length).toBe(1900)
    expect(merged.endsWith('\nNEW')).toBe(true)
  })
})

describe('receiptCode', () => {
  it('토큰 앞 8자리를 대문자로', () => {
    expect(receiptCode('3f2a9c1b-aaaa-bbbb-cccc-000000000000')).toBe('3F2A9C1B')
  })
})
