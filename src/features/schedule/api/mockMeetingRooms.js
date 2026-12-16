// 회의실 목록 API 연동 전까지 쓰는 임시 데이터. id·name·capacity는 백엔드 MeetingRoom과 같은 이름이다.
// available은 예약 가능(true)·사용 중(false) 표시용이며, 백엔드 회의실 목록 API를 만들 때 맞춘다.
// 연동하면 이 파일을 지운다.
export const mockMeetingRooms = [
  { id: 1, name: '본사 4층 소회의실', capacity: 6, available: true },
  { id: 2, name: '본사 4층 대회의실', capacity: 12, available: false },
  { id: 3, name: '본사 5층 소회의실', capacity: 4, available: true },
  { id: 4, name: '본사 5층 중회의실', capacity: 8, available: true },
  { id: 5, name: '본사 6층 세미나실', capacity: 20, available: false },
];
