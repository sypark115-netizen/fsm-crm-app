'use client'

import { track } from '@/lib/track'
import { useReservation } from './ReservationProvider'

export default function StickyCtaBar({ phone, kakaoUrl }: { phone: string | null; kakaoUrl: string | null }) {
  const { open } = useReservation()
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur">
      <div className="mx-auto flex max-w-3xl gap-2">
        {phone && (
          <a href={`tel:${phone}`} onClick={() => track('call_click', { source: 'sticky' })} className="flex h-12 flex-1 items-center justify-center rounded-xl border border-slate-300 whitespace-nowrap font-semibold text-slate-800">
            📞 전화
          </a>
        )}
        {kakaoUrl && (
          <a href={kakaoUrl} target="_blank" rel="noopener noreferrer" onClick={() => track('kakao_click', { source: 'sticky' })} className="flex h-12 flex-1 items-center justify-center rounded-xl bg-[#FEE500] whitespace-nowrap font-semibold text-[#191919]">
            💬 카톡
          </a>
        )}
        <button type="button" onClick={() => open('sticky')} className="h-12 flex-[2] rounded-xl bg-blue-600 font-bold text-white shadow-lg shadow-blue-600/20">
          무료 견적 받기
        </button>
      </div>
    </div>
  )
}
