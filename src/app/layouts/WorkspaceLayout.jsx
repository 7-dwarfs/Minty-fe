import { NavLink, Outlet } from 'react-router';
import styles from './WorkspaceLayout.module.css';

const NAV_ITEMS = [
  { to: '/', label: '홈', end: true },
  { to: '/meetings', label: '회의', end: false },
  { to: '/calendar', label: '캘린더', end: false },
  { to: '/profile', label: '프로필', end: false },
];

export default function WorkspaceLayout() {
  return (
    <div className={styles.shell}>
      <aside className={styles.rail}>
        <div className={styles.brand}>Minty</div>
        <nav className={styles.nav} aria-label="워크스페이스">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className={styles.column}>
        <header className={styles.header}>
          <span className={styles.headerTitle}>Minty</span>
        </header>
        <main className={styles.main}>
          <Outlet />
        </main>
        <footer className={styles.footer}>
          <span>Minty</span>
        </footer>
      </div>
    </div>
  );
}
