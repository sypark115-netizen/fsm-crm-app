/**
 * 신규 예약 알림. RESERVATION_WEBHOOK_URL 이 설정돼 있으면 {"text": "..."} 형태로 POST 한다.
 * (Slack Incoming Webhook 과 호환. 카카오/문자 발송 업체를 붙일 때도 이 함수만 바꾸면 된다.)
 */
export async function notifyOwner(text: string): Promise<void> {
  const url = process.env.RESERVATION_WEBHOOK_URL
  if (!url) return
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    })
    if (!response.ok) console.error(`예약 알림 전송 실패: HTTP ${response.status}`)
  } catch (error) {
    console.error('예약 알림 전송 실패', error)
  }
}
