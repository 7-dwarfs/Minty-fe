import { mockMeetingRooms } from './mockMeetingRooms.js';

// 회의실 목록과 각 회의실의 예약 가능 여부를 받는다.
// 지금은 임시 데이터를 돌려준다. 회의 예약 API를 붙이는 이슈(#11)에서 실제 요청으로 바꾼다.
export async function getMeetingRooms() {
  return mockMeetingRooms;
}
