import styles from './EventDot.module.css'

const COLORS = ['gray', 'mint', 'sky', 'purple', 'pink', 'amber']

// 캘린더 칩 앞의 8px 일정 색 점(DESIGN.md event-dot). 기본값은 gray.
export default function EventDot({ color = 'gray' }) {
  if (import.meta.env.DEV && !COLORS.includes(color)) {
    console.warn(`EventDot: color "${color}"는 일정 색이 아닙니다. ${COLORS.join(', ')} 중에서 고르세요.`)
  }
  return <span className={[styles.dot, styles[color]].join(' ')} aria-hidden="true" />
}
