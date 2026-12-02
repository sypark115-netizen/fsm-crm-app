/**
 * 아주 단순한 인메모리 고정 윈도우 rate limit.
 * 서버리스(여러 인스턴스)에서는 인스턴스별로 따로 세기 때문에 "느슨한 방어"용이다.
 * 트래픽이 커지면 Upstash/Redis 등 공유 저장소로 교체한다.
 */
const buckets = new Map<string, { count: number; resetAt: number }>()

export function rateLimit(key: string, limit: number, windowMs: number, now: number = Date.now()): boolean {
  const bucket = buckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    if (buckets.size > 5000) {
      for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k)
    }
    return true
  }
  if (bucket.count >= limit) return false
  bucket.count += 1
  return true
}

export function __resetRateLimit() {
  buckets.clear()
}

export function clientIp(headers: Headers): string {
  return headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('x-real-ip') || 'unknown'
}
