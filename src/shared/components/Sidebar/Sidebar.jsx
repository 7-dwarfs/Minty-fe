import Avatar from '../Avatar'
import IconButton from '../IconButton'
import Logo from '../Logo'
import SidebarItem from './SidebarItem.jsx'
import styles from './Sidebar.module.css'

// 왼쪽 메뉴(DESIGN.md sidebar). 어떤 메뉴가 선택됐는지와 이동은 쓰는 쪽(레이아웃·라우터)이 정한다.
// items: [{ key, label, icon, children: [{ key, label }] }]
// user: { name, photoSrc } · showPhoto: 「사진 표시」를 켠 사용자면 true(프로필=사진)
export default function Sidebar({ items, activeKey, onNavigate, user, showPhoto = false, onProfileClick, onToggle }) {
  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <IconButton icon="menu" label="사이드바 접기" size="md" iconSize={24} variant="rail" onClick={onToggle} />
        <Logo />
      </div>
      <nav className={styles.nav} aria-label="주 메뉴">
        <ul className={styles.menu}>
          {items.map((item) => (
            <li key={item.key} className={item.children ? styles.group : undefined}>
              <SidebarItem
                label={item.label}
                icon={item.icon}
                active={activeKey === item.key}
                onClick={() => onNavigate?.(item.key)}
              />
              {item.children && (
                <ul className={styles.menu}>
                  {item.children.map((child) => (
                    <li key={child.key}>
                      <SidebarItem
                        sub
                        label={child.label}
                        active={activeKey === child.key}
                        onClick={() => onNavigate?.(child.key)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </nav>
      <button type="button" className={styles.profile} onClick={onProfileClick}>
        <Avatar name={user.name} src={showPhoto ? user.photoSrc : undefined} size={36} tone="rail" />
        <span className={styles.profileText}>
          <span className={styles.profileName}>{user.name}</span>
          <span className={styles.profileLink}>프로필 설정</span>
        </span>
      </button>
    </aside>
  )
}
