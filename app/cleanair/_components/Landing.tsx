'use client'

import { useEffect, useMemo, useState } from 'react'
import { Camera, ChevronRight, Leaf, ShieldCheck, Sparkles, Timer, Phone } from 'lucide-react'
import { calculateQuote, clampQty, EMPTY_QUANTITIES, formatWon, type Quantities } from '@/lib/cleanair/pricing'
import type { Utm } from '@/lib/cleanair/booking'
import ProcessShowcase from './ProcessShowcase'
import BeforeAfterSlider from './BeforeAfterSlider'
import QuoteBooking from './QuoteBooking'
import { track } from './analytics'

export function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function Landing() {
  const [quantities, setQuantities] = useState<Quantities>(EMPTY_QUANTITIES)
  const [outdoor, setOutdoor] = useState(0)
  const [utm, setUtm] = useState<Utm>({})
  const quote = useMemo(() => calculateQuote({ quantities, outdoor }), [quantities, outdoor])

  // 영상 광고 딥링크: ?stand=2&c12=0&c4=1&outdoor=1&utm_source=youtube ...
  // 소재별로 링크를 다르게 걸면 랜딩 진입 즉시 해당 기기 견적이 세팅된다.
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    track('ViewContent', { content_name: 'cleanair-landing', utm_content: sp.get('utm_content') ?? undefined })
    const preset: Quantities = {
      stand: clampQty(sp.get('stand')),
      ceiling12: clampQty(sp.get('c12')),
      ceiling4: clampQty(sp.get('c4')),
    }
    const presetOutdoor = clampQty(sp.get('outdoor'))
    const nextUtm: Utm = {
      source: sp.get('utm_source') ?? undefined,
      medium: sp.get('utm_medium') ?? undefined,
      campaign: sp.get('utm_campaign') ?? undefined,
      content: sp.get('utm_content') ?? undefined,
    }
    const hasPreset = preset.stand + preset.ceiling12 + preset.ceiling4 > 0
    // URL(외부 시스템)과 상태 동기화 — 최초 1회
    /* eslint-disable react-hooks/set-state-in-effect */
    if (hasPreset) {
      setQuantities(preset)
      setOutdoor(presetOutdoor)
    }
    setUtm(nextUtm)
    /* eslint-enable react-hooks/set-state-in-effect */
    if (hasPreset || sp.get('go') === 'quote') setTimeout(() => scrollToId('quote'), 400)
  }, [])

  return (
    <div className="min-h-dvh bg-white pb-24 font-sans break-keep text-slate-800 md:pb-0">
      <Header />
      <Hero />
      <TrustBadges />
      <section id="process" className="bg-slate-50 px-5 py-16 md:py-24">
        <div className="mx-auto max-w-6xl">
          <SectionTitle eyebrow="4-STEP CARE" title="영상에서 보신 그대로, 4단계 완전 분해 케어" />
          <ProcessShowcase />
          <div className="mt-14 grid items-center gap-8 md:grid-cols-2">
            <div>
              <p className="text-sm font-bold text-sky-600">BEFORE / AFTER</p>
              <h3 className="mt-2 text-2xl font-extrabold text-slate-900 md:text-3xl">
                직접 밀어서 확인하세요.
                <br />
                열교환기 속은 이만큼 다릅니다.
              </h3>
              <p className="mt-4 leading-relaxed text-slate-600">
                겉 필터만 닦는 청소로는 냉각핀 사이에 쌓인 먼지·곰팡이가 그대로 남습니다. 클린에어 케어는 열교환기까지
                고압수로 관통 세척하고, 작업 전/후 사진을 100% 보내드립니다.
              </p>
              <button
                onClick={() => scrollToId('quote')}
                className="mt-6 inline-flex items-center gap-1 rounded-full bg-blue-900 px-5 py-3 font-semibold text-white hover:bg-blue-800"
              >
                우리 집 견적 바로 보기 <ChevronRight className="size-4" />
              </button>
            </div>
            <BeforeAfterSlider />
          </div>
        </div>
      </section>
      <section id="quote" className="scroll-mt-16 px-5 py-16 md:py-24">
        <div className="mx-auto max-w-6xl">
          <SectionTitle eyebrow="REAL-TIME QUOTE" title="10초 실시간 견적 → 바로 예약·결제" />
          <QuoteBooking
            quantities={quantities}
            setQuantities={setQuantities}
            outdoor={outdoor}
            setOutdoor={setOutdoor}
            quote={quote}
            utm={utm}
          />
        </div>
      </section>
      <Faq />
      <Footer />
      <StickyBar total={quote.total} subtotal={quote.subtotal} units={quote.unitCount} />
    </div>
  )
}

function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
        <a href="#" className="flex items-center gap-2 font-extrabold text-blue-950">
          <Logo /> 클린에어 케어
        </a>
        <button
          onClick={() => scrollToId('quote')}
          className="rounded-full bg-sky-500 px-4 py-1.5 text-sm font-bold text-white hover:bg-sky-600"
        >
          실시간 견적
        </button>
      </div>
    </header>
  )
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
      <rect width="32" height="32" rx="8" fill="#0b2a5b" />
      <path d="M7 12h18M7 16h14M7 20h18" stroke="#7dd3fc" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="24" cy="16" r="2.2" fill="#38bdf8" />
    </svg>
  )
}

function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-blue-950 via-blue-900 to-sky-800 px-5 pt-10 pb-16 text-white md:pt-16 md:pb-24">
      <AirflowBackdrop />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-[1.2fr_1fr]">
        <div>
          <span className="inline-flex animate-pulse items-center gap-1.5 rounded-full bg-amber-400/95 px-3 py-1 text-xs font-bold text-blue-950 md:text-sm">
            🔥 성수기 대기 전 얼리버드 특가 & 다대수 추가 할인 진행 중
          </span>
          <h1 className="mt-5 text-[28px] leading-tight font-extrabold tracking-tight md:text-5xl md:leading-[1.15]">
            겉만 닦는 청소는 끝났습니다.
            <br />
            <span className="text-sky-300">보이지 않는 열교환기 속 곰팡이까지</span>
            <br />
            완벽 분해 세척
          </h1>
          <p className="mt-5 text-base text-sky-100 md:text-lg">
            천장형(1way/2way/4way)부터 가정용 스탠드형까지,
            <br className="hidden md:block" /> 전문 엔지니어의 고압 살균 케어
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={() => scrollToId('quote')}
              className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-400 px-5 py-4 text-[17px] md:text-lg font-extrabold text-blue-950 shadow-lg shadow-sky-500/30 transition hover:bg-sky-300"
            >
              <Timer className="size-5" />
              10초 만에 실시간 견적 확인하기
              <ChevronRight className="size-5 transition group-hover:translate-x-1" />
            </button>
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-sky-100">
            <li>✓ 회원가입 없이 1분 예약</li>
            <li>✓ 2대 10% · 5대 이상 15% 자동 할인</li>
            <li>✓ 예약금 결제 즉시 일정 확정</li>
          </ul>
        </div>
        <HeroIllustration />
      </div>
    </section>
  )
}

function AirflowBackdrop() {
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-20" preserveAspectRatio="none" viewBox="0 0 400 300" aria-hidden>
      {[40, 90, 140, 190, 240].map((y, i) => (
        <path key={y} d={`M-20 ${y} C 80 ${y - 30}, 160 ${y + 30}, 420 ${y - 10}`} fill="none" stroke="#7dd3fc" strokeWidth="1.2">
          <animate attributeName="stroke-dasharray" values="0 600;600 0" dur={`${6 + i}s`} repeatCount="indefinite" />
        </path>
      ))}
    </svg>
  )
}

function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-sm">
      <div className="rounded-3xl bg-white/10 p-5 ring-1 ring-white/20 backdrop-blur">
        <svg viewBox="0 0 300 220" className="w-full" role="img" aria-label="천장형 에어컨 분해 세척 일러스트">
          <rect x="20" y="20" width="260" height="22" rx="4" fill="#cbd5e1" />
          <rect x="50" y="42" width="200" height="110" rx="10" fill="#f8fafc" />
          <rect x="70" y="58" width="160" height="70" rx="6" fill="#e2e8f0" />
          {Array.from({ length: 16 }).map((_, i) => (
            <line key={i} x1={78 + i * 9.5} y1="62" x2={78 + i * 9.5} y2="124" stroke="#94a3b8" strokeWidth="2" />
          ))}
          <rect x="90" y="152" width="120" height="10" rx="5" fill="#cbd5e1" />
          {/* 고압수 분사 */}
          <g>
            <path d="M150 210 L150 175" stroke="#0ea5e9" strokeWidth="6" strokeLinecap="round" />
            {[-26, -13, 0, 13, 26].map((dx) => (
              <line key={dx} x1="150" y1="172" x2={150 + dx * 2} y2="132" stroke="#38bdf8" strokeWidth="2" strokeDasharray="4 6">
                <animate attributeName="stroke-dashoffset" values="20;0" dur="0.6s" repeatCount="indefinite" />
              </line>
            ))}
          </g>
          <g fill="#7dd3fc">
            <circle cx="40" cy="110" r="4"><animate attributeName="cy" values="110;100;110" dur="2s" repeatCount="indefinite" /></circle>
            <circle cx="265" cy="90" r="3"><animate attributeName="cy" values="90;80;90" dur="2.4s" repeatCount="indefinite" /></circle>
          </g>
        </svg>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          {[
            ['완전분해', '판넬·팬·드레인'],
            ['고압세척', '냉각핀 관통'],
            ['UV 살균', '세균 99.9%'],
          ].map(([a, b]) => (
            <div key={a} className="rounded-xl bg-white/10 py-2">
              <p className="font-bold">{a}</p>
              <p className="text-sky-200">{b}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function TrustBadges() {
  const items = [
    { icon: Camera, title: '100% 세척 전/후 사진 전송', desc: '오염수·내부 클리닝 사진을 작업 직후 전송' },
    { icon: ShieldCheck, title: '현대해상 배상책임보험 가입', desc: '작업 중 고장 시 무상 A/S 보장' },
    { icon: Leaf, title: '친환경 인증 세척제 사용', desc: '아이·반려동물 있는 집도 안심' },
  ]
  return (
    <section className="relative z-10 -mt-8 px-5">
      <div className="mx-auto grid max-w-6xl gap-3 md:grid-cols-3">
        {items.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="flex items-start gap-3 rounded-2xl bg-white p-4 shadow-lg shadow-blue-900/10 ring-1 ring-slate-100">
            <span className="rounded-xl bg-sky-50 p-2.5 text-sky-600">
              <Icon className="size-6" />
            </span>
            <div>
              <p className="font-bold text-slate-900">{title}</p>
              <p className="text-sm text-slate-500">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-10 text-center">
      <p className="inline-flex items-center gap-1 text-sm font-bold tracking-widest text-sky-600">
        <Sparkles className="size-4" /> {eyebrow}
      </p>
      <h2 className="mt-2 text-2xl font-extrabold text-slate-900 md:text-4xl">{title}</h2>
    </div>
  )
}

function Faq() {
  const faqs = [
    ['작업 시간은 얼마나 걸리나요?', '스탠드형 약 1.5시간, 천장형 1대당 약 1.5~2시간입니다. 다대수는 2인 1조로 투입해 시간을 단축합니다.'],
    ['예약금은 환불되나요?', '방문 2일 전까지 취소 시 전액 환불됩니다. 예약금은 최종 결제 금액에서 차감됩니다.'],
    ['견적과 현장 금액이 달라질 수 있나요?', '표시된 견적은 기본 분해세척 기준입니다. 현장에서 추가 작업이 필요한 경우 반드시 사전 동의 후 진행합니다.'],
    ['세금계산서 발행이 되나요?', '사업자 고객은 세금계산서·현금영수증 발행이 가능합니다. 예약 후 안내 연락 시 말씀해주세요.'],
  ]
  return (
    <section className="bg-slate-50 px-5 py-16">
      <div className="mx-auto max-w-3xl">
        <SectionTitle eyebrow="FAQ" title="자주 묻는 질문" />
        <div className="space-y-3">
          {faqs.map(([q, a]) => (
            <details key={q} className="group rounded-2xl bg-white p-5 ring-1 ring-slate-200">
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-slate-900">
                {q}
                <ChevronRight className="size-4 text-slate-400 transition group-open:rotate-90" />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="bg-blue-950 px-5 py-10 text-sm text-blue-200">
      <div className="mx-auto max-w-6xl space-y-1">
        <p className="flex items-center gap-2 font-bold text-white">
          <Logo /> 클린에어 케어 (CleanAir Care)
        </p>
        <p>냉난방기 완전 분해 고압 세척 전문 · 상호/대표자/사업자등록번호/통신판매업 신고번호는 운영 정보로 교체하세요.</p>
        <p className="flex items-center gap-1">
          <Phone className="size-3.5" /> 고객센터 운영 정보 입력
        </p>
      </div>
    </footer>
  )
}

function StickyBar({ total, subtotal, units }: { total: number; subtotal: number; units: number }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur md:hidden">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-slate-500">{units > 0 ? `예상 견적 · ${units}대` : '1대부터 실시간 계산'}</p>
          <p className="flex items-baseline gap-1.5">
            {subtotal > total && <span className="text-xs text-slate-400 line-through">{formatWon(subtotal)}</span>}
            <span className="text-xl font-extrabold text-blue-900" aria-live="polite">
              {units > 0 ? formatWon(total) : '0원'}
            </span>
          </p>
        </div>
        <button
          onClick={() => scrollToId(units > 0 ? 'booking' : 'quote')}
          className="shrink-0 rounded-xl bg-blue-900 px-5 py-3 font-bold text-white active:scale-95"
        >
          지금 예약하기
        </button>
      </div>
    </div>
  )
}
