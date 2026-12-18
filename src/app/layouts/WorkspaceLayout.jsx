import { useCallback, useContext, useEffect, useState } from 'react';
import { Outlet, useLocation, useMatches, useNavigate } from 'react-router';
import { AuthContext } from '@/features/auth/authContext.js';
import { getProfile, toProfile } from '@/features/profile/api/profileApi.js';
import useMyLiveMeeting from '@/features/meeting/hooks/useMyLiveMeeting.js';
import NotificationPanel from '@/features/notification/components/NotificationPanel.jsx';
import InvitationToasts from '@/features/notification/components/InvitationToasts.jsx';
import useNotifications from '@/features/notification/hooks/useNotifications.js';
import { toNotificationItems } from '@/features/notification/utils/notificationView.js';
import { meetingRoomPath } from '@/routes.js';
import Footer from '@/shared/components/Footer';
import Header from '@/shared/components/Header';
import Sidebar from '@/shared/components/Sidebar';
import styles from './WorkspaceLayout.module.css';

// 사이드바 메뉴 순서는 Figma(Minty/Layout/Sidebar)를 따른다. 「회의」를 누르면 전체 회의 목록으로 간다.
const SIDEBAR_ITEMS = [
  { key: 'dashboard', label: '대시보드' },
  {
    key: 'meetings',
    label: '회의',
    children: [
      { key: 'meetingsNew', label: '회의 예약하기' },
      { key: 'meetingsList', label: '전체 회의 목록' },
    ],
  },
  { key: 'calendar', label: '캘린더' },
];

const SIDEBAR_PATHS = {
  dashboard: '/',
  meetings: '/meetings',
  meetingsNew: '/meetings/new',
  meetingsList: '/meetings',
  calendar: '/calendar',
};

const emptyProfile = toProfile({});

// 회의 상세·회의록도 전체 회의 목록에 속한 화면으로 본다. 내 프로필은 선택할 메뉴가 없다.
function getActiveKey(pathname) {
  if (pathname === '/') return 'dashboard';
  if (pathname === '/meetings/new') return 'meetingsNew';
  if (pathname.startsWith('/meetings')) return 'meetingsList';
  if (pathname.startsWith('/calendar')) return 'calendar';
  return undefined;
}

// 본문 좌우 여백은 기본 32px이고, 라우트 handle에 contentInset: 'wide'를 주면 40px이다.
function useContentInset() {
  const matches = useMatches();
  return matches.some((match) => match.handle?.contentInset === 'wide') ? 'wide' : 'default';
}

// 홈 대시보드(F-003-005) 전용: 라우트 handle에 dashboard: true가 있으면 헤더·사이드바의 홈 표시를 켠다.
function useDashboard() {
  const matches = useMatches();
  return matches.some((match) => match.handle?.dashboard === true);
}

export default function WorkspaceLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { logout } = useContext(AuthContext);
  const contentInset = useContentInset();
  const [profile, setProfile] = useState(emptyProfile);
  const [photoPreview, setPhotoPreview] = useState();
  const showPhoto = photoPreview ?? profile.showPhoto;
  const isDashboard = useDashboard();
  // 사이드바 접기·펴기(#113). 사이드바의 메뉴 버튼으로 접고, 접히면 헤더 왼쪽에 나오는 메뉴 버튼으로 다시 편다.
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  // 헤더 회의실 입장: 내가 주최하거나 수락한 회의가 진행 중일 때만 켜고, 목록의 입장 버튼과 같은 경로로 바로 간다.
  const liveMeeting = useMyLiveMeeting(pathname);
  // 헤더 알림(F-002-003). 읽지 않은 알림이 있을 때만 숫자를 띄운다(0이면 NotificationButton이 숫자를 숨긴다).
  const notifications = useNotifications();
  const [notificationOpen, setNotificationOpen] = useState(false);
  const closeNotifications = useCallback(() => setNotificationOpen(false), []);

  // 드롭다운을 열 때 재동기화한다. 새 알림은 useNotifications의 SSE 구독으로도 반영된다.
  function toggleNotifications() {
    if (!notificationOpen) notifications.reload();
    setNotificationOpen(!notificationOpen);
  }

  // 알림을 누르면 읽음으로 바꾸고 그 회의 상세로 간다. 회의가 없는 알림은 읽음만 바꾼다.
  function openNotification(item) {
    notifications.markAsRead(item.id);
    setNotificationOpen(false);
    if (item.meetingId) navigate(`/meetings/${item.meetingId}`);
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError('');
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      setLogoutError('로그아웃하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setLoggingOut(false);
    }
  }

  useEffect(() => {
    if (!logoutError) return;
    const dismissError = () => setLogoutError('');
    window.addEventListener('pointerdown', dismissError);
    window.addEventListener('keydown', dismissError);
    return () => {
      window.removeEventListener('pointerdown', dismissError);
      window.removeEventListener('keydown', dismissError);
    };
  }, [logoutError]);

  useEffect(() => {
    let active = true;
    getProfile().then((data) => {
      if (active) setProfile((current) => current === emptyProfile ? toProfile(data) : current);
    }).catch(() => {
      // 프로필 화면의 조회 오류와 재시도 처리는 ProfilePage에서 맡는다.
    });
    return () => { active = false; };
  }, []);

  return (
    <div className={styles.shell}>
      <div className={styles.sidebar}>
        {!sidebarCollapsed && (
        <Sidebar
          items={SIDEBAR_ITEMS}
          activeKey={getActiveKey(pathname)}
          onNavigate={(key) => navigate(SIDEBAR_PATHS[key])}
          user={profile}
          showPhoto={showPhoto}
          onProfileClick={() => navigate('/profile')}
          onLogout={handleLogout}
          loggingOut={loggingOut}
          logoutError={logoutError}
          onToggle={() => setSidebarCollapsed(true)}
          onLogoClick={() => navigate('/')}
          dashboard={isDashboard}
        />
        )}
      </div>
      <InvitationToasts notifications={notifications.invitations} onDismiss={notifications.dismissInvitation} />
      <div className={styles.column}>
        {/* 회의실 입장은 홈 대시보드(F-003-005)에서도 진행 중(IN_PROGRESS)인 내 회의가 있을 때만 켜고 그 회의실로 바로 간다.
            없으면 회색이고 누를 수 없다. */}
        <Header
          dashboard={isDashboard}
          notificationCount={notifications.unreadCount}
          notificationOpen={notificationOpen}
          onNotificationClick={toggleNotifications}
          notificationPanel={
            <NotificationPanel
              items={toNotificationItems(notifications.notifications)}
              unreadCount={notifications.unreadCount}
              status={notifications.status}
              reloading={notifications.isReloading}
              onRetry={notifications.reload}
              onItemClick={openNotification}
              onClose={closeNotifications}
            />
          }
          hasLiveMeeting={Boolean(liveMeeting)}
          onEnterRoom={liveMeeting ? () => navigate(meetingRoomPath(liveMeeting.meetingId)) : undefined}
          onNewMeeting={() => navigate('/meetings/new')}
          sidebarCollapsed={sidebarCollapsed}
          onMenuClick={() => setSidebarCollapsed(false)}
          onLogoClick={() => navigate('/')}
        />
        {/* 홈 대시보드(F-003-005)는 본문 위쪽 여백 32px만 홈 전용으로 맞춘다(Figma 홈 기준). 홈 푸터는 저작권만 표시한다. */}
        <main
          className={[
            styles.main,
            contentInset === 'wide' && styles.mainWide,
            isDashboard && styles.mainDashboard,
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <Outlet context={{ profile, setProfile, showPhoto, setPhotoPreview }} />
        </main>
        <Footer links={isDashboard ? [] : undefined} />
      </div>
    </div>
  );
}
