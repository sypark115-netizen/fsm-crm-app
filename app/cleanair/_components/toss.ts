// 토스페이먼츠 결제위젯 v2(standard) 로더 — 외부 SDK를 npm 의존성 없이 스크립트로 불러온다.
const SDK_URL = 'https://js.tosspayments.com/v2/standard'

interface TossPaymentInstance {
  requestPayment(params: Record<string, unknown>): Promise<void>
}
interface TossPaymentsFn {
  (clientKey: string): { payment(opts: { customerKey: string }): TossPaymentInstance }
  ANONYMOUS: string
}
declare global {
  interface Window {
    TossPayments?: TossPaymentsFn
  }
}

export const tossClientKey = () => process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY ?? ''

function loadSdk(): Promise<TossPaymentsFn> {
  if (window.TossPayments) return Promise.resolve(window.TossPayments)
  return new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = SDK_URL
    s.onload = () => (window.TossPayments ? resolve(window.TossPayments) : reject(new Error('결제 모듈 로드 실패')))
    s.onerror = () => reject(new Error('결제 모듈을 불러오지 못했습니다.'))
    document.head.appendChild(s)
  })
}

export async function requestTossPayment(p: { amount: number; orderId: string; orderName: string; customerMobilePhone: string }) {
  const TossPayments = await loadSdk()
  const payment = TossPayments(tossClientKey()).payment({ customerKey: TossPayments.ANONYMOUS })
  const origin = window.location.origin
  await payment.requestPayment({
    method: 'CARD', // 카드·간편결제(토스페이/카카오페이 등)는 결제창에서 선택
    amount: { currency: 'KRW', value: p.amount },
    orderId: p.orderId,
    orderName: p.orderName,
    customerMobilePhone: p.customerMobilePhone,
    successUrl: `${origin}/cleanair/pay/success`,
    failUrl: `${origin}/cleanair/pay/fail`,
  })
}
