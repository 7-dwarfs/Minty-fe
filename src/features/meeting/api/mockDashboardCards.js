// VITE_USE_MOCK이 'true'일 때 쓰는 회의 카드 예시. 서버처럼 시작 시각 순으로 둔다.
// 회의 상태 3가지, 요약 상태 4가지와 null, 회의록 필드가 null인 경우를 모두 담았다.
const MOCK_CARDS = [
  {
    meetingId: 201,
    title: '분기 기획 회의',
    meetingStatus: 'ENDED',
    startAt: '2026-12-01T10:00:00',
    endAt: '2026-12-01T11:00:00',
    place: '회의실 B',
    participants: ['김서연', '이민준', '박지우'],
    minutesStatus: 'COMPLETED',
    oneLineSummary: '1분기 출시 범위를 회의 기록과 회의록 기능으로 확정했습니다.',
    publishedAt: '2026-12-01T15:20:00',
    lastEditorName: '김서연',
  },
  {
    meetingId: 202,
    title: '디자인 시스템 점검',
    meetingStatus: 'ENDED',
    startAt: '2026-12-02T14:00:00',
    endAt: '2026-12-02T15:00:00',
    place: null,
    participants: ['최하은', '정도윤'],
    minutesStatus: 'PROCESSING',
    oneLineSummary: null,
    publishedAt: null,
    lastEditorName: null,
  },
  {
    meetingId: 203,
    title: 'API 명세 맞추기',
    meetingStatus: 'ENDED',
    startAt: '2026-12-03T16:00:00',
    endAt: '2026-12-03T17:00:00',
    place: '회의실 A',
    participants: ['이민준', '정도윤'],
    minutesStatus: 'PENDING',
    oneLineSummary: null,
    publishedAt: null,
    lastEditorName: null,
  },
  {
    meetingId: 204,
    title: '배포 회고',
    meetingStatus: 'ENDED',
    startAt: '2026-12-04T10:00:00',
    endAt: '2026-12-04T10:30:00',
    place: '온라인',
    participants: ['박지우'],
    minutesStatus: 'FAILED',
    oneLineSummary: null,
    publishedAt: null,
    lastEditorName: null,
  },
  {
    meetingId: 205,
    title: '고객 인터뷰 정리',
    meetingStatus: 'ENDED',
    startAt: '2026-12-05T09:00:00',
    endAt: '2026-12-05T09:40:00',
    place: null,
    participants: [],
    minutesStatus: null,
    oneLineSummary: null,
    publishedAt: null,
    lastEditorName: null,
  },
  {
    meetingId: 206,
    title: '주간 개발 회의',
    meetingStatus: 'IN_PROGRESS',
    startAt: '2026-12-16T14:00:00',
    endAt: '2026-12-16T15:00:00',
    place: '회의실 A',
    participants: ['김서연', '이민준', '박지우', '최하은', '정도윤'],
    minutesStatus: null,
    oneLineSummary: null,
    publishedAt: null,
    lastEditorName: null,
  },
  {
    meetingId: 207,
    title: '스프린트 계획',
    meetingStatus: 'SCHEDULED',
    startAt: '2026-12-17T09:30:00',
    endAt: '2026-12-17T10:30:00',
    place: null,
    participants: ['정도윤', '김서연'],
    minutesStatus: null,
    oneLineSummary: null,
    publishedAt: null,
    lastEditorName: null,
  },
];

const MOCK_DELAY_MS = 300;

export function getDashboardCardsMock({ signal } = {}) {
  return new Promise((resolve, reject) => {
    const abortError = () => new DOMException('요청이 취소되었습니다.', 'AbortError');
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    const timer = setTimeout(() => {
      resolve(MOCK_CARDS.map((card) => ({ ...card, participants: [...card.participants] })));
    }, MOCK_DELAY_MS);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(abortError());
    }, { once: true });
  });
}
