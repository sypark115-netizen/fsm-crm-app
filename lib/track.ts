/**
 * 퍼널 이벤트 기록. GA4(gtag) 또는 GTM(dataLayer)이 페이지에 있으면 그쪽으로 보낸다.
 * 없으면 아무 일도 하지 않는다.
 */
export type FunnelEvent =
  | 'cta_click'
  | 'call_click'
  | 'kakao_click'
  | 'form_start'
  | 'lead_submit'
  | 'lead_error'
  | 'detail_submit'
  | 'detail_skip'

type Params = Record<string, string | number | boolean | undefined>

export function track(event: FunnelEvent, params: Params = {}): void {
  if (typeof window === 'undefined') return
  const w = window as unknown as {
    gtag?: (...args: unknown[]) => void
    dataLayer?: unknown[]
  }
  if (typeof w.gtag === 'function') w.gtag('event', event, params)
  else if (Array.isArray(w.dataLayer)) w.dataLayer.push({ event, ...params })
}

const UTM_KEYS = ['source', 'medium', 'campaign', 'content'] as const
const STORAGE_KEY = 'acl_utm'

/** 최초 유입 URL의 utm_* 값을 세션에 저장해두고, 접수 시 함께 보낸다. */
export function captureUtm(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  const params = new URLSearchParams(window.location.search)
  const fromUrl: Record<string, string> = {}
  for (const key of UTM_KEYS) {
    const v = params.get(`utm_${key}`)
    if (v) fromUrl[key] = v
  }
  try {
    if (Object.keys(fromUrl).length > 0) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(fromUrl))
      return fromUrl
    }
    const saved = sessionStorage.getItem(STORAGE_KEY)
    return saved ? (JSON.parse(saved) as Record<string, string>) : {}
  } catch {
    return fromUrl
  }
}
