import styles from './CalendarDay.module.css'

const VARIANTS = ['mini', 'month', 'monthCompact']

// 캘린더 날짜 한 칸(DESIGN.md calendar의 Calendar Day).
// variant: 'mini'(작은 달력) · 'month'(월간) · 'monthCompact'(좁은 월간)
// Figma 상태: Default·Hover·Focus·Disabled·Sunday·Outside Month. Hover·Focus는 CSS로 처리한다.
// sunday: 일요일(key-red 글자) · outside: 이번 달이 아닌 날 · today: 오늘(딥 민트 원 + 흰 글자)
// children: month·monthCompact 칸 안에 둘 일정(<CalendarEvent />). 달력 계산·일정 조회는 기능 폴더가 한다.
// dashboard: 홈 대시보드 미니 달력 전용(칸 높이 56, 날짜 16px Medium, 오늘 원 34px, 아래 6px 일정 점 자리).
//            누를 수 없으므로 버튼 대신 글자로 보여 준다. eventDot: 일정이 있는 날이면 6px 점을 채운다.
export default function CalendarDay({
  day,
  variant = 'month',
  today = false,
  sunday = false,
  outside = false,
  disabled = false,
  label,
  onClick,
  children,
  dashboard = false,
  eventDot = false,
}) {
  if (import.meta.env.DEV && !VARIANTS.includes(variant)) {
    console.warn(`CalendarDay: variant "${variant}"는 없는 변형입니다. ${VARIANTS.join(', ')} 중에서 고르세요.`)
  }

  const miniDashboard = dashboard && variant === 'mini'
  const className = [
    styles.day,
    styles[variant],
    miniDashboard && styles.dashboardMini,
    sunday && styles.sunday,
    outside && styles.outside,
    today && styles.today,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={className}>
      {miniDashboard ? (
        <span className={styles.number} aria-current={today ? 'date' : undefined}>
          {day}
        </span>
      ) : (
        <button
          type="button"
          className={styles.number}
          disabled={disabled}
          aria-label={label}
          aria-current={today ? 'date' : undefined}
          onClick={onClick}
        >
          {day}
        </button>
      )}
      {miniDashboard && (
        <span className={[styles.dotSlot, eventDot && styles.dot].filter(Boolean).join(' ')} aria-hidden="true" />
      )}
      {variant !== 'mini' && children && <div className={styles.events}>{children}</div>}
    </div>
  )
}
