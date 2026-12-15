import { mockCalendarMeetings } from './mockCalendarMeetings.js';

// 기간(from~to, 'YYYY-MM-DD')에 걸친 내 회의 목록을 받는다.
// 지금은 임시 데이터를 돌려준다. BE 캘린더 API(7-dwarfs/Minty-be#89)가 병합되면 아래로 바꾼다.
//   const response = await apiClient.get('/meetings/calendar', { params: { from, to } });
//   return response.data.data;
export async function getCalendarMeetings({ from, to }) {
  return mockCalendarMeetings.filter((meeting) => {
    const startDate = meeting.startAt.slice(0, 10);
    const endDate = meeting.endAt.slice(0, 10);
    return startDate <= to && endDate >= from;
  });
}
