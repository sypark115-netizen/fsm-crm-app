/**
 * 랜딩 문구 모음. 문구만 바꿀 때는 이 파일만 수정하면 된다.
 * ⚠️ 표시가 붙은 항목은 실제 운영 기준과 맞는지 반드시 확인 후 수정할 것 (허위·과장 광고 방지).
 */

export const HERO = {
  eyebrow: '시스템에어컨 전문 분해 세척',
  headline: '검증되지 않은 세척,\n누수·고장의 시작일 수 있습니다',
  sub: '사전 점검부터 분해·고압세척·시운전까지.\n끝까지 책임지는 현장 전문 케어.',
  cta: '무료 견적·일정 접수',
}

export interface CareStep {
  no: string
  title: string
  message: string
  items: string[]
}

export const STEPS: CareStep[] = [
  {
    no: 'STEP 01',
    title: '사전 점검',
    message: '세척 전에 작동 상태부터 진단합니다. 문제가 있으면 먼저 알려드립니다.',
    items: ['풍량', '냉난방 온도', '소음·진동', '배수 상태'],
  },
  {
    no: 'STEP 02',
    title: '분해 & 보양',
    message: '기기 구조에 맞춰 안전하게 분해하고, 주변 오염을 막기 위해 보양합니다.',
    items: ['패널', '루버', '필터', '송풍팬', '드레인팬', '주변 보양'],
  },
  {
    no: 'STEP 03',
    title: '고압 세척',
    message: '열교환기 핀과 분해한 부품을 전용 장비로 세척합니다.',
    items: ['열교환기 핀', '송풍팬', '드레인팬', '필터·패널'],
  },
  {
    no: 'STEP 04',
    title: '케어 & 시운전',
    message: '항균·살균 케어 후 재조립하고, 정상 작동을 직접 확인한 뒤 마무리합니다.',
    items: ['항균·살균', '재조립', '시운전 확인', '현장 정리'],
  },
]

/**
 * 세척 전/후 실제 현장 사진. public/ 아래에 넣고 경로를 적으면 STEP 03에 비교 뷰가 나타난다.
 * 예) { before: '/cases/anyang-before.jpg', after: '/cases/anyang-after.jpg', caption: '안양 상가 천장형 4way' }
 * 스톡 이미지는 신뢰를 떨어뜨리므로 실제 사진만 넣을 것.
 */
export const BEFORE_AFTER: { before: string; after: string; caption: string }[] = []

/** ⚠️ 사후 보장: 실제로 약속할 수 있는 내용으로 구체화할 것 (예: 기간·조건) */
export const GUARANTEES = [
  { title: '작업 전 상태 공유', body: '사전 점검 결과를 먼저 알려드리고 작업을 시작합니다.' },
  { title: '시운전 후 마무리', body: '정상 작동을 고객님과 함께 확인한 뒤 작업을 마칩니다.' },
  { title: '작업 후 문의 대응', body: '작업 이후 이상이 느껴지면 연락 주세요. 확인 후 조치해드립니다.' },
]

export const PRICE_NOTE = '기기 종류·오염도·설치 환경에 따라 현장 확인 후 확정됩니다.'

/** ⚠️ 콜백 약속: 실제 응대 가능한 시간으로 맞출 것 */
export const CALLBACK_PROMISE = '접수 내용을 확인한 뒤 담당자가 빠르게 연락드립니다.'

/** ⚠️ 개인정보 수집·이용 고지: 보유기간 등 실제 운영 기준 확인 */
export const PRIVACY_NOTICE = [
  '수집 항목: 휴대폰 번호, (선택) 이름·지역·이메일·기기 정보·희망 일정·요청사항',
  '이용 목적: 견적 안내, 일정 조율, 방문 서비스 제공 및 사후 문의 대응',
  '보유 기간: 상담 종료 후 1년 (관계 법령에 따라 보존이 필요한 경우 해당 기간)',
  '동의를 거부할 수 있으나, 거부 시 온라인 접수가 불가하며 전화로 문의하실 수 있습니다.',
]
