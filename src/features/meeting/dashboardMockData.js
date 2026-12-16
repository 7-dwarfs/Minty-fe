// 홈 대시보드 목업 데이터 (F-003-005)
// Figma 1920×1080 기준 화면: 날짜 고정 2026-12-07. 필터 건수와 제목의 일정 건수는 페이지에서 카드·일정 목업으로 계산한다.

export const DASHBOARD_DATE = {
  year: 2026,
  month: 11, // 0-based: December
  day: 7,
  key: '2026-12-07',
};

// 필터 탭. 건수 표기는 카드 목업에서 계산하므로 라벨에 숫자를 넣지 않는다.
export const DASHBOARD_FILTERS = [
  { key: 'all', label: '전체', selected: true },
  { key: 'recording', label: '진행 중', selected: false },
  { key: 'scheduled', label: '예정됨', selected: false },
  { key: 'ended', label: '종료된 회의', selected: false },
];

export const DASHBOARD_AGENDA = [
  {
    id: 'agenda-1',
    title: '고객 온보딩 퍼널 개선 회의',
    time: '14:00 - 15:00',
    dotColor: 'mint', // EventDot 색: 첫 번째 일정은 민트 점
    titleBold: true,
  },
  {
    id: 'agenda-2',
    title: '월간 CS 지표 리뷰',
    time: '16:30 - 17:30',
    dotColor: 'gray', // EventDot 색: 두 번째 일정은 회색 점
    titleBold: false,
  },
];

export const DASHBOARD_CARDS = [
  {
    id: 'card-1',
    type: 'meeting',
    status: 'recording',
    time: '14:00 - 15:00',
    title: '고객 온보딩 퍼널 개선 회의',
    location: '온라인 회의실 A',
    attendees: '김서연, 박도현, 이준호, 최유진',
    footerText: '호스트 화면 송출 중',
    footerIcon: 'broadcast',
    buttonLabel: '회의실 입장',
    buttonVariant: 'live',
    strongBorder: true,
  },
  {
    id: 'card-2',
    type: 'meeting',
    status: 'scheduled',
    time: '16:30 - 17:30',
    title: '월간 CS 지표 리뷰',
    location: '제2회의실',
    attendees: '정민수, 김서연, 최유진',
    footerText: '시작 시간에 맞춰 입장해 주세요',
    footerIcon: 'clock-countdown',
    buttonLabel: '일정 상세',
    buttonVariant: 'secondary',
    strongBorder: false,
  },
  {
    id: 'card-3',
    type: 'minutes',
    status: 'published',
    date: '2026.12.04',
    title: '주간 디자인 시스템 싱크',
    summary: '1차 출시 컴포넌트 4종과 다크 모드 컬러 토큰 규칙을 확정하고, 가입·PDF 내보내기·채팅 로그 정책과 담당자별 실행 과제 3건을 정했습니다.',
    footerText: 'PDF 다운로드 가능',
    footerIcon: 'file-pdf',
    buttonLabel: '회의록 열람',
    buttonVariant: 'secondary',
    showPdf: true,
  },
  {
    id: 'card-4',
    type: 'minutes',
    status: 'edited',
    date: '2026.12.02',
    title: 'Q4 결제 모듈 개편 킥오프',
    summary: '결제 모듈을 PG 이중화 구조로 개편하고 1차 범위를 카드·간편결제로 확정했습니다. 정산 API 전환 일정과 QA 기준, 담당자별 실행 과제 6건을 정했습니다.',
    footerText: '수정됨 (김서연)',
    footerIcon: 'note-pencil',
    buttonLabel: '회의록 열람',
    buttonVariant: 'secondary',
    showPdf: false,
  },
];

// 미니 달력 일정 점이 있는 날짜 (Figma 1920 PNG 기준: 딥 민트 점, 7일은 오늘 원형 표시만 있다)
export const EVENT_DATES = new Set([
  '2026-12-02',
  '2026-12-04',
  '2026-12-10',
  '2026-12-15',
  '2026-12-18',
  '2026-12-23',
]);
