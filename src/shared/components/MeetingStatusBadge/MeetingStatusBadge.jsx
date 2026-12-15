import styles from './MeetingStatusBadge.module.css'

// 회의 상태 배지(DESIGN.md badge-meeting-status). 글자만 쓰고 장식 아이콘은 넣지 않는다.
// 끝난 회의는 이 배지 대신 AiSummaryStatusBadge(AI 요약 상태)를 쓴다.
const LABELS = {
  scheduled: '예정됨',
  live: '진행 중',
  recording: '녹음 중',
}

// size: 'auto'(글자 폭) · 'table'(표 안, 너비 100)
export default function MeetingStatusBadge({ status, size = 'auto' }) {
  if (!LABELS[status]) {
    if (import.meta.env.DEV) console.warn(`MeetingStatusBadge: status "${status}"는 정해지지 않은 값입니다.`)
    return null
  }
  return <span className={[styles.badge, styles[status], styles[size]].join(' ')}>{LABELS[status]}</span>
}
