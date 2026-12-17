import assert from 'node:assert/strict';
import test from 'node:test';
import { canCancelMeeting, getMeetingCancelError } from './meetingCancel.js';

test('주최자만 예정·진행 중인 회의를 취소할 수 있다', () => {
  for (const status of ['SCHEDULED', 'IN_PROGRESS', 'ENDED', 'CANCELED', 'UNKNOWN']) {
    const meeting = { hostId: 1, status };
    assert.equal(canCancelMeeting(meeting, 1), ['SCHEDULED', 'IN_PROGRESS'].includes(status));
    assert.equal(canCancelMeeting(meeting, 2), false);
    assert.equal(canCancelMeeting(meeting, null), false);
  }
  assert.equal(canCancelMeeting({ hostId: undefined, status: 'SCHEDULED' }, undefined), false);
});

test('인증·권한·없는 회의·상태 충돌을 구분하고 서버 충돌 사유를 보존한다', () => {
  assert.match(getMeetingCancelError({ status: 401 }), /다시 로그인/);
  assert.match(getMeetingCancelError({ response: { status: 403 } }), /주최자만/);
  assert.match(getMeetingCancelError({ status: 404 }), /찾을 수 없습니다/);
  assert.match(getMeetingCancelError({ status: 409 }), /종료되었거나 취소/);
  assert.equal(getMeetingCancelError({ response: { status: 409, data: { data: { reason: '이미 끝난 회의입니다.' } } } }), '이미 끝난 회의입니다.');
  assert.match(getMeetingCancelError(new Error('network')), /다시 시도/);
});
