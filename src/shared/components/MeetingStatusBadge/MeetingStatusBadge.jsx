import styles from './MeetingStatusBadge.module.css'

// 회의 상태 배지(DESIGN.md badge-meeting-status). 글자만 쓰고 장식 아이콘은 넣지 않는다.
// 끝난 회의는 이 배지 대신 AiSummaryStatusBadge(AI 요약 상태)를 쓴다.
// ended: 홈 대시보드 종료 카드의 '종료됨'(회색). 회의록·AI 요약 상태가 없을 때만 쓴다(#53). DESIGN.md에는 아직 없다 · 확인 필요
const LABELS = {
  scheduled: '예정됨',
  live: '진행 중',
  recording: '녹음 중',
  ended: '종료됨',
}

// size: 'auto'(글자 폭) · 'table'(표 안, 너비 100)
// appearance: 'home'(홈 대시보드 카드 속 배지. 예정됨은 딥 민트 채움, 녹음 중은 '진행 중 · 녹음 중'으로 쓴다)
export default function MeetingStatusBadge({ status, size = 'auto', appearance = 'default' }) {
  if (!LABELS[status]) {
    if (import.meta.env.DEV) console.warn(`MeetingStatusBadge: status "${status}"는 정해지지 않은 값입니다.`)
    return null
  }
  const label = appearance === 'home' && status === 'recording' ? '진행 중 · 녹음 중' : LABELS[status]
  const className = [styles.badge, styles[status], styles[size], appearance === 'home' && styles.home]
    .filter(Boolean)
    .join(' ')
  return <span className={className}>{label}</span>
}
