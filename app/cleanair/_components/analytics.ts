// 광고 전환 추적 — 메타 픽셀(fbq) / GA4(gtag)가 로드돼 있을 때만 전송. 키 미설정 시 아무 일도 하지 않음.
declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void
    gtag?: (...args: unknown[]) => void
  }
}

type EventName = 'ViewContent' | 'QuoteStart' | 'Lead' | 'InitiateCheckout' | 'Purchase'
const GA_NAME: Record<EventName, string> = {
  ViewContent: 'view_item',
  QuoteStart: 'quote_start',
  Lead: 'generate_lead',
  InitiateCheckout: 'begin_checkout',
  Purchase: 'purchase',
}
const STANDARD_META = new Set<EventName>(['ViewContent', 'Lead', 'InitiateCheckout', 'Purchase'])

export function track(event: EventName, params: { value?: number; eventId?: string; [k: string]: unknown } = {}) {
  if (typeof window === 'undefined') return
  const { eventId, ...rest } = params
  const payload = { currency: 'KRW', ...rest }
  try {
    if (window.fbq) {
      if (STANDARD_META.has(event)) window.fbq('track', event, payload, eventId ? { eventID: eventId } : undefined)
      else window.fbq('trackCustom', event, payload)
    }
    window.gtag?.('event', GA_NAME[event], { ...payload, transaction_id: eventId })
  } catch {
    /* 추적 실패가 예약을 막지 않도록 무시 */
  }
}
