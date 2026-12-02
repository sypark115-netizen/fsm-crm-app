/** 신규 예약을 운영자 채널(슬랙/디스코드/카카오 중계 등)로 푸시. BOOKING_WEBHOOK_URL 미설정 시 생략. */
export async function notifyOwner(text: string): Promise<void> {
  const url = process.env.BOOKING_WEBHOOK_URL
  if (!url) return
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, content: text }),
      signal: AbortSignal.timeout(3_000),
    })
  } catch (error) {
    console.error('예약 알림 전송 실패', error)
  }
}
