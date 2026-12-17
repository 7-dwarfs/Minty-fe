import { apiClient } from '@/shared/api/client.js';

export async function getReservationHost() {
  const response = await apiClient.get('/users/me');
  const member = response.data.data;
  if (!Number.isInteger(member?.id) || !member.name) {
    throw new Error('로그인 사용자 정보를 확인하지 못했습니다.');
  }
  return { id: member.id, name: member.name };
}

// 고른 시간에 다른 회의가 있는 회원을 찾는다. 로그인 회원(주최자)은 memberIds에 없어도 서버가 함께 확인한다.
// 서버는 memberIds=2,3 형식을 받으므로 배열을 쉼표로 이어 보낸다. 응답은 [{ memberId, name }]이다.
export async function getParticipantConflicts({ startAt, endAt, memberIds }) {
  const params = { startAt, endAt };
  if (memberIds.length > 0) params.memberIds = memberIds.join(',');
  const response = await apiClient.get('/meetings/participant-conflicts', { params });
  const conflicts = response.data.data;
  if (!Array.isArray(conflicts)) throw new Error('참여자 일정 중복 응답 형식이 올바르지 않습니다.');
  return conflicts.map((conflict) => ({ memberId: conflict.memberId, name: conflict.name }));
}

export async function createReservation(request) {
  const response = await apiClient.post('/meetings', request);
  const meeting = response.data.data;
  if (!Number.isInteger(meeting?.meetingId)) {
    throw new Error('예약 결과를 확인하지 못했습니다. 회의 목록을 확인해 주세요.');
  }
  return meeting;
}
