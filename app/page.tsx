import type { Metadata } from 'next'
import { PRICE_PER_UNIT_FROM, formatWon } from '@/lib/reservation'
import { BEFORE_AFTER, GUARANTEES, HERO, PRICE_NOTE, STEPS } from './_landing/content'
import ReservationProvider, { ReserveButton } from './_landing/ReservationProvider'
import StickyCtaBar from './_landing/StickyCtaBar'

export const metadata: Metadata = {
  title: '에어컨레벨업 | 시스템에어컨 분해 세척 · 대당 6만원부터',
  description: '사전 점검부터 분해·고압세척·시운전까지 책임지는 시스템에어컨 전문 케어. 가정·상가·사무실·학교 무료 견적.',
}

function env(name: string): string | null {
  const value = process.env[name]
  return value && value.trim() ? value.trim() : null
}

export default function LandingPage() {
  const phone = env('CONTACT_PHONE')
  const kakaoUrl = env('KAKAO_CHANNEL_URL')
  const videoUrl = env('PROMO_VIDEO_URL')
  const posterUrl = env('PROMO_VIDEO_POSTER')

  return (
    <ReservationProvider phone={phone}>
      <div className="min-h-dvh bg-white pb-24 text-slate-900">
        <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-5">
            <span className="text-lg font-extrabold tracking-tight text-[#0B2545]">
              에어컨<span className="text-blue-600">레벨업</span>
            </span>
            {phone && (
              <a href={`tel:${phone}`} className="flex min-h-11 items-center text-sm font-semibold text-slate-700">
                {phone}
              </a>
            )}
          </div>
        </header>

        {/* 0. 히어로 & 불안 자극 */}
        <section className="bg-gradient-to-b from-[#0B2545] to-[#13315C] px-5 pt-10 pb-12 text-white">
          <div className="mx-auto max-w-3xl">
            <p className="text-sm font-semibold text-blue-300">{HERO.eyebrow}</p>
            <h1 className="mt-3 text-[28px] leading-tight font-extrabold whitespace-pre-line sm:text-4xl">{HERO.headline}</h1>
            <p className="mt-4 text-base leading-relaxed whitespace-pre-line text-slate-200">{HERO.sub}</p>

            <div className="mt-6 inline-flex items-baseline gap-2 rounded-xl bg-white/10 px-4 py-3">
              <span className="text-sm text-slate-200">대당</span>
              <span className="text-2xl font-extrabold">{formatWon(PRICE_PER_UNIT_FROM)}</span>
              <span className="text-sm text-slate-200">부터</span>
            </div>

            <ReserveButton source="hero" className="mt-6 flex h-14 w-full items-center justify-center rounded-xl bg-blue-500 text-lg font-bold text-white shadow-lg shadow-blue-900/40 sm:w-auto sm:px-10">
              {HERO.cta}
            </ReserveButton>
            <p className="mt-2 text-sm text-slate-300">휴대폰 번호만 남기면 10초 만에 접수됩니다</p>

            {videoUrl && (
              <video
                className="mt-8 aspect-[9/16] max-h-[70dvh] w-full rounded-2xl bg-black object-cover sm:aspect-video"
                src={videoUrl}
                poster={posterUrl ?? undefined}
                autoPlay
                muted
                loop
                playsInline
                controls
                preload="metadata"
              />
            )}
          </div>
        </section>

        {/* 1~4. 케어 공정 */}
        <section className="px-5 py-12">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-2xl font-extrabold text-[#0B2545]">세척보다 중요한 건, 순서입니다</h2>
            <p className="mt-2 text-slate-600">4단계 공정을 빠짐없이 지킵니다.</p>
            <ol className="mt-8 space-y-4">
              {STEPS.map((s) => (
                <li key={s.no} className="rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <p className="text-xs font-bold tracking-widest text-blue-600">{s.no}</p>
                  <h3 className="mt-1 text-xl font-bold">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-slate-600">{s.message}</p>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {s.items.map((item) => (
                      <li key={item} className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700">✓ {item}</li>
                    ))}
                  </ul>
                  {s.no === 'STEP 03' && BEFORE_AFTER.length > 0 && (
                    <div className="mt-5 space-y-4">
                      {BEFORE_AFTER.map((pair) => (
                        <figure key={pair.caption}>
                          <div className="grid grid-cols-2 gap-2">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={pair.before} alt={`${pair.caption} 세척 전`} className="aspect-square w-full rounded-lg object-cover" loading="lazy" />
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={pair.after} alt={`${pair.caption} 세척 후`} className="aspect-square w-full rounded-lg object-cover" loading="lazy" />
                          </div>
                          <figcaption className="mt-1 text-center text-sm text-slate-500">BEFORE / AFTER · {pair.caption}</figcaption>
                        </figure>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 가격 */}
        <section className="bg-slate-50 px-5 py-12">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-2xl font-extrabold text-[#0B2545]">가격은 투명하게</h2>
            <div className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
              <p className="text-slate-600">시스템에어컨 분해 세척</p>
              <p className="mt-1 text-3xl font-extrabold text-blue-700">
                대당 {formatWon(PRICE_PER_UNIT_FROM)}~
              </p>
              <p className="mt-3 text-sm text-slate-500">{PRICE_NOTE}</p>
              <ReserveButton source="price" className="mt-5 h-12 w-full rounded-xl bg-blue-600 font-bold text-white">
                우리 매장/집 예상 견적 보기
              </ReserveButton>
            </div>
          </div>
        </section>

        {/* 5. 사후 보장 & 예약 */}
        <section className="px-5 py-12">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-2xl font-extrabold text-[#0B2545]">끝까지 책임집니다</h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-3">
              {GUARANTEES.map((g) => (
                <li key={g.title} className="rounded-2xl border border-blue-100 bg-blue-50/50 p-5">
                  <p className="font-bold text-[#0B2545]">🛡️ {g.title}</p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{g.body}</p>
                </li>
              ))}
            </ul>

            <div className="mt-10 rounded-2xl bg-[#0B2545] p-6 text-white">
              <p className="text-sm text-blue-300">가정 · 상가·사무실 · 학교·공공기관</p>
              <p className="mt-2 text-xl font-bold">지금 무료 견적 받아보세요</p>
              <p className="mt-1 text-sm text-slate-300">학교·기관은 견적서와 제출 서류를 함께 보내드립니다.</p>
              <ReserveButton source="bottom" className="mt-5 h-14 w-full rounded-xl bg-blue-500 text-lg font-bold">
                {HERO.cta}
              </ReserveButton>
            </div>
          </div>
        </section>

        <footer className="px-5 py-8 text-center text-xs text-slate-400">© 에어컨레벨업</footer>
      </div>
      <StickyCtaBar phone={phone} kakaoUrl={kakaoUrl} />
    </ReservationProvider>
  )
}
