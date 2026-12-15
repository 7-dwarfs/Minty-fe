import { Link, NavLink, useLocation } from 'react-router';
import mintyName from '@/shared/assets/logo/minty-name.svg';
import mintySymbol from '@/shared/assets/logo/minty-symbol.svg';
import styles from './WorkspaceSidebar.module.css';

// 로그인 사용자 연동(F-001) 전까지 쓰는 고정 값
const PROFILE = { name: '김서연', avatarLabel: '서연' };

function menuClassName(baseClassName, isActive) {
  return isActive ? `${baseClassName} ${styles.active}` : baseClassName;
}

export default function WorkspaceSidebar() {
  const { pathname } = useLocation();
  // 회의 상세·회의록도 전체 회의 목록에 속한 화면으로 본다.
  const isMeetingListActive = pathname.startsWith('/meetings') && pathname !== '/meetings/new';

  return (
    <aside className={styles.sidebar}>
      <div className={styles.top}>
        <div className={styles.brand}>
          {/* 사이드바 접기·펼치기 동작은 이번 범위 밖이라 버튼 모양만 둔다. */}
          <button type="button" className={styles.menuButton} aria-label="사이드바 접기·펼치기">
            <span className={styles.icon} aria-hidden="true">menu</span>
          </button>
          <Link to="/" className={styles.logo} aria-label="Minty 대시보드">
            <img src={mintySymbol} alt="" width="42" height="42" />
            <img src={mintyName} alt="" width="62" height="26.928" className={styles.logoName} />
          </Link>
        </div>

        <div className={styles.divider} />

        <nav className={styles.nav} aria-label="워크스페이스">
          <NavLink to="/" end className={({ isActive }) => menuClassName(styles.menu, isActive)}>
            대시보드
          </NavLink>
          <div className={styles.menuTitle} id="sidebar-meetings">회의</div>
          <div className={styles.submenuGroup} role="group" aria-labelledby="sidebar-meetings">
            <NavLink
              to="/meetings/new"
              end
              className={({ isActive }) => menuClassName(styles.submenu, isActive)}
            >
              회의 예약하기
            </NavLink>
            {/* NavLink는 /meetings/new에서도 선택되므로 Link로 선택 상태를 직접 정한다. */}
            <Link
              to="/meetings"
              className={menuClassName(styles.submenu, isMeetingListActive)}
              aria-current={isMeetingListActive ? 'page' : undefined}
            >
              전체 회의 목록
            </Link>
          </div>
          <div className={styles.divider} />
          <NavLink to="/calendar" className={({ isActive }) => menuClassName(styles.menu, isActive)}>
            캘린더
          </NavLink>
        </nav>
      </div>

      <div className={styles.bottom}>
        <div className={styles.divider} />
        <Link to="/profile" className={styles.profile}>
          <span className={styles.avatar} aria-hidden="true">{PROFILE.avatarLabel}</span>
          <span className={styles.profileText}>
            <span className={styles.profileName}>{PROFILE.name}</span>
            <span className={styles.profileHint}>프로필 설정</span>
          </span>
        </Link>
      </div>
    </aside>
  );
}
