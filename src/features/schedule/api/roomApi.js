import { apiClient } from '@/shared/api/client.js';

// 로그인 사용자 소속의 회의실 목록과, 고른 시간의 예약 가능 여부를 받는다(백엔드 GET /api/meeting-rooms).
// startAt·endAt은 'YYYY-MM-DDTHH:mm:ss'이고 둘 다 보내야 한다. 소속이 없으면 빈 목록이 온다.
// 응답 항목: { id, name, capacity, available }
export async function getMeetingRooms({ startAt, endAt }) {
  const response = await apiClient.get('/meeting-rooms', { params: { startAt, endAt } });
  const rooms = response.data.data;
  if (!Array.isArray(rooms)) throw new Error('회의실 목록 응답 형식이 올바르지 않습니다.');
  return rooms;
}
