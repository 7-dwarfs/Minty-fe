import { useContext } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import Button from '@/shared/components/Button';
import { AuthContext } from '@/features/auth/authContext.js';
import styles from './RouteGuard.module.css';

function PendingAuth({ auth }) {
  if (auth.status === 'checking') return null;
  if (auth.status === 'error') {
    return (
      <div className={styles.errorScreen} role="alert">
        <p>인증 상태를 확인할 수 없습니다. 잠시 후 다시 시도해 주세요.</p>
        <Button onClick={auth.retry}>다시 시도</Button>
      </div>
    );
  }
  return null;
}

export function RequireAuth() {
  const auth = useContext(AuthContext);
  const location = useLocation();
  if (auth.status === 'checking' || auth.status === 'error') return <PendingAuth auth={auth} />;
  if (auth.status === 'guest') return <Navigate to="/login" replace />;
  if (!auth.profileCompleted && location.pathname !== '/profile') return <Navigate to="/onboarding/profile" replace />;
  return <Outlet />;
}

export function RequireProfile() {
  const auth = useContext(AuthContext);
  if (auth.status === 'checking' || auth.status === 'error') return <PendingAuth auth={auth} />;
  if (auth.status === 'guest') return <Navigate to="/login" replace />;
  if (auth.profileCompleted) return <Navigate to="/" replace />;
  return <Outlet />;
}

export function GuestOnly() {
  const auth = useContext(AuthContext);
  if (auth.status === 'checking' || auth.status === 'error') return <PendingAuth auth={auth} />;
  if (auth.status === 'authenticated') {
    return <Navigate to="/profile" replace />;
  }
  return <Outlet />;
}
