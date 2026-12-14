import styles from './FilterChip.module.css'

// 필터 칩(DESIGN.md chip-filter). 보이는 높이 40, 클릭 영역 48.
export default function FilterChip({ selected = false, onClick, children }) {
  const className = [styles.chip, selected && styles.selected].filter(Boolean).join(' ')
  return (
    <button type="button" className={className} aria-pressed={selected} onClick={onClick}>
      {children}
    </button>
  )
}
