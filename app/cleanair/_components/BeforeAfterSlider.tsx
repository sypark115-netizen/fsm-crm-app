'use client'

import { useCallback, useRef, useState } from 'react'
import { MoveHorizontal } from 'lucide-react'

/** 드래그(마우스/터치)·키보드(←/→)로 세척 전/후 열교환기를 비교하는 슬라이더 */
export default function BeforeAfterSlider() {
  const [pos, setPos] = useState(50)
  const ref = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)

  const update = useCallback((clientX: number) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    setPos(Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)))
  }, [])

  return (
    <div
      ref={ref}
      className="relative aspect-[4/3] w-full touch-pan-y overflow-hidden rounded-3xl shadow-xl ring-1 ring-slate-200 select-none"
      onPointerDown={(e) => {
        dragging.current = true
        e.currentTarget.setPointerCapture(e.pointerId)
        update(e.clientX)
      }}
      onPointerMove={(e) => dragging.current && update(e.clientX)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
    >
      {/* AFTER (바닥) */}
      <Coil clean />
      {/* BEFORE (위, 왼쪽에서 pos%까지만 보임) */}
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <Coil clean={false} />
      </div>
      <span className="absolute top-3 left-3 rounded-full bg-black/60 px-3 py-1 text-xs font-bold text-white">BEFORE 세척 전</span>
      <span className="absolute top-3 right-3 rounded-full bg-sky-500 px-3 py-1 text-xs font-bold text-white">AFTER 세척 후</span>
      <div className="absolute inset-y-0" style={{ left: `${pos}%` }}>
        <div className="absolute inset-y-0 -ml-px w-0.5 bg-white shadow" />
        <div
          role="slider"
          tabIndex={0}
          aria-label="세척 전후 비교 위치"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pos)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setPos((p) => Math.max(0, p - 5))
            if (e.key === 'ArrowRight') setPos((p) => Math.min(100, p + 5))
          }}
          className="absolute top-1/2 -ml-6 flex size-12 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full bg-white text-blue-900 shadow-lg ring-4 ring-sky-300/60 outline-none focus-visible:ring-sky-500"
        >
          <MoveHorizontal className="size-6" />
        </div>
      </div>
    </div>
  )
}

/** 열교환기(냉각핀) 일러스트. clean=false 면 먼지·곰팡이 오염 표현 */
function Coil({ clean }: { clean: boolean }) {
  const id = clean ? 'c' : 'd'
  return (
    <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id={`bg-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={clean ? '#e0f2fe' : '#57534e'} />
          <stop offset="1" stopColor={clean ? '#f8fafc' : '#292524'} />
        </linearGradient>
        <linearGradient id={`fin-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={clean ? '#cbd5e1' : '#78716c'} />
          <stop offset="0.5" stopColor={clean ? '#f8fafc' : '#a8a29e'} />
          <stop offset="1" stopColor={clean ? '#94a3b8' : '#57534e'} />
        </linearGradient>
        <filter id="grime">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="7" />
          <feColorMatrix values="0 0 0 0 0.32  0 0 0 0 0.25  0 0 0 0 0.12  0 0 0 1.6 -0.55" />
        </filter>
        <filter id="mold">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="3" />
          <feColorMatrix values="0 0 0 0 0.1  0 0 0 0 0.25  0 0 0 0 0.1  0 0 0 2.2 -1.25" />
        </filter>
      </defs>
      <rect width="400" height="300" fill={`url(#bg-${id})`} />
      {Array.from({ length: 34 }).map((_, i) => (
        <rect key={i} x={10 + i * 11.4} y="20" width="6" height="260" rx="1" fill={`url(#fin-${id})`} />
      ))}
      {[70, 150, 230].map((y) => (
        <rect key={y} x="0" y={y} width="400" height="12" rx="6" fill={clean ? '#d97706' : '#78350f'} opacity={clean ? 0.85 : 0.9} />
      ))}
      {clean ? (
        <g fill="#ffffff" opacity="0.8">
          {[[60, 40], [210, 120], [330, 200], [120, 250]].map(([x, y]) => (
            <path key={`${x}-${y}`} d={`M${x} ${y - 8} L${x + 2} ${y - 2} L${x + 8} ${y} L${x + 2} ${y + 2} L${x} ${y + 8} L${x - 2} ${y + 2} L${x - 8} ${y} L${x - 2} ${y - 2} Z`} />
          ))}
        </g>
      ) : (
        <g>
          <rect width="400" height="300" filter="url(#grime)" />
          <rect width="400" height="300" filter="url(#mold)" />
        </g>
      )}
    </svg>
  )
}
