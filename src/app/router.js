import { createElement, Fragment } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { GuestOnly, RequireAuth, RequireProfile } from './guards/RouteGuard.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import WorkspaceLayout from './layouts/WorkspaceLayout.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';
import MeetingMinutesPage from '../pages/MeetingMinutesPage/MeetingMinutesPage.jsx';
import MinutesExamples from '../pages/MeetingMinutesPage/MinutesExamples.jsx';
import { MEETING_MINUTES_ROUTE } from '../routes.js';
import CalendarPage from '@/features/schedule/pages/CalendarPage.jsx';
import MeetingReservationPage from '@/features/schedule/pages/MeetingReservationPage.jsx';
import MeetingReservationCompletePage from '@/features/schedule/pages/MeetingReservationCompletePage.jsx';
import AuthEntryPage from '@/features/auth/pages/AuthEntryPage.jsx';
import ProfilePage from '@/features/profile/pages/ProfilePage.jsx';
import ProfileCreatePage from '@/features/auth/pages/ProfileCreatePage.jsx';
import LiveMeetingPage from '@/features/meeting/pages/LiveMeetingPage.jsx';
import DashboardPage from '@/features/meeting/pages/DashboardPage.jsx';
import MeetingListPage from '@/features/meeting/MeetingListPage.jsx';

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
            handle: { dashboard: true },
            element: routeElement(DashboardPage),
          },
          {
            path: 'meetings',
            element: createElement(Fragment, null,
              routeElement(MeetingListPage),
              import.meta.env.VITE_USE_MOCK === 'true' ? routeElement(MinutesExamples) : null,
            ),
          },
          {
            path: 'meetings/new',
            element: routeElement(MeetingReservationPage),
          },
          {
            path: 'meetings/reservation-complete',
            element: routeElement(MeetingReservationCompletePage),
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
        ],
      },
      {
        element: routeElement(WorkspaceLayout),
        children: [
          {
            path: 'meetings/:meetingId/room',
            element: routeElement(LiveMeetingPage),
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
