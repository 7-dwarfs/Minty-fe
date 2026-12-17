import { useCallback, useEffect, useRef, useState } from 'react';
import { invalidateCalendarMeetings } from '@/features/schedule/utils/calendarRefresh.js';
import { getNotifications, markNotificationAsRead } from '../api/notificationApi.js';
import { subscribeNotifications } from '../api/notificationStream.js';
import { countUnread } from '../utils/notificationView.js';
import { mergeNotificationSnapshot, upsertNotification } from '../utils/notificationState.js';

// 내 알림 목록과 읽지 않은 수(BE 알림 API).
// 첫 조회·드롭다운 열기·SSE 연결/재연결 때 동기화한다. 실시간 수신은 조회와 겹쳐도 보존한다.
// status: 'loading'(처음 불러오는 중) · 'done' · 'error'(불러오지 못함, 이전 목록은 유지)
export default function useNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [status, setStatus] = useState('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const [isReloading, setIsReloading] = useState(true);
  const [invitations, setInvitations] = useState([]);
  const revisionRef = useRef(0);
  const changesRef = useRef(new Map());
  const receivedIdsRef = useRef(new Set());
  const pendingReadsRef = useRef(new Map());

  const markChanged = useCallback((id) => {
    changesRef.current.set(id, ++revisionRef.current);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const requestRevision = revisionRef.current;
    const pendingAtStart = new Set(pendingReadsRef.current.keys());
    getNotifications({ signal: controller.signal }).then(
      (items) => {
        if (controller.signal.aborted) return;
        setNotifications((previous) => {
          const changedIds = new Set([...pendingAtStart, ...pendingReadsRef.current.keys()]);
          changesRef.current.forEach((revision, id) => { if (revision > requestRevision) changedIds.add(id); });
          return mergeNotificationSnapshot(previous, items, changedIds);
        });
        setStatus('done');
        setIsReloading(false);
      },
      () => {
        if (!controller.signal.aborted) {
          setStatus('error');
          setIsReloading(false);
        }
      },
    );
    return () => controller.abort();
  }, [reloadKey]);

  const reload = useCallback(() => {
    setIsReloading(true);
    setReloadKey((previous) => previous + 1);
  }, []);

  const receiveNotification = useCallback((notification) => {
    // 같은 초대를 GET으로 먼저 보았더라도 첫 SSE 수신 때는 토스트를 띄운다.
    const isNew = !receivedIdsRef.current.has(notification.notificationId);
    receivedIdsRef.current.add(notification.notificationId);
    if (isNew && ['MEETING_INVITED', 'MEETING_UPDATED', 'MEETING_CANCELED', 'MEETING_STARTED'].includes(notification.type)) {
      invalidateCalendarMeetings();
    }
    markChanged(notification.notificationId);
    setNotifications((previous) => upsertNotification(previous, notification));
    if (isNew && notification.type === 'MEETING_INVITED') {
      setInvitations((previous) => [...previous, notification]);
    }
  }, [markChanged]);

  useEffect(() => subscribeNotifications({
    onConnect: () => { reload(); invalidateCalendarMeetings(); },
    onNotification: receiveNotification,
  }), [reload, receiveNotification]);

  const dismissInvitation = useCallback((notificationId) => {
    setInvitations((previous) => previous.filter((item) => item.notificationId !== notificationId));
  }, []);

  // 먼저 화면에서 읽음으로 바꾸고 BE에 알린다. 실패하면 읽지 않음으로 되돌려 다음에 다시 누를 수 있게 한다.
  // 이미 읽은 알림은 요청하지 않는다.
  const markAsRead = useCallback((notificationId) => {
    const target = notifications.find((notification) => notification.notificationId === notificationId);
    if (!target || target.readAt || pendingReadsRef.current.has(notificationId)) return;
    const readAt = new Date().toISOString();
    pendingReadsRef.current.set(notificationId, readAt);
    markChanged(notificationId);
    setNotifications((previous) =>
      previous.map((notification) =>
        notification.notificationId === notificationId ? { ...notification, readAt } : notification,
      ),
    );
    markNotificationAsRead(notificationId).then(
      () => {
        pendingReadsRef.current.delete(notificationId);
        markChanged(notificationId);
      },
      () => {
        pendingReadsRef.current.delete(notificationId);
        markChanged(notificationId);
        setNotifications((previous) =>
          previous.map((notification) =>
            notification.notificationId === notificationId && notification.readAt === readAt
              ? { ...notification, readAt: null } : notification,
          ),
        );
      },
    );
  }, [notifications, markChanged]);

  return { notifications, status, isReloading, unreadCount: countUnread(notifications), markAsRead, reload, invitations, dismissInvitation };
}
