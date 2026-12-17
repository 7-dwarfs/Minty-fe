import { useEffect, useState } from 'react';
import { Outlet, useLocation, useMatches, useNavigate } from 'react-router';
import { getProfile, toProfile } from '@/features/profile/api/profileApi.js';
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
  const contentInset = useContentInset();
  const [profile, setProfile] = useState(emptyProfile);
  const [photoPreview, setPhotoPreview] = useState();
  const showPhoto = photoPreview ?? profile.showPhoto;
  const isDashboard = useDashboard();
  // 헤더 회의실 입장: 내가 주최하거나 수락한 회의가 진행 중일 때만 켜고, 목록의 입장 버튼과 같은 경로로 바로 간다.
  const liveMeeting = useMyLiveMeeting(pathname);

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
        <Sidebar
          items={SIDEBAR_ITEMS}
          activeKey={getActiveKey(pathname)}
          onNavigate={(key) => navigate(SIDEBAR_PATHS[key])}
          user={profile}
          showPhoto={showPhoto}
          onProfileClick={() => navigate('/profile')}
          dashboard={isDashboard}
        />
      </div>
      <div className={styles.column}>
        {/* 알림 숫자·드롭다운(F-002-003)은 그 기능 이슈에서 연결한다.
            홈 대시보드(F-003-005)는 데모 표시(notificationCount=3, 활성 회의실)만 켠다.
            진행 중인 회의가 실제로 있으면 홈에서도 회의실 입장 클릭이 그 회의실로 바로 간다. */}
        <Header
          dashboard={isDashboard}
          notificationCount={isDashboard ? 3 : 0}
          hasLiveMeeting={isDashboard || Boolean(liveMeeting)}
          onEnterRoom={liveMeeting ? () => navigate(meetingRoomPath(liveMeeting.meetingId)) : undefined}
          onNewMeeting={() => navigate('/meetings/new')}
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
