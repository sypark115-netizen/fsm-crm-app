'use client'

import { useEffect, useState } from 'react'
import { Wrench, Droplets, SunMedium, Send, type LucideIcon } from 'lucide-react'

const STEPS: { icon: LucideIcon; title: string; desc: string; tag: string }[] = [
  { icon: Wrench, title: '완전 분해', desc: '전면 판넬, 드레인판, 송풍팬 등 핵심 부품을 완벽히 분리합니다.', tag: 'STEP 1' },
  { icon: Droplets, title: '고압 세척', desc: '열교환기(냉각핀) 사이 찌든 먼지·곰팡이를 고압수로 관통 세척합니다.', tag: 'STEP 2' },
  { icon: SunMedium, title: '고온 스팀 & UV 살균', desc: '냄새의 원인과 유해세균을 99.9% 차단합니다.', tag: 'STEP 3' },
  { icon: Send, title: '세척 전/후 리포트 전송', desc: '작업 완료 후 오염수·내부 클리닝 사진을 100% 전송합니다.', tag: 'STEP 4' },
]
const INTERVAL = 3500

/** 숏폼 영상의 컷 전환처럼 자동으로 넘어가는 4단계 스텝퍼. 탭/클릭 시 해당 단계로 이동 후 계속 재생. */
export default function ProcessShowcase() {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return
    const t = setTimeout(() => setActive((a) => (a + 1) % STEPS.length), INTERVAL)
    return () => clearTimeout(t)
  }, [active, paused])

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_1.1fr]" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <ol className="space-y-3">
        {STEPS.map((s, i) => {
          const Icon = s.icon
          const on = i === active
          return (
            <li key={s.title}>
              <button
                onClick={() => setActive(i)}
                aria-current={on ? 'step' : undefined}
                className={`relative w-full overflow-hidden rounded-2xl p-4 text-left ring-1 transition ${
                  on ? 'bg-white shadow-lg ring-sky-300' : 'bg-white/60 ring-slate-200 hover:bg-white'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className={`rounded-xl p-2.5 ${on ? 'bg-blue-900 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-sky-600">{s.tag}</p>
                    <p className="font-bold text-slate-900">{s.title}</p>
                    <p className={`text-sm text-slate-600 ${on ? '' : 'hidden md:block'}`}>{s.desc}</p>
                  </div>
                </div>
                {on && (
                  <span
                    key={`${active}-${paused}`}
                    className="absolute bottom-0 left-0 h-1 bg-sky-400"
                    style={{ animation: paused ? 'none' : `ca-progress ${INTERVAL}ms linear forwards`, width: paused ? '100%' : undefined }}
                  />
                )}
              </button>
            </li>
          )
        })}
      </ol>
      <div className="relative flex min-h-64 items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-blue-950 to-sky-800 p-6">
        <StepVisual step={active} />
        <p className="absolute top-4 left-4 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white">
          {STEPS[active].tag} · {STEPS[active].title}
        </p>
      </div>
      <style>{`@keyframes ca-progress{from{width:0}to{width:100%}}`}</style>
    </div>
  )
}

function StepVisual({ step }: { step: number }) {
  return (
    <svg key={step} viewBox="0 0 320 220" className="w-full max-w-md animate-[fadein_.4s_ease]" role="img" aria-label={STEPS[step].title}>
      <style>{`@keyframes fadein{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}`}</style>
      {/* 본체 */}
      <rect x="60" y="40" width="200" height="110" rx="12" fill="#e2e8f0" />
      {Array.from({ length: 18 }).map((_, i) => (
        <line key={i} x1={74 + i * 10.3} y1="56" x2={74 + i * 10.3} y2="134" stroke={step === 0 ? '#a16207' : '#94a3b8'} strokeWidth="2" opacity={step === 0 ? 0.6 : 1} />
      ))}
      {step === 0 && (
        <g>
          <rect x="40" y="160" width="90" height="14" rx="4" fill="#f8fafc">
            <animate attributeName="y" values="140;165" dur="0.8s" fill="freeze" />
          </rect>
          <circle cx="220" cy="185" r="18" fill="none" stroke="#f8fafc" strokeWidth="4">
            <animateTransform attributeName="transform" type="rotate" from="0 220 185" to="360 220 185" dur="3s" repeatCount="indefinite" />
          </circle>
          <text x="160" y="210" textAnchor="middle" fill="#bae6fd" fontSize="12">판넬 · 송풍팬 · 드레인판 분리</text>
        </g>
      )}
      {step === 1 &&
        [90, 130, 170, 210, 250].map((x, i) => (
          <line key={x} x1={x} y1="210" x2={x - 10} y2="140" stroke="#38bdf8" strokeWidth="3" strokeDasharray="6 8">
            <animate attributeName="stroke-dashoffset" values="28;0" dur={`${0.5 + i * 0.05}s`} repeatCount="indefinite" />
          </line>
        ))}
      {step === 2 && (
        <g>
          {[100, 160, 220].map((x, i) => (
            <path key={x} d={`M${x} 200 q -10 -15 0 -30 q 10 -15 0 -30`} fill="none" stroke="#f8fafc" strokeWidth="3" opacity="0.8">
              <animate attributeName="opacity" values="0;0.9;0" dur="1.8s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
            </path>
          ))}
          <rect x="60" y="40" width="200" height="110" rx="12" fill="#a78bfa" opacity="0.25">
            <animate attributeName="opacity" values="0.1;0.35;0.1" dur="1.5s" repeatCount="indefinite" />
          </rect>
          <text x="160" y="212" textAnchor="middle" fill="#ddd6fe" fontSize="12">고온 스팀 + UV-C 살균</text>
        </g>
      )}
      {step === 3 && (
        <g>
          <rect x="200" y="95" width="80" height="120" rx="12" fill="#0f172a" stroke="#f8fafc" strokeWidth="3" />
          <rect x="210" y="110" width="28" height="28" rx="4" fill="#78716c" />
          <rect x="242" y="110" width="28" height="28" rx="4" fill="#bae6fd" />
          <rect x="210" y="145" width="60" height="8" rx="4" fill="#38bdf8" />
          <rect x="210" y="160" width="45" height="8" rx="4" fill="#475569" />
          <text x="240" y="200" textAnchor="middle" fill="#f8fafc" fontSize="10">전/후 리포트</text>
          <circle cx="282" cy="98" r="10" fill="#22c55e">
            <animate attributeName="r" values="8;12;8" dur="1.2s" repeatCount="indefinite" />
          </circle>
        </g>
      )}
    </svg>
  )
}
