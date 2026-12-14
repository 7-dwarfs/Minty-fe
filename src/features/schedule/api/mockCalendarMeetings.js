// BE 캘린더 API(7-dwarfs/Minty-be#89, GET /api/meetings/calendar) 연동 전까지 쓰는 임시 데이터.
// 응답 data 배열과 같은 모양이다. 연동하면 이 파일을 지운다.
// 내용은 Figma 「캘린더 페이지」(2026년 12월)를 옮겼고, 10일은 +N 확인용으로 4개다.

function meeting(meetingId, title, date, start, end, extra) {
  return {
    meetingId,
    title,
    startAt: `${date}T${start}:00`,
    endAt: `${date}T${end}:00`,
    eventColor: 'GRAY',
    role: 'ATTENDEE',
    status: 'SCHEDULED',
    meetingRoomName: null,
    location: null,
    hostName: '김서연',
    ...extra,
  };
}

export const mockCalendarMeetings = [
  meeting(1, 'Q4 결제 모듈 개편 킥오프', '2026-12-02', '10:00', '11:00', {
    eventColor: 'MINT', role: 'HOST', status: 'ENDED', meetingRoomName: '3층 대회의실',
  }),
  meeting(2, '주간 디자인 시스템 싱크', '2026-12-04', '14:00', '15:00', {
    eventColor: 'SKY', status: 'ENDED', meetingRoomName: '2층 소회의실 A', hostName: '박지민',
  }),
  meeting(3, '고객 온보딩 퍼널 개선 회의', '2026-12-07', '10:00', '11:30', {
    eventColor: 'PINK', status: 'ENDED', location: '강남역 스터디카페', hostName: '이도윤',
  }),
  meeting(4, '월간 CS 지표 리뷰', '2026-12-07', '15:00', '16:00', {
    eventColor: 'AMBER', status: 'ENDED', meetingRoomName: '3층 대회의실', hostName: '최하늘',
  }),
  meeting(5, '신규 기능 기획 리뷰', '2026-12-10', '10:00', '11:00', {
    eventColor: 'MINT', role: 'HOST', status: 'ENDED', meetingRoomName: '3층 대회의실',
  }),
  meeting(6, '디자인 QA 미팅', '2026-12-10', '14:00', '15:00', {
    eventColor: 'PURPLE', status: 'ENDED', meetingRoomName: '2층 소회의실 B', hostName: '박지민',
  }),
  meeting(7, '백엔드 API 명세 리뷰', '2026-12-10', '15:30', '16:30', {
    eventColor: 'AMBER', status: 'ENDED', meetingRoomName: '2층 소회의실 A', hostName: '정우진',
  }),
  meeting(8, '마케팅 캠페인 회고', '2026-12-10', '17:00', '18:00', {
    status: 'ENDED', location: '성수동 공유오피스', hostName: '한소희',
  }),
  meeting(9, '주간 디자인 시스템 싱크', '2026-12-11', '14:00', '15:00', {
    eventColor: 'SKY', status: 'ENDED', meetingRoomName: '2층 소회의실 A', hostName: '박지민',
  }),
  meeting(10, '스프린트 회고', '2026-12-15', '16:00', '17:00', {
    eventColor: 'MINT', role: 'HOST', meetingRoomName: '3층 대회의실',
  }),
  meeting(11, '주간 디자인 시스템 싱크', '2026-12-18', '14:00', '15:00', {
    eventColor: 'SKY', meetingRoomName: '2층 소회의실 A', hostName: '박지민',
  }),
  meeting(12, '연말 성과 공유', '2026-12-22', '11:00', '12:00', {
    meetingRoomName: '1층 라운지', hostName: '최하늘',
  }),
  // 마지막 주 확인용: 일요일 칸(왼쪽 정렬)·+N, 진행 중 상태·외부 장소, 다음 달 토요일 칸(오른쪽 정렬)
  meeting(13, '연간 회고 준비 회의', '2026-12-27', '10:00', '11:00', {
    eventColor: 'MINT', role: 'HOST', meetingRoomName: '3층 대회의실',
  }),
  meeting(14, '신년 로드맵 초안 검토', '2026-12-27', '13:00', '14:30', {
    eventColor: 'PURPLE', meetingRoomName: '2층 소회의실 B', hostName: '박지민',
  }),
  meeting(15, '파트너사 정기 미팅', '2026-12-27', '16:00', '17:00', {
    eventColor: 'PINK', location: '판교 테크노밸리 파트너사 본사 5층 회의실', hostName: '이도윤',
  }),
  meeting(16, '배포 점검 회의', '2026-12-30', '09:00', '23:00', {
    eventColor: 'AMBER', status: 'IN_PROGRESS', location: '성수동 공유오피스', hostName: '정우진',
  }),
  meeting(17, '신년 킥오프', '2027-01-02', '10:00', '11:00', {
    eventColor: 'SKY', role: 'HOST', meetingRoomName: '1층 라운지',
  }),
];
