import styles from './AiSummaryStatusBadge.module.css'

// AI 요약 상태 배지(DESIGN.md badge-minutes-status의 AI 요약 상태). 연한 바탕 + 글자, 아이콘 없음.
// 회의록 상태(AI 초안·수정됨·배포됨)는 MinutesStatusBadge를 쓴다. 두 상태를 한 컴포넌트에 섞지 않는다.
// 대기 글자는 「AI 요약 대기」다(DESIGN.md badge-minutes-status의 「AI 요약 대기·요약 중·완료·실패」, 오너 결정 2026-12-16).
const LABELS = {
  waiting: 'AI 요약 대기',
  summarizing: 'AI 요약 중',
  done: 'AI 요약 완료',
  failed: 'AI 요약 실패',
}

// size: 'auto'(글자 폭) · 'table'(표 안, 너비 100)
export default function AiSummaryStatusBadge({ status, size = 'auto' }) {
  if (!LABELS[status]) {
    if (import.meta.env.DEV) console.warn(`AiSummaryStatusBadge: status "${status}"는 정해지지 않은 값입니다.`)
    return null
  }
  return <span className={[styles.badge, styles[status], styles[size]].join(' ')}>{LABELS[status]}</span>
}
