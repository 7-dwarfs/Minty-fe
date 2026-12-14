import { Outlet, useMatches } from 'react-router';
import WorkspaceHeader from './WorkspaceHeader.jsx';
import WorkspaceSidebar from './WorkspaceSidebar.jsx';
import styles from './WorkspaceLayout.module.css';

// 본문 좌우 여백은 기본 32px이고, 라우트 handle에 contentInset: 'wide'를 주면 40px이다.
function useContentInset() {
  const matches = useMatches();
  return matches.some((match) => match.handle?.contentInset === 'wide') ? 'wide' : 'default';
}

export default function WorkspaceLayout() {
  const contentInset = useContentInset();

  return (
    <div className={styles.shell}>
      <WorkspaceSidebar />
      <div className={styles.column}>
        <WorkspaceHeader />
        <main className={contentInset === 'wide' ? `${styles.main} ${styles.mainWide}` : styles.main}>
          <Outlet />
        </main>
        <footer className={styles.footer}>
          <p className={styles.copyright}>© 2026 Minty. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
}
