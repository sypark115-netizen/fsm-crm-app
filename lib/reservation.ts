import type { CustomerType } from '@/types/order'

// ---- 선택지 ----
export const SPACE_TYPES = ['가정용', '상가·사무실', '학교·공공기관', '기타'] as const
export const UNIT_TYPES = ['천장형 4way', '천장형 1way', '원형 시스템', '스탠드·벽걸이', '혼합'] as const
export const MAKERS = ['삼성', 'LG', '캐리어', '기타/미확인'] as const
export const AGE_RANGES = ['3년 이내', '3~7년', '7년 이상', '미확인'] as const
export const TIME_SLOTS = ['오전', '오후', '방학·휴무일 협의'] as const
export const SCHOOL_DOCS = ['견적서', '사업자등록증 사본', '기타 서류(요청사항에 기재)'] as const

export type SpaceType = (typeof SPACE_TYPES)[number]
export type UnitType = (typeof UNIT_TYPES)[number]
export type Maker = (typeof MAKERS)[number]
export type AgeRange = (typeof AGE_RANGES)[number]
export type TimeSlot = (typeof TIME_SLOTS)[number]
export type SchoolDoc = (typeof SCHOOL_DOCS)[number]

export const BRAND = '에어컨레벨업' as const

// ---- 가격 ----
export const PRICE_PER_UNIT_FROM = 60_000
export const MAX_UNITS = 200

export function estimateFrom(count: number): number {
  return PRICE_PER_UNIT_FROM * Math.max(1, Math.floor(count))
}

export function formatWon(amount: number): string {
  return `${amount.toLocaleString('ko-KR')}원`
}

// ---- 전화번호 ----
export function formatPhone(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 11)
  if (digits.length < 4) return digits
  if (digits.length < 8) return `${digits.slice(0, 3)}-${digits.slice(3)}`
  if (digits.length === 10) return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
}

export function isValidMobile(phone: string): boolean {
  return /^01[016789]\d{7,8}$/.test(phone.replace(/\D/g, ''))
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  return digits.length >= 4 ? `***-${digits.slice(-4)}` : '***'
}

// ---- 공간유형 → 고객유형 ----
export function customerTypeFor(space: SpaceType): CustomerType {
  return space === '상가·사무실' || space === '학교·공공기관' ? 'B2B/B2G' : 'B2C'
}

// ---- 날짜 ----
/** 한국 시간 기준 오늘 날짜 (YYYY-MM-DD) */
export function todayKst(now: Date = new Date()): string {
  return new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

// ---- 유효성 검증 ----
export type FieldErrors = Record<string, string>
type Result<T> = { ok: true; value: T } | { ok: false; errors: FieldErrors }

function oneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value)
}

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export interface Utm {
  source?: string
  medium?: string
  campaign?: string
  content?: string
}

export interface LeadInput {
  phone: string
  spaceType: SpaceType
  unitCount: number
  consent: true
  utm: Utm
}

/** 1단계: 리드 확보 (휴대폰·공간유형·대수·동의) */
export function validateLead(raw: Record<string, unknown>): Result<LeadInput> {
  const errors: FieldErrors = {}
  const phone = text(raw.phone, 20)
  if (!phone) errors.phone = '휴대폰 번호를 입력해주세요.'
  else if (!isValidMobile(phone)) errors.phone = '휴대폰 번호 형식을 확인해주세요. (예: 010-1234-5678)'

  if (!oneOf(SPACE_TYPES, raw.spaceType)) errors.spaceType = '공간 유형을 선택해주세요.'

  const unitCount = Number(raw.unitCount)
  if (!Number.isInteger(unitCount) || unitCount < 1) errors.unitCount = '대수는 1대 이상이어야 합니다.'
  else if (unitCount > MAX_UNITS) errors.unitCount = `${MAX_UNITS}대 초과는 요청사항에 적어주세요.`

  if (raw.consent !== true) errors.consent = '개인정보 수집·이용에 동의해주세요.'

  if (Object.keys(errors).length > 0) return { ok: false, errors }

  const rawUtm = (typeof raw.utm === 'object' && raw.utm !== null ? raw.utm : {}) as Record<string, unknown>
  const utm: Utm = {}
  for (const key of ['source', 'medium', 'campaign', 'content'] as const) {
    const v = text(rawUtm[key], 80)
    if (v) utm[key] = v
  }

  return {
    ok: true,
    value: {
      phone: formatPhone(phone),
      spaceType: raw.spaceType as SpaceType,
      unitCount,
      consent: true,
      utm,
    },
  }
}

export interface DetailInput {
  name: string
  region: string
  unitType?: UnitType
  maker?: Maker
  ageRange?: AgeRange
  preferredDate?: string
  timeSlot?: TimeSlot
  email?: string
  docs: SchoolDoc[]
  notes: string
}

/** 2단계: 정보 보강 (전부 선택이지만, 입력한 값은 형식을 검사한다) */
export function validateDetail(raw: Record<string, unknown>, today: string = todayKst()): Result<DetailInput> {
  const errors: FieldErrors = {}

  const optional = <T extends string>(list: readonly T[], key: string, label: string): T | undefined => {
    const v = raw[key]
    if (v === undefined || v === null || v === '') return undefined
    if (!oneOf(list, v)) {
      errors[key] = `${label} 값이 올바르지 않습니다.`
      return undefined
    }
    return v
  }

  const unitType = optional(UNIT_TYPES, 'unitType', '기기 종류')
  const maker = optional(MAKERS, 'maker', '제조사')
  const ageRange = optional(AGE_RANGES, 'ageRange', '연식')
  const timeSlot = optional(TIME_SLOTS, 'timeSlot', '시간대')

  const preferredDate = text(raw.preferredDate, 10) || undefined
  if (preferredDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate) || Number.isNaN(Date.parse(preferredDate))) {
      errors.preferredDate = '날짜 형식이 올바르지 않습니다.'
    } else if (preferredDate < today) {
      errors.preferredDate = '오늘 이후 날짜를 선택해주세요.'
    }
  }

  const email = text(raw.email, 120) || undefined
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = '이메일 형식을 확인해주세요.'

  const docs = Array.isArray(raw.docs) ? raw.docs.filter((d): d is SchoolDoc => oneOf(SCHOOL_DOCS, d)) : []

  if (Object.keys(errors).length > 0) return { ok: false, errors }

  return {
    ok: true,
    value: {
      name: text(raw.name, 40),
      region: text(raw.region, 80),
      unitType,
      maker,
      ageRange,
      preferredDate,
      timeSlot,
      email,
      docs,
      notes: text(raw.notes, 500),
    },
  }
}

// ---- 노션 메모 생성 ----
function stamp(now: Date): string {
  return now.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })
}

export function leadMemo(lead: LeadInput, now: Date = new Date()): string {
  const lines = [
    `[랜딩 접수 ${stamp(now)}]`,
    `공간: ${lead.spaceType} / 대수: ${lead.unitCount}대 / 예상: ${formatWon(estimateFrom(lead.unitCount))}~`,
  ]
  const utm = Object.entries(lead.utm)
    .map(([k, v]) => `${k}=${v}`)
    .join(', ')
  if (utm) lines.push(`UTM: ${utm}`)
  return lines.join('\n')
}

export function detailMemo(detail: DetailInput, now: Date = new Date()): string {
  const lines = [`[상세정보 ${stamp(now)}]`]
  const equipment = [detail.unitType, detail.maker, detail.ageRange].filter(Boolean).join(' / ')
  if (equipment) lines.push(`기기: ${equipment}`)
  const schedule = [detail.preferredDate, detail.timeSlot].filter(Boolean).join(' ')
  if (schedule) lines.push(`희망일정: ${schedule}`)
  if (detail.email) lines.push(`이메일: ${detail.email}`)
  if (detail.docs.length > 0) lines.push(`요청서류: ${detail.docs.join(', ')}`)
  if (detail.notes) lines.push(`요청사항: ${detail.notes}`)
  return lines.join('\n')
}

/** 노션 rich_text 한 블록 한도(2000자) 안에서 새 메모를 이어붙인다. 넘치면 오래된 앞부분을 자른다. */
export function appendMemo(existing: string, addition: string, max = 1900): string {
  const merged = existing ? `${existing}\n${addition}` : addition
  return merged.length <= max ? merged : merged.slice(merged.length - max)
}

/** 고객에게 보여줄 짧은 접수번호 */
export function receiptCode(token: string): string {
  return token.replace(/-/g, '').slice(0, 8).toUpperCase()
}
