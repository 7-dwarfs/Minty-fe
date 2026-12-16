import styles from './MinutesStatusBadge.module.css'

// 회의록 상태 배지(DESIGN.md badge-minutes-status의 회의록 상태). 글자만 쓴다.
// AI 요약 상태(대기·요약 중·완료·실패)는 AiSummaryStatusBadge를 쓴다.
// appearance: 'outline'(홈 회의록 카드 속: 흰 바탕 + 테두리) · 'subtle'(회의록 화면 제목 옆: 연한 바탕, 배포됨만)
// showPdf: 홈 대시보드 회의록 카드에서 배포됨을 '배포됨 · PDF'로 쓴다(true, 배포됨만 적용). 기본 false
const LABELS = {
  draft: 'AI 초안',
  edited: '수정됨',
  published: '배포됨',
}

export default function MinutesStatusBadge({ status, appearance = 'outline', showPdf = false }) {
  if (!LABELS[status]) {
    if (import.meta.env.DEV) console.warn(`MinutesStatusBadge: status "${status}"는 정해지지 않은 값입니다.`)
    return null
  }
  if (import.meta.env.DEV && appearance === 'subtle' && status !== 'published') {
    console.warn('MinutesStatusBadge: 연한 바탕(subtle)은 배포됨만 정해져 있습니다.')
  }
  const label = showPdf && status === 'published' ? '배포됨 · PDF' : LABELS[status]
  return (
    <span className={[styles.badge, styles[appearance], styles[status]].join(' ')}>
      {label}
    </span>
  )
}
