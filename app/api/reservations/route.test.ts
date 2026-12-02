import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const { createLandingLead, getOrderByToken, updateLeadDetails, notifyOwner } = vi.hoisted(() => ({
  createLandingLead: vi.fn(),
  getOrderByToken: vi.fn(),
  updateLeadDetails: vi.fn(),
  notifyOwner: vi.fn(),
}))

vi.mock('@/lib/notion', () => ({ createLandingLead, getOrderByToken, updateLeadDetails }))
vi.mock('@/lib/notify', () => ({ notifyOwner }))
vi.mock('next/server', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next/server')>()
  return { ...actual, after: (fn: () => unknown) => fn() }
})

import { POST } from './route'
import { PATCH } from './[token]/route'
import { __resetRateLimit } from '@/lib/rate-limit'

const TOKEN = '3f2a9c1b-1111-2222-3333-444455556666'

function req(body: unknown, method = 'POST', ip = '1.1.1.1') {
  return new NextRequest('http://localhost/api/reservations', {
    method,
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

const validLead = { phone: '010-1234-5678', spaceType: '학교·공공기관', unitCount: 12, consent: true, utm: { source: 'youtube' } }

beforeEach(() => {
  vi.clearAllMocks()
  __resetRateLimit()
})

describe('POST /api/reservations', () => {
  it('리드를 노션에 만들고 토큰·접수번호를 돌려준다', async () => {
    createLandingLead.mockResolvedValue({ trackingToken: TOKEN })
    const res = await POST(req(validLead))
    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({ token: TOKEN, receipt: '3F2A9C1B' })
    const arg = createLandingLead.mock.calls[0][0]
    expect(arg.phone).toBe('010-1234-5678')
    expect(arg.customerType).toBe('B2B/B2G')
    expect(arg.memo).toContain('UTM: source=youtube')
    expect(notifyOwner).toHaveBeenCalledOnce()
  })

  it('검증 실패 시 필드 에러와 400', async () => {
    const res = await POST(req({ ...validLead, consent: false }))
    expect(res.status).toBe(400)
    expect((await res.json()).fields).toHaveProperty('consent')
    expect(createLandingLead).not.toHaveBeenCalled()
  })

  it('허니팟이 채워지면 저장하지 않는다', async () => {
    const res = await POST(req({ ...validLead, website: 'http://spam' }))
    expect(res.status).toBe(201)
    expect(createLandingLead).not.toHaveBeenCalled()
  })

  it('같은 IP에서 10분에 5회를 넘으면 429', async () => {
    createLandingLead.mockResolvedValue({ trackingToken: TOKEN })
    for (let i = 0; i < 5; i++) expect((await POST(req(validLead))).status).toBe(201)
    expect((await POST(req(validLead))).status).toBe(429)
  })

  it('잘못된 JSON은 400', async () => {
    expect((await POST(req('{not json'))).status).toBe(400)
  })

  it('노션 오류는 502', async () => {
    createLandingLead.mockRejectedValue(new Error('down'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect((await POST(req(validLead))).status).toBe(502)
  })
})

describe('PATCH /api/reservations/[token]', () => {
  const ctx = (token: string) => ({ params: Promise.resolve({ token }) })

  it('신규문의 상태면 이름·지역·메모를 보강한다', async () => {
    getOrderByToken.mockResolvedValue({ id: 'page-1', status: '신규문의', memo: '[랜딩 접수]', phone: '010-1234-5678' })
    updateLeadDetails.mockResolvedValue({})
    const res = await PATCH(req({ name: '김행정', region: '수원시', unitType: '천장형 4way', docs: ['견적서'] }, 'PATCH'), ctx(TOKEN))
    expect(res.status).toBe(200)
    const [id, fields] = updateLeadDetails.mock.calls[0]
    expect(id).toBe('page-1')
    expect(fields.customerName).toBe('김행정')
    expect(fields.address).toBe('수원시')
    expect(fields.memo).toMatch(/^\[랜딩 접수\]\n\[상세정보/)
    expect(fields.memo).toContain('요청서류: 견적서')
  })

  it('UUID가 아닌 토큰은 404', async () => {
    expect((await PATCH(req({}, 'PATCH'), ctx('abc'))).status).toBe(404)
    expect(getOrderByToken).not.toHaveBeenCalled()
  })

  it('이미 상담이 진행된 건은 409', async () => {
    getOrderByToken.mockResolvedValue({ id: 'page-1', status: '방문/견적', memo: '' })
    expect((await PATCH(req({ name: 'x' }, 'PATCH'), ctx(TOKEN))).status).toBe(409)
    expect(updateLeadDetails).not.toHaveBeenCalled()
  })

  it('과거 날짜는 400', async () => {
    const res = await PATCH(req({ preferredDate: '2020-01-01' }, 'PATCH'), ctx(TOKEN))
    expect(res.status).toBe(400)
  })
})
