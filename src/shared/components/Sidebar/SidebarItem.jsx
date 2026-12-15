import Icon from '../Icon'
import styles from './SidebarItem.module.css'

// 사이드바 메뉴 한 줄. 상위 메뉴 40px(Navigation/Menu), 하위 메뉴 sub 36px(Navigation/Submenu).
// active: 선택(Rail/Active Bg) · icon: 상위 메뉴 앞 아이콘(넣지 않아도 된다)
export default function SidebarItem({ label, icon, active = false, sub = false, onClick }) {
  const className = [styles.item, sub && styles.sub, active && styles.active].filter(Boolean).join(' ')
  return (
    <button type="button" className={className} aria-current={active ? 'page' : undefined} onClick={onClick}>
      {/* 메뉴 아이콘 크기는 DESIGN.md에 없다 · 확인 필요 */}
      {icon && <Icon name={icon} size={20} />}
      {label}
    </button>
  )
}
