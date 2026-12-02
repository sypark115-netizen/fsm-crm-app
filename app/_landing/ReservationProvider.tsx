'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { captureUtm, track } from '@/lib/track'
import ReservationDrawer from './ReservationDrawer'

interface ReservationContextValue {
  open: (source: string) => void
}

const ReservationContext = createContext<ReservationContextValue | null>(null)

export function useReservation(): ReservationContextValue {
  const ctx = useContext(ReservationContext)
  if (!ctx) throw new Error('useReservation은 ReservationProvider 안에서 사용해야 합니다.')
  return ctx
}

export default function ReservationProvider({ phone, children }: { phone: string | null; children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const [utm, setUtm] = useState<Record<string, string>>({})

  // 첫 진입 URL의 utm_* 를 세션에 저장해둔다 (외부 저장소 동기화만 하고 state는 건드리지 않음)
  useEffect(() => {
    captureUtm()
  }, [])

  const open = useCallback((source: string) => {
    track('cta_click', { source })
    setUtm(captureUtm())
    setIsOpen(true)
  }, [])

  return (
    <ReservationContext.Provider value={{ open }}>
      {children}
      {isOpen && <ReservationDrawer utm={utm} phone={phone} onClose={() => setIsOpen(false)} />}
    </ReservationContext.Provider>
  )
}

export function ReserveButton({
  source,
  className,
  children,
}: {
  source: string
  className?: string
  children: ReactNode
}) {
  const { open } = useReservation()
  return (
    <button type="button" onClick={() => open(source)} className={className}>
      {children}
    </button>
  )
}
