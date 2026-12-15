import styles from './CalendarDay.module.css'

const VARIANTS = ['mini', 'month', 'monthCompact']

// 캘린더 날짜 한 칸(DESIGN.md calendar의 Calendar Day).
// variant: 'mini'(작은 달력) · 'month'(월간) · 'monthCompact'(좁은 월간)
// Figma 상태: Default·Hover·Focus·Disabled·Sunday·Outside Month. Hover·Focus는 CSS로 처리한다.
// sunday: 일요일(key-red 글자) · outside: 이번 달이 아닌 날 · today: 오늘(딥 민트 원 + 흰 글자)
// children: month·monthCompact 칸 안에 둘 일정(<CalendarEvent />). 달력 계산·일정 조회는 기능 폴더가 한다.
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
}) {
  if (import.meta.env.DEV && !VARIANTS.includes(variant)) {
    console.warn(`CalendarDay: variant "${variant}"는 없는 변형입니다. ${VARIANTS.join(', ')} 중에서 고르세요.`)
  }

  const className = [
    styles.day,
    styles[variant],
    sunday && styles.sunday,
    outside && styles.outside,
    today && styles.today,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={className}>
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
      {variant !== 'mini' && children && <div className={styles.events}>{children}</div>}
    </div>
  )
}
