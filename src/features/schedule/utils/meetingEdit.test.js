import assert from 'node:assert/strict';
import test from 'node:test';
import { buildMeetingChanges, createMeetingEditForm, getMeetingEditError, validateMeetingEdit } from './meetingEdit.js';

const meeting = {
  meetingId: 16,
  title: '회의',
  startAt: '2030-12-20T14:00:17',
  endAt: '2030-12-20T15:00:29',
  meetingRoomId: null,
  location: '외부 장소',
  locationDetail: '2층',
  maxParticipants: 5,
  agenda: '안건',
  eventColor: 'GRAY',
  participants: [
    { memberId: 1, role: 'HOST', inviteStatus: 'ACCEPTED' },
    { memberId: 2, role: 'ATTENDEE', inviteStatus: 'PENDING' },
    { memberId: 3, role: 'ATTENDEE', inviteStatus: 'DECLINED' },
  ],
};
const now = new Date('2030-12-19T10:00:00');

test('다른 필드만 바꾸면 날짜·시각의 초와 원래 장소를 전송하지 않는다', () => {
  const form = createMeetingEditForm(meeting);
  assert.deepEqual(buildMeetingChanges(form, meeting), {});
  assert.deepEqual(buildMeetingChanges({ ...form, title: '새 회의' }, meeting), { title: '새 회의' });
});

test('회의 내용 삭제는 null 대신 빈 문자열을 보내 실제로 비운다', () => {
  assert.deepEqual(buildMeetingChanges({ ...createMeetingEditForm(meeting), agenda: '' }, meeting), { agenda: '' });
});

test('상세 위치를 비우면 외부 장소만 보내 서버가 상세 위치를 null로 비운다', () => {
  assert.deepEqual(buildMeetingChanges({ ...createMeetingEditForm(meeting), placeDetail: '' }, meeting), {
    location: '외부 장소',
  });
});

test('내부로 전환하면 외부 장소·상세 위치를 보내지 않는다', () => {
  const form = { ...createMeetingEditForm(meeting), meetingType: 'internal', room: { id: 7 } };
  assert.deepEqual(buildMeetingChanges(form, meeting), { meetingRoomId: 7 });
});

test('외부로 전환하면 회의실 ID를 함께 보내지 않는다', () => {
  const internal = { ...meeting, meetingRoomId: 7, meetingRoomName: '회의실', location: null, locationDetail: null };
  const form = { ...createMeetingEditForm(internal), meetingType: 'external', place: { name: '카페' }, placeDetail: '1층' };
  assert.deepEqual(buildMeetingChanges(form, internal), { location: '카페', locationDetail: '1층' });
});

test('하루를 넘기는 회의도 제목 수정 시 기존 종료 날짜를 보존한다', () => {
  const overnight = { ...meeting, endAt: '2030-12-21T09:00:29' };
  const form = { ...createMeetingEditForm(overnight), title: '새 제목' };
  assert.equal(form.endDate, '2030-12-21');
  assert.deepEqual(buildMeetingChanges(form, overnight), { title: '새 제목' });
});

test('기존 시작 시간이 지나도 제목 수정은 허용하고, 시작을 과거로 옮기면 막는다', () => {
  const form = { ...createMeetingEditForm(meeting), title: '수정' };
  assert.deepEqual(validateMeetingEdit(form, meeting, new Date('2030-12-20T14:30:00')), {});
  assert.ok(validateMeetingEdit({ ...form, startTime: '13:00' }, meeting, new Date('2030-12-20T14:30:00')).time);
});

test('거절한 참여자는 최소 인원 계산에서 빼고 현재 참여자보다 적은 최대 인원은 막는다', () => {
  const form = createMeetingEditForm(meeting);
  assert.deepEqual(validateMeetingEdit({ ...form, maxParticipants: '2' }, meeting, now), {});
  assert.ok(validateMeetingEdit({ ...form, maxParticipants: '1' }, meeting, now).maxParticipants);
  assert.ok(validateMeetingEdit({ ...form, maxParticipants: '1.5' }, meeting, now).maxParticipants);
});

test('종료 시간 역전·수용 인원 초과·긴 내용은 전송 전에 막는다', () => {
  const form = createMeetingEditForm(meeting);
  assert.ok(validateMeetingEdit({ ...form, endTime: '13:00' }, meeting, now).time);
  assert.ok(validateMeetingEdit({ ...form, meetingType: 'internal', room: { id: 7, capacity: 4 } }, meeting, now).place);
  assert.ok(validateMeetingEdit({ ...form, agenda: '가'.repeat(1001) }, meeting, now).agenda);
});

test('서버 403·404·409 오류와 네트워크 오류를 구분한다', () => {
  assert.match(getMeetingEditError({ status: 403 }), /권한/);
  assert.match(getMeetingEditError({ response: { status: 404 } }), /찾을 수 없습니다/);
  assert.equal(getMeetingEditError({ status: 409, response: { data: { data: { reason: '이미 끝난 회의입니다.' } } } }), '이미 끝난 회의입니다.');
  assert.match(getMeetingEditError(new Error('network')), /다시 시도/);
});
