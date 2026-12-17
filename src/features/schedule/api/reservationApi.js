import { apiClient } from '@/shared/api/client.js';

export async function getReservationHost() {
  const response = await apiClient.get('/users/me');
  const member = response.data.data;
  if (!Number.isInteger(member?.id) || !member.name) {
    throw new Error('로그인 사용자 정보를 확인하지 못했습니다.');
  }
  return { id: member.id, name: member.name };
}

export async function createReservation(request) {
  const response = await apiClient.post('/meetings', request);
  const meeting = response.data.data;
  if (!Number.isInteger(meeting?.meetingId)) {
    throw new Error('예약 결과를 확인하지 못했습니다. 회의 목록을 확인해 주세요.');
  }
  return meeting;
}
