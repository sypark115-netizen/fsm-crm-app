'use client'

import { useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { TIME_SLOTS, type TimeSlot } from '@/lib/cleanair/booking'
import type { Availability } from '@/lib/cleanair/availability'

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토']

function dayInfo(date: string) {
  const d = new Date(`${date}T00:00:00Z`) // 달력 날짜 그대로 해석 (시간대 무관)
  const day = d.getUTCDay()
  return { md: `${d.getUTCMonth() + 1}/${d.getUTCDate()}`, wd: WEEKDAY[day], weekend: day === 0 || day === 6 }
}

interface Props {
  dates: string[]
  availability: Availability
  loading: boolean
  visitDate: string
  timeSlot: TimeSlot | ''
  onDate: (d: string) => void
  onSlot: (s: TimeSlot) => void
}

/** 가로 스크롤 날짜 칩 + 시간대 버튼. 마감된 날짜·시간대는 선택 불가, 잔여 1팀이면 '마감임박' 표시. */
export default function DateSlotPicker({ dates, availability, loading, visitDate, timeSlot, onDate, onSlot }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  const scroll = (dir: number) => scroller.current?.scrollBy({ left: dir * 240, behavior: 'smooth' })
  const dayOpen = (d: string) => {
    const a = availability[d]
    return !a || TIME_SLOTS.some((s) => a[s].open)
  }
  const selected = visitDate ? availability[visitDate] : undefined

  return (
    <div className="min-w-0 sm:col-span-2">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-700">희망 방문일 {loading && <span className="text-xs font-normal text-slate-400">· 예약 현황 확인 중</span>}</span>
        <span className="hidden gap-1 sm:flex">
          <button type="button" onClick={() => scroll(-1)} aria-label="이전 날짜" className="rounded-full p-1 ring-1 ring-slate-300">
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" onClick={() => scroll(1)} aria-label="다음 날짜" className="rounded-full p-1 ring-1 ring-slate-300">
            <ChevronRight className="size-4" />
          </button>
        </span>
      </div>
      <div ref={scroller} className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-2 [scrollbar-width:none]" role="radiogroup" aria-label="희망 방문일">
        {dates.map((d) => {
          const { md, wd, weekend } = dayInfo(d)
          const open = dayOpen(d)
          const on = d === visitDate
          return (
            <button
              type="button"
              key={d}
              role="radio"
              aria-checked={on}
              aria-label={`${md} ${wd}요일${open ? '' : ' 마감'}`}
              disabled={!open}
              onClick={() => onDate(d)}
              className={`flex w-14 shrink-0 snap-start flex-col items-center rounded-xl py-2 text-sm ring-1 transition ${
                on ? 'bg-blue-900 text-white ring-blue-900' : open ? 'ring-slate-300 hover:bg-slate-50' : 'cursor-not-allowed bg-slate-100 text-slate-300 ring-slate-200'
              }`}
            >
              <span className={`text-xs ${on ? 'text-sky-200' : weekend && open ? 'text-rose-500' : ''}`}>{wd}</span>
              <span className="font-bold">{md}</span>
              {!open && <span className="text-[10px]">마감</span>}
            </button>
          )
        })}
      </div>

      <p className="mt-3 mb-1.5 text-sm font-semibold text-slate-700">희망 시간대</p>
      <div className="grid grid-cols-3 gap-2">
        {TIME_SLOTS.map((s) => {
          const st = selected?.[s]
          const open = st ? st.open : true
          const last = st && s !== '협의' && st.open && st.left === 1
          return (
            <button
              type="button"
              key={s}
              onClick={() => onSlot(s)}
              disabled={!open}
              aria-pressed={timeSlot === s}
              className={`relative rounded-xl py-3 text-sm font-bold ring-1 transition ${
                timeSlot === s ? 'bg-blue-900 text-white ring-blue-900' : open ? 'text-slate-600 ring-slate-300 hover:bg-slate-50' : 'cursor-not-allowed bg-slate-100 text-slate-300 ring-slate-200'
              }`}
            >
              {s}
              {s === '오전' && <span className="block text-[10px] font-normal opacity-70">09~12시</span>}
              {s === '오후' && <span className="block text-[10px] font-normal opacity-70">13~18시</span>}
              {s === '협의' && <span className="block text-[10px] font-normal opacity-70">통화 후 결정</span>}
              {!open && <span className="absolute -top-2 right-1 rounded-full bg-slate-400 px-1.5 text-[10px] text-white">마감</span>}
              {last && <span className="absolute -top-2 right-1 rounded-full bg-rose-500 px-1.5 text-[10px] text-white">마감임박</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
