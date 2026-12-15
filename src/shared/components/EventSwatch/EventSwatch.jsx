import Icon from '../Icon'
import styles from './EventSwatch.module.css'

const COLORS = ['gray', 'mint', 'sky', 'purple', 'pink', 'amber']

// 일정 색 고르기 원(DESIGN.md swatch-event). 36px, event 여섯 색.
export default function EventSwatch({ color = 'gray', selected = false, label, onClick }) {
  const safeColor = COLORS.includes(color) ? color : 'gray'
  return (
    <button
      type="button"
      className={[styles.swatch, styles[safeColor]].join(' ')}
      aria-label={label}
      aria-pressed={selected}
      onClick={onClick}
    >
      {/* 선택 표시 모양은 DESIGN.md에 없어 흰 체크를 넣었다 · 확인 필요 */}
      {selected && <Icon name="check" size={20} />}
    </button>
  )
}
