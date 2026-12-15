import { createElement } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { GuestOnly, RequireAuth } from './guards/RouteGuard.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import MeetingRoomLayout from './layouts/MeetingRoomLayout.jsx';
import WorkspaceLayout from './layouts/WorkspaceLayout.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';
import CalendarPage from '@/features/schedule/pages/CalendarPage.jsx';
import MeetingReservationPage from '@/features/schedule/pages/MeetingReservationPage.jsx';

function placeholder(featureId, title, description) {
  return createElement(PlaceholderPage, { featureId, title, description });
}

function routeElement(Component) {
  return createElement(Component, null);
}

export const router = createBrowserRouter([
  {
    element: routeElement(GuestOnly),
    children: [
      {
        element: routeElement(AuthLayout),
        children: [
          {
            path: 'login',
            element: placeholder('F-001-003', '로그인', 'F-001-003 로그인 화면입니다.'),
          },
          {
            path: 'signup',
            element: placeholder('F-001-001', '회원가입', 'F-001-001 회원가입 화면입니다.'),
          },
          {
            path: 'onboarding/profile',
            element: placeholder('F-001-002', '프로필 설정', 'F-001-002 온보딩 프로필 설정 화면입니다.'),
          },
        ],
      },
    ],
  },
  {
    element: routeElement(RequireAuth),
    children: [
      {
        element: routeElement(WorkspaceLayout),
        children: [
          {
            index: true,
            handle: { contentInset: 'wide' },
            element: placeholder('F-001-004', '홈 대시보드', 'Home Dashboard 화면입니다.'),
          },
          {
            path: 'meetings',
            element: placeholder('F-003-001', '회의 목록', 'F-003-001 회의 목록 화면입니다.'),
          },
          {
            path: 'meetings/new',
            element: routeElement(MeetingReservationPage),
          },
          {
            path: 'meetings/:meetingId',
            element: placeholder('F-004-001', '회의 상세', 'F-004-001 회의 상세 화면입니다.'),
          },
          {
            path: 'meetings/:meetingId/minutes',
            element: placeholder('F-004-002~005', '회의록', 'F-004-002~005 회의록 화면입니다.'),
          },
          {
            path: 'calendar',
            element: routeElement(CalendarPage),
          },
          {
            path: 'profile',
            handle: { contentInset: 'wide' },
            element: placeholder('F-001-006', '내 프로필', 'F-001-006 내 프로필 화면입니다.'),
          },
        ],
      },
      {
        element: routeElement(MeetingRoomLayout),
        children: [
          {
            path: 'meetings/:meetingId/room',
            element: placeholder('F-003-002~004', '실시간 화상회의', 'F-003-002~004 실시간 화상회의 화면입니다.'),
          },
        ],
      },
    ],
  },
  {
    path: '*',
    element: createElement(Navigate, { to: '/', replace: true }),
  },
]);
