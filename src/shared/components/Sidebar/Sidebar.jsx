import Avatar from '../Avatar'
import Icon from '../Icon'
import IconButton from '../IconButton'
import Logo from '../Logo'
import SidebarItem from './SidebarItem.jsx'
import styles from './Sidebar.module.css'

// 왼쪽 메뉴(DESIGN.md sidebar). 어떤 메뉴가 선택됐는지와 이동은 쓰는 쪽(레이아웃·라우터)이 정한다.
// items: [{ key, label, icon, children: [{ key, label }] }]
// user: { name, photoSrc } · showPhoto: 「사진 표시」를 켠 사용자면 true(프로필=사진)
// dashboard: 홈 대시보드(Figma 홈 기본 화면). 브랜드 아래 구분선, 브랜드 간격 8, 하위 메뉴 들여쓰기 32, 프로필 여백·간격 8
// onLogoClick: 넘기면 Minty 로고가 버튼이 된다(대시보드로 이동 등, #125)
export default function Sidebar({ items, activeKey, onNavigate, user, showPhoto = false, onProfileClick, onLogout, loggingOut = false, logoutError, onToggle, onLogoClick, dashboard = false }) {
  return (
    <aside className={[styles.sidebar, dashboard && styles.dashboard].filter(Boolean).join(' ')}>
      <div className={styles.brand}>
        <IconButton icon="menu" label="사이드바 접기" size="md" iconSize={24} variant="rail" onClick={onToggle} />
        {onLogoClick ? (
          // CSS 파일을 고치지 않고 브라우저 기본 버튼 모양(바탕·테두리·여백)만 지운다
          <button
            type="button"
            aria-label="대시보드로 이동"
            onClick={onLogoClick}
            style={{ display: 'flex', padding: 0, border: 'none', background: 'none', cursor: 'pointer' }}
          >
            <Logo />
          </button>
        ) : (
          <Logo />
        )}
      </div>
      {dashboard && <div className={styles.brandDivider} aria-hidden="true" />}
      <nav className={styles.nav} aria-label="주 메뉴">
        <ul className={styles.menu}>
          {items.map((item) => (
            <li key={item.key} className={item.children ? styles.group : undefined}>
              <SidebarItem
                dashboard={dashboard}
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
                        dashboard={dashboard}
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
      <div className={styles.account}>
        <button type="button" className={styles.profile} onClick={onProfileClick}>
          <Avatar name={user.name} src={showPhoto ? user.photoSrc : undefined} size={36} tone="rail" />
          <span className={styles.profileText}>
            <span className={styles.profileName}>{user.name}</span>
            <span className={styles.profileLink}>프로필 설정</span>
          </span>
        </button>
        {onLogout && (
          <button type="button" className={styles.logout} onClick={onLogout} disabled={loggingOut}>
            <Icon name="logout" size={16} />
            {loggingOut ? '로그아웃 중...' : '로그아웃'}
          </button>
        )}
        {logoutError && <p className={styles.logoutError} role="alert">{logoutError}</p>}
      </div>
    </aside>
  )
}
