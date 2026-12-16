import { createElement, Fragment } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { GuestOnly, RequireAuth, RequireProfile } from './guards/RouteGuard.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import MeetingRoomLayout from './layouts/MeetingRoomLayout.jsx';
import WorkspaceLayout from './layouts/WorkspaceLayout.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';
import MeetingMinutesPage from '../pages/MeetingMinutesPage/MeetingMinutesPage.jsx';
import MinutesExamples from '../pages/MeetingMinutesPage/MinutesExamples.jsx';
import { MEETING_MINUTES_ROUTE } from '../routes.js';
import CalendarPage from '@/features/schedule/pages/CalendarPage.jsx';
import AuthEntryPage from '@/features/auth/pages/AuthEntryPage.jsx';
import ProfilePage from '@/features/profile/pages/ProfilePage.jsx';
import ProfileEditPage from '@/features/profile/pages/ProfileEditPage.jsx';
import ProfileCreatePage from '@/features/auth/pages/ProfileCreatePage.jsx';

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
            element: routeElement(AuthEntryPage),
          },
          {
            path: 'signup',
            element: routeElement(AuthEntryPage),
          },
        ],
      },
    ],
  },
  {
    element: routeElement(RequireProfile),
    children: [{
      element: routeElement(AuthLayout),
      children: [{
        path: 'onboarding/profile',
        element: routeElement(ProfileCreatePage),
      }],
    }],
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
            element: createElement(Fragment, null,
              placeholder('F-003-001', '회의 목록', 'F-003-001 회의 목록 화면입니다.'),
              import.meta.env.VITE_USE_MOCK === 'true' ? routeElement(MinutesExamples) : null,
            ),
          },
          {
            path: 'meetings/new',
            element: placeholder('F-002-001', '회의 예약', 'F-002-001 회의 예약 화면입니다.'),
          },
          {
            path: 'meetings/:meetingId',
            element: placeholder('F-004-001', '회의 상세', 'F-004-001 회의 상세 화면입니다.'),
          },
          {
            path: MEETING_MINUTES_ROUTE,
            element: routeElement(MeetingMinutesPage),
          },
          {
            path: 'calendar',
            element: routeElement(CalendarPage),
          },
          {
            path: 'profile',
            handle: { contentInset: 'wide' },
            element: routeElement(ProfilePage),
          },
          {
            path: 'profile/edit',
            handle: { contentInset: 'wide' },
            element: routeElement(ProfileEditPage),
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
