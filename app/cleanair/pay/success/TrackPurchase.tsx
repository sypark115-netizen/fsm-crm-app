'use client'

import { useEffect } from 'react'
import { track } from '../../_components/analytics'

/** 결제 완료 전환 전송. eventId(=orderId)로 새로고침 중복 집계를 막는다. */
export default function TrackPurchase({ amount, orderId }: { amount: number; orderId: string }) {
  useEffect(() => {
    // 픽셀 스크립트가 늦게 뜰 수 있어 약간 지연
    const t = setTimeout(() => track('Purchase', { value: amount, eventId: orderId }), 800)
    return () => clearTimeout(t)
  }, [amount, orderId])
  return null
}
