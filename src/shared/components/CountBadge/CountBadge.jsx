import styles from './CountBadge.module.css'

// 숫자 배지(DESIGN.md badge-count).
// tone: 'alert'(빨강, 읽지 않은 수, 13px Bold) · 'neutral'(회색, 구역 제목 옆 개수, 12px Bold)
// size: 'md'(기본) · 'header'(헤더 알림 종 위의 20px 원, 12px Medium)
export default function CountBadge({ count, max = 99, tone = 'alert', size = 'md', label }) {
  const text = count > max ? `${max}+` : String(count)
  return (
    <span className={[styles.badge, styles[tone], styles[size]].join(' ')} aria-label={label}>
      {text}
    </span>
  )
}
