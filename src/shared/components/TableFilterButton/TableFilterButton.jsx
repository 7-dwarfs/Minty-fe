import Icon from '../Icon'
import styles from './TableFilterButton.module.css'

// 표 머리의 필터 버튼(DESIGN.md button-table-filter). 아이콘 16, 클릭 영역 28×28.
// 누르면 정렬·필터 메뉴가 열린다. 메뉴는 이 컴포넌트가 아니라 쓰는 쪽이 그린다.
export default function TableFilterButton({ open = false, label, onClick }) {
  const className = [styles.button, open && styles.open].filter(Boolean).join(' ')
  return (
    <button type="button" className={className} aria-label={label} aria-expanded={open} onClick={onClick}>
      <Icon name="arrow_drop_down" size={16} />
    </button>
  )
}
