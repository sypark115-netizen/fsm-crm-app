// 토스페이먼츠 결제 승인 (https://docs.tosspayments.com/reference#결제-승인)
export interface TossConfirmResult {
  ok: boolean
  alreadyProcessed?: boolean
  method?: string
  approvedAt?: string
  receiptUrl?: string
  error?: string
}

export function isTossConfigured(): boolean {
  return Boolean(process.env.TOSS_SECRET_KEY)
}

export async function confirmTossPayment(paymentKey: string, orderId: string, amount: number): Promise<TossConfirmResult> {
  const secret = process.env.TOSS_SECRET_KEY
  if (!secret) return { ok: false, error: '결제 설정이 되어있지 않습니다.' }
  const res = await fetch('https://api.tosspayments.com/v1/payments/confirm', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${secret}:`).toString('base64')}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': `${orderId}-confirm`,
    },
    body: JSON.stringify({ paymentKey, orderId, amount }),
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  })
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (res.ok) {
    return {
      ok: true,
      method: String(data.method ?? ''),
      approvedAt: String(data.approvedAt ?? ''),
      receiptUrl: (data.receipt as { url?: string } | undefined)?.url,
    }
  }
  if (data.code === 'ALREADY_PROCESSED_PAYMENT') return { ok: true, alreadyProcessed: true }
  return { ok: false, error: String(data.message ?? '결제 승인에 실패했습니다.') }
}
