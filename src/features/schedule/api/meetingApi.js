import { apiClient } from '@/shared/api/client.js';

// 회의 상세를 받는다(백엔드 GET /api/meetings/{meetingId}, Minty-be#139).
// 주최자와 초대에 응답 대기·수락한 참여자만 볼 수 있고, 아니면 403, 없는 회의는 404다.
export async function getMeetingDetail(meetingId) {
  const response = await apiClient.get(`/meetings/${meetingId}`);
  const meeting = response.data.data;
  if (!Number.isInteger(meeting?.meetingId) || !Array.isArray(meeting.participants)) {
    throw new Error('회의 상세 응답 형식이 올바르지 않습니다.');
  }
  return meeting;
}

// 취소는 행을 지우지 않고 CANCELED 상태로 바꾼다. 성공 응답은 본문 없는 204다.
export async function cancelMeeting(meetingId) {
  await apiClient.delete(`/meetings/${meetingId}`);
}
