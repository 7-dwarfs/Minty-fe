import Icon from '../Icon'
import styles from './SidebarItem.module.css'

// 사이드바 메뉴 한 줄. 상위 메뉴 40px(Navigation/Menu), 하위 메뉴 sub 36px(Navigation/Submenu).
// active: 선택(Rail/Active Bg) · icon: 상위 메뉴 앞 아이콘(넣지 않아도 된다)
// dashboard: 홈 대시보드 표시. 하위 메뉴는 들여쓰기 32(Figma 홈 기본 화면: 래퍼 20 + 좌우 12),
//            상위 메뉴는 선택 배경 없음(Figma 홈 기본 화면. aria-current·이동·포커스는 그대로)
export default function SidebarItem({ label, icon, active = false, sub = false, dashboard = false, onClick }) {
  const className = [
    styles.item,
    sub && styles.sub,
    sub && dashboard && styles.subDashboard,
    dashboard && !sub && styles.dashboardNoFill,
    active && styles.active,
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <button type="button" className={className} aria-current={active ? 'page' : undefined} onClick={onClick}>
      {/* 메뉴 아이콘 크기는 DESIGN.md에 없다 · 확인 필요 */}
      {icon && <Icon name={icon} size={20} />}
      {label}
    </button>
  )
}
