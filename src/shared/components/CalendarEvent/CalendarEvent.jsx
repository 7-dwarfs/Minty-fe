import EventDot from './EventDot.jsx'
import styles from './CalendarEvent.module.css'

const STATUSES = ['scheduled', 'live', 'ended']

// 캘린더 칸 안의 일정 한 줄(DESIGN.md calendar의 Event).
// variant: 'month'(점 + 시각 + 제목) · 'compact'(점 + 제목)
// status: 'scheduled'(예정) · 'live'(진행) · 'ended'(종료) · color: 일정 색 점(event 여섯 색, 기본 gray)
// 누르면 회의 상세로 가는 이동은 쓰는 쪽이 onClick으로 한다.
export default function CalendarEvent({
  title,
  time,
  status = 'scheduled',
  color = 'gray',
  variant = 'month',
  onClick,
}) {
  if (import.meta.env.DEV && !STATUSES.includes(status)) {
    console.warn(`CalendarEvent: status "${status}"는 없는 상태입니다. ${STATUSES.join(', ')} 중에서 고르세요.`)
  }

  return (
    <button
      type="button"
      className={[styles.event, styles[variant], styles[status]].join(' ')}
      onClick={onClick}
    >
      <EventDot color={color} />
      {variant === 'month' && time && <span className={styles.time}>{time}</span>}
      <span className={styles.title}>{title}</span>
    </button>
  )
}
