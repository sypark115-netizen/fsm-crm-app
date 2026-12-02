'use client'

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  AGE_RANGES,
  MAKERS,
  MAX_UNITS,
  SCHOOL_DOCS,
  SPACE_TYPES,
  TIME_SLOTS,
  UNIT_TYPES,
  estimateFrom,
  formatPhone,
  formatWon,
  todayKst,
  validateDetail,
  validateLead,
  type FieldErrors,
  type SchoolDoc,
  type SpaceType,
} from '@/lib/reservation'
import { track } from '@/lib/track'
import { CALLBACK_PROMISE, PRICE_NOTE, PRIVACY_NOTICE } from './content'

type Step = 'lead' | 'detail' | 'done'

interface Props {
  utm: Record<string, string>
  phone: string | null
  onClose: () => void
}

export default function ReservationDrawer({ utm, phone: contactPhone, onClose }: Props) {
  const [step, setStep] = useState<Step>('lead')
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const started = useRef(false)

  // 1단계
  const [spaceType, setSpaceType] = useState<SpaceType | ''>('')
  const [unitCount, setUnitCount] = useState(1)
  const [phone, setPhone] = useState('')
  const [consent, setConsent] = useState(false)
  const [showPrivacy, setShowPrivacy] = useState(false)
  const [website, setWebsite] = useState('') // 허니팟

  // 2단계
  const [name, setName] = useState('')
  const [region, setRegion] = useState('')
  const [unitType, setUnitType] = useState('')
  const [maker, setMaker] = useState('')
  const [ageRange, setAgeRange] = useState('')
  const [preferredDate, setPreferredDate] = useState('')
  const [timeSlot, setTimeSlot] = useState('')
  const [email, setEmail] = useState('')
  const [docs, setDocs] = useState<SchoolDoc[]>([])
  const [notes, setNotes] = useState('')
  const [detailSaved, setDetailSaved] = useState(false)

  // 접수 결과
  const [token, setToken] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<string | null>(null)

  const isSchool = spaceType === '학교·공공기관'

  /** 값을 바꾸면 해당 필드의 에러 문구를 지운다 */
  function edit<T>(key: string, setter: (v: T) => void) {
    return (value: T) => {
      setter(value)
      setErrors((prev) => {
        if (!(key in prev)) return prev
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [onClose])

  function markStarted() {
    if (started.current) return
    started.current = true
    track('form_start')
  }

  async function submitLead(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    const payload = { phone, spaceType, unitCount, consent, utm, website }
    const check = validateLead(payload)
    if (!check.ok) {
      setErrors(check.errors)
      track('lead_error', { fields: Object.keys(check.errors).join(',') })
      return
    }
    setErrors({})
    setSubmitting(true)
    try {
      const response = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await response.json()
      if (!response.ok) {
        setErrors(data.fields ?? {})
        setFormError(data.error ?? '접수에 실패했습니다.')
        track('lead_error', { status: response.status })
        return
      }
      setToken(data.token)
      setReceipt(data.receipt)
      track('lead_submit', { space_type: spaceType, unit_count: unitCount })
      setStep('detail')
    } catch {
      setFormError('네트워크 오류가 발생했습니다. 잠시 후 다시 시도하거나 전화로 문의해주세요.')
    } finally {
      setSubmitting(false)
    }
  }

  async function submitDetail(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    const payload = { name, region, unitType, maker, ageRange, preferredDate, timeSlot, email, docs, notes }
    const check = validateDetail(payload)
    if (!check.ok) {
      setErrors(check.errors)
      return
    }
    setErrors({})
    if (!token) {
      // 허니팟에 걸린 경우 등: 저장할 대상이 없으므로 완료 화면으로만 이동
      setStep('done')
      return
    }
    setSubmitting(true)
    try {
      const response = await fetch(`/api/reservations/${token}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await response.json()
      if (!response.ok) {
        setErrors(data.fields ?? {})
        setFormError(data.error ?? '저장에 실패했습니다.')
        return
      }
      setDetailSaved(true)
      track('detail_submit', { has_date: Boolean(preferredDate), has_unit_type: Boolean(unitType) })
      setStep('done')
    } catch {
      setFormError('네트워크 오류가 발생했습니다. 잠시 후 다시 시도해주세요.')
    } finally {
      setSubmitting(false)
    }
  }

  function skipDetail() {
    track('detail_skip')
    setErrors({})
    setFormError(null)
    setStep('done')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reservation-title"
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white text-slate-900 shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-3">
          <div>
            <p className="text-xs font-semibold text-blue-600">
              {step === 'lead' ? '1 / 2 · 약 10초' : step === 'detail' ? '2 / 2 · 선택 입력' : '접수 완료'}
            </p>
            <h2 id="reservation-title" className="text-lg font-bold">
              {step === 'lead' ? '무료 견적·일정 접수' : step === 'detail' ? '정확한 견적을 위한 추가 정보' : '접수되었습니다'}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="닫기" className="flex h-11 w-11 items-center justify-center rounded-full text-2xl text-slate-500 hover:bg-slate-100">
            ×
          </button>
        </div>

        {step === 'lead' && (
          <form onSubmit={submitLead} onFocus={markStarted} className="space-y-5 px-5 py-5" noValidate>
            <Field label="공간 유형" error={errors.spaceType}>
              <Chips options={SPACE_TYPES} value={spaceType} onChange={(v) => { markStarted(); edit('spaceType', setSpaceType)(v as SpaceType) }} />
            </Field>

            <Field label="에어컨 대수" error={errors.unitCount}>
              <div className="flex items-center gap-3">
                <button type="button" aria-label="한 대 줄이기" onClick={() => setUnitCount((n) => Math.max(1, n - 1))} className="h-11 w-11 rounded-lg border border-slate-300 text-xl font-bold">−</button>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_UNITS}
                  value={unitCount}
                  onChange={(e) => setUnitCount(Math.max(1, Math.min(MAX_UNITS, Number(e.target.value) || 1)))}
                  className="h-11 w-20 rounded-lg border border-slate-300 text-center text-lg font-semibold"
                  aria-label="대수"
                />
                <button type="button" aria-label="한 대 늘리기" onClick={() => setUnitCount((n) => Math.min(MAX_UNITS, n + 1))} className="h-11 w-11 rounded-lg border border-slate-300 text-xl font-bold">+</button>
                <span className="text-sm text-slate-500">대</span>
              </div>
              <div className="mt-3 rounded-lg bg-blue-50 px-4 py-3">
                <p className="text-sm text-slate-600">예상 견적</p>
                <p className="text-xl font-bold text-blue-700">{formatWon(estimateFrom(unitCount))}~</p>
                <p className="mt-1 text-xs text-slate-500">대당 6만원부터 · {PRICE_NOTE}</p>
              </div>
            </Field>

            <Field label="휴대폰 번호" error={errors.phone} htmlFor="lead-phone">
              <input
                id="lead-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="010-0000-0000"
                value={phone}
                onChange={(e) => edit('phone', setPhone)(formatPhone(e.target.value))}
                className="h-12 w-full rounded-lg border border-slate-300 px-4 text-lg"
              />
            </Field>

            {/* 허니팟: 화면과 보조기기에서 숨김 */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                웹사이트
                <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} name="website" />
              </label>
            </div>

            <div>
              <label className="flex min-h-11 items-center gap-3">
                <input type="checkbox" checked={consent} onChange={(e) => edit('consent', setConsent)(e.target.checked)} className="h-5 w-5 accent-blue-600" />
                <span className="text-sm">[필수] 개인정보 수집·이용에 동의합니다</span>
                <button type="button" onClick={() => setShowPrivacy((v) => !v)} className="ml-auto min-h-11 px-2 text-sm text-slate-500 underline">
                  {showPrivacy ? '접기' : '보기'}
                </button>
              </label>
              {showPrivacy && (
                <ul className="mt-1 space-y-1 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                  {PRIVACY_NOTICE.map((line) => <li key={line}>· {line}</li>)}
                </ul>
              )}
              {errors.consent && <p className="mt-1 text-sm text-red-600">{errors.consent}</p>}
            </div>

            {formError && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</p>}

            <button type="submit" disabled={submitting} className="h-14 w-full rounded-xl bg-blue-600 text-lg font-bold text-white shadow-lg shadow-blue-600/20 disabled:opacity-60">
              {submitting ? '접수 중…' : '무료 견적 받기'}
            </button>
            {contactPhone && (
              <p className="text-center text-sm text-slate-500">
                전화가 편하신가요? <a href={`tel:${contactPhone}`} onClick={() => track('call_click', { source: 'drawer' })} className="font-semibold text-blue-700 underline">{contactPhone}</a>
              </p>
            )}
          </form>
        )}

        {step === 'detail' && (
          <form onSubmit={submitDetail} className="space-y-5 px-5 py-5" noValidate>
            <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              ✅ 접수가 완료되었습니다{receipt ? ` (접수번호 ${receipt})` : ''}. 아래 정보를 더 알려주시면 견적이 빨라집니다. 모두 선택 사항입니다.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <Field label="이름/담당자명" htmlFor="d-name">
                <input id="d-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="h-11 w-full rounded-lg border border-slate-300 px-3" />
              </Field>
              <Field label="지역" htmlFor="d-region">
                <input id="d-region" value={region} onChange={(e) => setRegion(e.target.value)} placeholder="예: 안양시 동안구" className="h-11 w-full rounded-lg border border-slate-300 px-3" />
              </Field>
            </div>

            <Field label="기기 종류" error={errors.unitType}>
              <Chips options={UNIT_TYPES} value={unitType} onChange={edit('unitType', setUnitType)} allowToggle />
            </Field>
            <Field label="제조사" error={errors.maker}>
              <Chips options={MAKERS} value={maker} onChange={edit('maker', setMaker)} allowToggle />
            </Field>
            <Field label="대략적 연식" error={errors.ageRange}>
              <Chips options={AGE_RANGES} value={ageRange} onChange={edit('ageRange', setAgeRange)} allowToggle />
            </Field>
            <p className="-mt-3 text-xs text-slate-500">잘 모르시면 비워두세요. 상담 때 사진으로 확인해드립니다.</p>

            <Field label="희망 날짜" error={errors.preferredDate} htmlFor="d-date">
              <input id="d-date" type="date" min={todayKst()} value={preferredDate} onChange={(e) => edit('preferredDate', setPreferredDate)(e.target.value)} className="h-11 w-full rounded-lg border border-slate-300 px-3" />
            </Field>
            <Field label="시간대" error={errors.timeSlot}>
              <Chips options={TIME_SLOTS} value={timeSlot} onChange={edit('timeSlot', setTimeSlot)} allowToggle />
            </Field>

            {isSchool && (
              <div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/50 p-4">
                <p className="text-sm font-semibold text-slate-800">학교·기관 담당자님: 필요한 서류를 보내드립니다</p>
                <div className="flex flex-wrap gap-2">
                  {SCHOOL_DOCS.map((doc) => {
                    const checked = docs.includes(doc)
                    return (
                      <label key={doc} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm ${checked ? 'border-blue-600 bg-white text-blue-700' : 'border-slate-300 bg-white'}`}>
                        <input type="checkbox" checked={checked} onChange={() => setDocs((d) => (checked ? d.filter((x) => x !== doc) : [...d, doc]))} className="accent-blue-600" />
                        {doc}
                      </label>
                    )
                  })}
                </div>
                <Field label="받으실 이메일" error={errors.email} htmlFor="d-email">
                  <input id="d-email" type="email" inputMode="email" value={email} onChange={(e) => edit('email', setEmail)(e.target.value)} placeholder="담당자 이메일" className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3" />
                </Field>
              </div>
            )}

            <Field label="요청사항" htmlFor="d-notes">
              <textarea id="d-notes" rows={3} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="예: 영업 마감 후 작업 희망, 주차 가능 여부 등" className="w-full rounded-lg border border-slate-300 px-3 py-2" />
            </Field>

            {formError && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</p>}

            <div className="flex gap-3">
              <button type="button" onClick={skipDetail} className="h-14 flex-1 rounded-xl border border-slate-300 font-semibold text-slate-600">
                건너뛰기
              </button>
              <button type="submit" disabled={submitting} className="h-14 flex-[2] rounded-xl bg-blue-600 text-lg font-bold text-white disabled:opacity-60">
                {submitting ? '저장 중…' : '정보 보내기'}
              </button>
            </div>
          </form>
        )}

        {step === 'done' && (
          <div className="space-y-5 px-5 py-6">
            <div className="rounded-xl bg-slate-50 p-5 text-center">
              <p className="text-sm text-slate-500">접수번호</p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-slate-900">{receipt ?? '-'}</p>
            </div>
            <dl className="grid grid-cols-3 gap-y-2 text-sm">
              <dt className="text-slate-500">공간</dt><dd className="col-span-2 font-medium">{spaceType || '-'}</dd>
              <dt className="text-slate-500">대수</dt><dd className="col-span-2 font-medium">{unitCount}대 · 예상 {formatWon(estimateFrom(unitCount))}~</dd>
              <dt className="text-slate-500">연락처</dt><dd className="col-span-2 font-medium">{phone}</dd>
              {detailSaved && preferredDate && (<><dt className="text-slate-500">희망일정</dt><dd className="col-span-2 font-medium">{preferredDate} {timeSlot}</dd></>)}
            </dl>
            <p className="rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-900">📞 {CALLBACK_PROMISE}</p>

            <div className="grid gap-3">
              {token && (
                <a href={`/track/${token}`} className="flex h-12 items-center justify-center rounded-xl border border-slate-300 font-semibold">
                  진행 상황 조회하기
                </a>
              )}
              {!detailSaved && token && (
                <button type="button" onClick={() => setStep('detail')} className="h-12 rounded-xl border border-blue-200 font-semibold text-blue-700">
                  정보 추가로 견적 빨리 받기
                </button>
              )}
              {contactPhone && (
                <a href={`tel:${contactPhone}`} onClick={() => track('call_click', { source: 'done' })} className="flex h-12 items-center justify-center rounded-xl bg-slate-900 font-semibold text-white">
                  바로 전화 상담
                </a>
              )}
              <button type="button" onClick={onClose} className="h-12 text-sm text-slate-500">닫기</button>
            </div>
            {token && <p className="text-center text-xs text-slate-400">조회 링크를 저장해두시면 진행 상황을 확인하실 수 있습니다.</p>}
          </div>
        )}
      </div>
    </div>
  )
}

function Field({ label, error, htmlFor, children }: { label: string; error?: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-sm font-semibold text-slate-800">{label}</label>
      {children}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}

function Chips({
  options,
  value,
  onChange,
  allowToggle = false,
}: {
  options: readonly string[]
  value: string
  onChange: (v: string) => void
  allowToggle?: boolean
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = value === option
        return (
          <button
            key={option}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(selected && allowToggle ? '' : option)}
            className={`min-h-11 rounded-lg border px-4 text-sm font-medium transition-colors ${
              selected ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-blue-400'
            }`}
          >
            {option}
          </button>
        )
      })}
    </div>
  )
}
