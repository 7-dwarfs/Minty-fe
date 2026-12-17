import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeNotificationSnapshot, upsertNotification } from './notificationState.js';

const item = (id, readAt = null) => ({ notificationId: id, createdAt: '2026-12-17T14:00:00', readAt });

test('실시간 중복 이벤트는 하나만 남기고 이미 읽은 상태를 보존한다', () => {
  const current = [item(2, '2026-12-17T14:30:00'), item(1)];
  const result = upsertNotification(current, item(2));
  assert.equal(result.length, 2);
  assert.equal(result[0].readAt, current[0].readAt);
});

test('목록 요청 중 도착한 알림과 읽음 처리를 오래된 조회 응답이 지우지 않는다', () => {
  const current = [item(3), item(2, '2026-12-17T14:30:00'), item(1)];
  const result = mergeNotificationSnapshot(current, [item(2), item(1)], new Set([2, 3]));
  assert.deepEqual(result.map((row) => row.notificationId), [3, 2, 1]);
  assert.equal(result[1].readAt, current[1].readAt);
});

test('동시에 바뀌지 않은 읽음 상태는 서버 값을 받아 다른 기기에서 읽은 결과를 반영한다', () => {
  const result = mergeNotificationSnapshot([item(1)], [item(1, '2026-12-17T15:00:00')], new Set());
  assert.equal(result[0].readAt, '2026-12-17T15:00:00');
});

test('현재 목록에 없는 항목을 포함한 서버 스냅샷도 안전하게 합친다', () => {
  assert.deepEqual(mergeNotificationSnapshot([], [item(2), item(2), item(1)], new Set([2])), [item(2), item(1)]);
});
