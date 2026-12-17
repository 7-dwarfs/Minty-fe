// 알림 API 연동(#9) 전까지 쓰는 예시 알림. BE NotificationResponse와 같은 모양이다.
// 시간은 지금을 기준으로 만들어 「방금 전」 「어제」 묶음이 늘 보이게 한다. 문구는 BE가 만드는 문구를 따른다.
function minutesAgo(minutes) {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

function daysAgoAt(days, hours, minutes) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

export function createMockNotifications() {
  return [
    { notificationId: 7, meetingId: 21, type: 'MEETING_STARTED', message: '고객 온보딩 퍼널 개선 회의가 시작되었습니다.', readAt: null, createdAt: minutesAgo(0) },
    { notificationId: 6, meetingId: 22, type: 'MEETING_INVITED', message: '김서연님이 월간 CS 지표 리뷰 회의에 초대했습니다.', readAt: null, createdAt: minutesAgo(60) },
    { notificationId: 5, meetingId: 25, type: 'MINUTES_PUBLISHED', message: '주간 디자인 시스템 싱크 AI 회의록이 배포되었습니다.', readAt: null, createdAt: minutesAgo(120) },
    { notificationId: 4, meetingId: 26, type: 'MEETING_CANCELED', message: "'신규 기능 기획 리뷰' 회의가 취소되었습니다.", readAt: daysAgoAt(1, 16, 30), createdAt: daysAgoAt(1, 16, 20) },
    { notificationId: 3, meetingId: 21, type: 'MINUTES_CREATED', message: '고객 인터뷰 정리 AI 회의록이 생성되었습니다.', readAt: daysAgoAt(1, 12, 0), createdAt: daysAgoAt(1, 11, 30) },
    { notificationId: 2, meetingId: 22, type: 'MEETING_UPDATED', message: "'분기 OKR 점검' 회의가 수정되었습니다.", readAt: daysAgoAt(1, 9, 30), createdAt: daysAgoAt(1, 9, 10) },
  ];
}
