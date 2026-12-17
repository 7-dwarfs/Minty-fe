import { apiClient } from '@/shared/api';

// 기간(from~to, 'YYYY-MM-DD')에 걸친 내 회의 목록을 받는다(BE GET /api/meetings/calendar, Minty-be#159).
// 서버가 로그인 회원이 주최하거나 참석하는 회의 중 취소되지 않은 것을 시작 시각 순으로 돌려준다.
// 응답: { status, data: [{ meetingId, title, startAt, endAt, eventColor, role, status, meetingRoomName, location, hostName }], message }
export async function getCalendarMeetings({ from, to }) {
  const response = await apiClient.get('/meetings/calendar', { params: { from, to } });
  const meetings = response.data?.data;
  // 프록시 설정이 틀려 HTML을 받는 경우 등 배열이 아니면 화면이 깨지지 않게 오류로 바꾼다.
  if (!Array.isArray(meetings)) {
    throw Object.assign(new Error('서버 응답을 읽지 못했습니다.'), {
      status: response.status,
      code: 'INVALID_RESPONSE',
    });
  }
  return meetings;
}
