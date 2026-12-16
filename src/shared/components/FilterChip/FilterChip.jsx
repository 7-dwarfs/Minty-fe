import styles from './FilterChip.module.css'

// 필터 칩(DESIGN.md chip-filter). 보이는 높이 40, 클릭 영역 48.
// variant: 'chip'(알약형, 기본) · 'tab'(홈 대시보드 필터 탭. 높이 40·모서리 MD·좌우 12)
// staticPreview: 누를 수 없는 정적 표시(홈 대시보드 미리보기). 버튼 대신 글자로 보여 준다.
export default function FilterChip({ selected = false, variant = 'chip', staticPreview = false, onClick, children }) {
  const className = [styles.chip, styles[variant], selected && styles.selected].filter(Boolean).join(' ')
  if (staticPreview) return <span className={className}>{children}</span>
  return (
    <button type="button" className={className} aria-pressed={selected} onClick={onClick}>
      {children}
    </button>
  )
}
