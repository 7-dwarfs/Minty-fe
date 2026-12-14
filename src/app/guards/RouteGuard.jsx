import { Navigate, Outlet } from 'react-router';

// 구조용 가드 스켈레톤. 실제 인증 상태는 F-001-003에서 인증 스토어와 연결한다.
// 아직 스토어가 없으므로(undefined) 기본값은 모든 플레이스홀더 라우트가
// 개발 중 접근 가능하도록 통과(pass-through)로 동작한다.
export function RequireAuth({ isAuthenticated = undefined }) {
  // TODO(F-001-003): 인증 스토어 연결 후 실제 로그인 여부에 따라 분기한다.
  if (isAuthenticated === false) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}

export function GuestOnly({ isAuthenticated = undefined }) {
  // TODO(F-001-003): 인증 스토어 연결 후 로그인 상태면 홈으로 돌려보낸다.
  if (isAuthenticated === true) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}
