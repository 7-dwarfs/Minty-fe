import { Outlet, useLocation, useMatches, useNavigate } from 'react-router';
import useMyLiveMeeting from '@/features/meeting/hooks/useMyLiveMeeting.js';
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

// 로그인 사용자 연동(F-001) 전까지 쓰는 고정 값
const USER = { name: '김서연' };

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

export default function WorkspaceLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const contentInset = useContentInset();
  // 헤더 회의실 입장: 내가 주최하거나 수락한 회의가 진행 중일 때만 켜고, 목록의 입장 버튼과 같은 경로로 바로 간다.
  const liveMeeting = useMyLiveMeeting(pathname);

  return (
    <div className={styles.shell}>
      <div className={styles.sidebar}>
        {/* 사이드바 접기·펼치기(onToggle)와 사용자 사진은 이번 범위 밖이다. */}
        <Sidebar
          items={SIDEBAR_ITEMS}
          activeKey={getActiveKey(pathname)}
          onNavigate={(key) => navigate(SIDEBAR_PATHS[key])}
          user={USER}
          onProfileClick={() => navigate('/profile')}
        />
      </div>
      <div className={styles.column}>
        {/* 알림 숫자·드롭다운(F-002-003)은 그 기능 이슈에서 연결한다. */}
        <Header
          hasLiveMeeting={Boolean(liveMeeting)}
          onEnterRoom={() => liveMeeting && navigate(meetingRoomPath(liveMeeting.meetingId))}
          onNewMeeting={() => navigate('/meetings/new')}
        />
        <main className={contentInset === 'wide' ? `${styles.main} ${styles.mainWide}` : styles.main}>
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}
