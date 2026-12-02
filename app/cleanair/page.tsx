import type { Metadata, Viewport } from 'next'
import Landing from './_components/Landing'

export const metadata: Metadata = {
  title: '클린에어 케어 | 에어컨 완전 분해 고압 세척 · 10초 실시간 견적',
  description:
    '천장형(1way/2way/4way)부터 가정용 스탠드형까지. 열교환기 속 곰팡이까지 완전 분해 고압 세척. 실시간 견적 확인 후 회원가입 없이 바로 예약·결제.',
  openGraph: {
    title: '겉만 닦는 청소는 끝났습니다 | 클린에어 케어',
    description: '10초 실시간 견적 · 다대수 최대 15% 자동 할인 · 세척 전/후 사진 100% 전송',
    type: 'website',
    locale: 'ko_KR',
  },
}

export const viewport: Viewport = { themeColor: '#0b2a5b' }

export default function CleanAirPage() {
  return <Landing />
}
