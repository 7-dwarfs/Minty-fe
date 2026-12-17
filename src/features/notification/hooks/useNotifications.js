import { useState } from 'react';
import { createMockNotifications } from '../api/mockNotifications.js';
import { countUnread } from '../utils/notificationView.js';

// 내 알림 목록과 읽지 않은 수. 지금은 예시 데이터를 화면 안에서만 바꾼다.
// 알림 API 연동(#9)에서 목록 조회·읽음 처리·실시간 수신을 이 훅 안에서 BE에 연결한다.
export default function useNotifications() {
  const [notifications, setNotifications] = useState(createMockNotifications);

  function markAsRead(notificationId) {
    const readAt = new Date().toISOString();
    setNotifications((previous) =>
      previous.map((notification) =>
        notification.notificationId === notificationId && !notification.readAt
          ? { ...notification, readAt }
          : notification,
      ),
    );
  }

  return { notifications, unreadCount: countUnread(notifications), markAsRead };
}
