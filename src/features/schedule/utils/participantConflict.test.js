import assert from 'node:assert/strict';
import test from 'node:test';
import { getConflictMessage, getConflictTimeRange } from './participantConflict.js';

const NOW = new Date('2026-12-20T10:10:00');

test('날짜·시간을 모두 골랐고 시작이 지금 이후일 때만 조회 시간을 만든다', () => {
  assert.deepEqual(getConflictTimeRange({ date: '2026-12-20', startTime: '14:00', endTime: '15:00' }, NOW), {
    startAt: '2026-12-20T14:00:00',
    endAt: '2026-12-20T15:00:00',
  });
  assert.equal(getConflictTimeRange({ date: '', startTime: '14:00', endTime: '15:00' }, NOW), null);
  assert.equal(getConflictTimeRange({ date: '2026-12-20', startTime: '', endTime: '15:00' }, NOW), null);
  assert.equal(getConflictTimeRange({ date: '2026-12-20', startTime: '15:00', endTime: '15:00' }, NOW), null);
  assert.equal(getConflictTimeRange({ date: '2026-12-20', startTime: '16:00', endTime: '15:00' }, NOW), null);
  assert.equal(getConflictTimeRange({ date: '2026-12-20', startTime: '10:00', endTime: '11:00' }, NOW), null);
});

test('겹치는 사람이 없으면 문구가 없다', () => {
  assert.equal(getConflictMessage([], 1), undefined);
  assert.equal(getConflictMessage(undefined, 1), undefined);
});

test('겹치는 참여자의 이름을 모아 보여 준다', () => {
  const conflicts = [{ memberId: 2, name: '김철수' }, { memberId: 3, name: '박도현' }];
  assert.equal(getConflictMessage(conflicts, 1), '김철수, 박도현님은 이 시간에 다른 회의가 있습니다.');
});

test('주최자 본인이 겹치면 따로 알려 준다', () => {
  assert.equal(getConflictMessage([{ memberId: 1, name: '이영현' }], 1), '내 일정과 겹치는 회의가 있습니다.');
  assert.equal(
    getConflictMessage([{ memberId: 1, name: '이영현' }, { memberId: 2, name: '김철수' }], 1),
    '내 일정과 겹치는 회의가 있습니다. 김철수님은 이 시간에 다른 회의가 있습니다.',
  );
});
