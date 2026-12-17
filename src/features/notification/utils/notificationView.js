// 알림(BE NotificationResponse: notificationId, meetingId, type, message, readAt, createdAt)을
// 공통 NotificationDropdown 항목({ id, title, meta, unread, group })으로 바꾼다.

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function pad(value) {
  return String(value).padStart(2, '0');
}

function formatClock(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// 오늘과 며칠 차이인지. 0이면 오늘, 1이면 어제.
function daysAgo(date, now) {
  return Math.round((startOfDay(now) - startOfDay(date)) / (24 * HOUR));
}

// 날짜 소제목: 오늘 · 어제 · 12월 15일
export function getNotificationGroup(createdAt, now = new Date()) {
  const date = new Date(createdAt);
  const days = daysAgo(date, now);
  if (days <= 0) return '오늘';
  if (days === 1) return '어제';
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

// 알림 시간(Figma 「방금 전」 「1시간 전」 「어제 16:20」).
// 오늘은 지난 시간으로, 어제부터는 날짜와 시각으로 쓴다. 1분이 안 됐거나 시계가 어긋나 미래 시각이면 「방금 전」이다.
export function formatNotificationTime(createdAt, now = new Date()) {
  const date = new Date(createdAt);
  const days = daysAgo(date, now);
  if (days <= 0) {
    const elapsed = now - date;
    if (elapsed < MINUTE) return '방금 전';
    if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)}분 전`;
    return `${Math.floor(elapsed / HOUR)}시간 전`;
  }
  if (days === 1) return `어제 ${formatClock(date)}`;
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${formatClock(date)}`;
}

// 최신순으로 정렬해 드롭다운 항목으로 바꾼다. Figma 아래 줄의 보낸 사람은 BE 응답에 없어 시간만 쓴다(#10 참고 사항).
export function toNotificationItems(notifications, now = new Date()) {
  return [...notifications]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt) || b.notificationId - a.notificationId)
    .map((notification) => ({
      id: notification.notificationId,
      meetingId: notification.meetingId,
      title: notification.message,
      meta: formatNotificationTime(notification.createdAt, now),
      unread: !notification.readAt,
      group: getNotificationGroup(notification.createdAt, now),
    }));
}

export function countUnread(notifications) {
  return notifications.filter((notification) => !notification.readAt).length;
}
