import assert from 'node:assert/strict';
import test from 'node:test';
import {
  countUnread,
  formatNotificationTime,
  getNotificationGroup,
  toNotificationItems,
} from './notificationView.js';

const NOW = new Date('2026-12-17T15:30:00');

test('오늘 알림은 지난 시간으로 보여 준다', () => {
  assert.equal(formatNotificationTime('2026-12-17T15:29:30', NOW), '방금 전');
  assert.equal(formatNotificationTime('2026-12-17T15:31:00', NOW), '방금 전');
  assert.equal(formatNotificationTime('2026-12-17T15:05:00', NOW), '25분 전');
  assert.equal(formatNotificationTime('2026-12-17T14:30:00', NOW), '1시간 전');
  assert.equal(formatNotificationTime('2026-12-17T00:10:00', NOW), '15시간 전');
});

test('어제부터는 날짜와 시각으로 보여 준다', () => {
  assert.equal(formatNotificationTime('2026-12-16T16:20:00', NOW), '어제 16:20');
  assert.equal(formatNotificationTime('2026-12-16T23:59:00', NOW), '어제 23:59');
  assert.equal(formatNotificationTime('2026-12-15T09:05:00', NOW), '12월 15일 09:05');
});

test('날짜 소제목은 오늘·어제·월일이다', () => {
  assert.equal(getNotificationGroup('2026-12-17T00:00:00', NOW), '오늘');
  assert.equal(getNotificationGroup('2026-12-16T23:59:00', NOW), '어제');
  assert.equal(getNotificationGroup('2026-12-01T10:00:00', NOW), '12월 1일');
});

test('알림을 최신순 드롭다운 항목으로 바꾸고 읽지 않은 수를 센다', () => {
  const notifications = [
    { notificationId: 1, meetingId: 10, type: 'MEETING_INVITED', message: '초대', readAt: '2026-12-16T12:00:00', createdAt: '2026-12-16T11:30:00' },
    { notificationId: 3, meetingId: 11, type: 'MEETING_UPDATED', message: '수정', readAt: null, createdAt: '2026-12-17T15:00:00' },
    { notificationId: 2, meetingId: null, type: 'MINUTES_PUBLISHED', message: '배포', readAt: null, createdAt: '2026-12-17T15:00:00' },
  ];
  assert.deepEqual(toNotificationItems(notifications, NOW), [
    { id: 3, meetingId: 11, title: '수정', meta: '30분 전', unread: true, group: '오늘' },
    { id: 2, meetingId: null, title: '배포', meta: '30분 전', unread: true, group: '오늘' },
    { id: 1, meetingId: 10, title: '초대', meta: '어제 11:30', unread: false, group: '어제' },
  ]);
  assert.equal(countUnread(notifications), 2);
  assert.deepEqual(toNotificationItems([], NOW), []);
});
