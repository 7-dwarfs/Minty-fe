const participants = [
  { participantId: 10, name: '홍길동', role: 'HOST', joinedAt: '2026-12-15T13:58:00' },
  { participantId: 11, name: '김철수', role: 'ATTENDEE', joinedAt: '2026-12-15T13:59:00' },
  { participantId: 12, name: '이영희', role: 'ATTENDEE', joinedAt: '2026-12-15T14:00:00' },
  { participantId: 13, name: '박민수', role: 'ATTENDEE', joinedAt: '2026-12-15T14:00:00' },
]

const meeting = {
  meetingId: 1,
  title: '주간 서비스 기획 회의',
  status: 'ENDED',
  startAt: '2026-12-15T14:00:00',
  endAt: '2026-12-15T15:00:00',
  roomName: '본사 4층 중회의실',
  location: null,
  agenda: '출시 준비 상황 공유 및 다음 주 실행 과제 확정',
  host: { participantId: 10, name: '홍길동' },
  participants,
}

const transcript = {
  status: 'DONE',
  segments: [
    '오늘은 서비스 출시 준비 상황을 공유하고 다음 주 실행 과제를 정하겠습니다.',
    '회의 예약 화면의 기본 흐름을 완성했습니다. 이번 주에 사용성을 점검하겠습니다.',
    '실행 과제에는 담당자와 기한을 함께 표시하겠습니다.',
  ].map((content, index) => ({
    segmentId: index + 101,
    recordingId: 21,
    startMs: index * 62000,
    endMs: index * 62000 + 5200,
    content,
  })),
}

const text = (value) => ({ type: 'text', text: value })
const paragraph = (value) => ({ type: 'paragraph', content: [text(value)] })
const heading = (value) => ({ type: 'heading', attrs: { level: 2 }, content: [text(value)] })
const bullets = (items) => ({
  type: 'bulletList',
  content: items.map((item) => ({ type: 'listItem', content: [paragraph(item)] })),
})
const cell = (type, value) => ({ type, content: [paragraph(value)] })
const row = (type, values) => ({ type: 'tableRow', content: values.map((value) => cell(type, value)) })

const minutesContent = {
  type: 'doc',
  content: [
    heading('1. 회의 핵심 요약'),
    paragraph('서비스 첫 출시를 앞두고 회의 예약과 AI 회의록 열람을 우선 제공하기로 했습니다.'),
    heading('2. 주요 결정 사항'),
    bullets([
      '첫 출시 범위는 회의 예약과 AI 회의록 열람으로 확정합니다.',
      '실행 과제에 담당자와 기한을 표시하고 다음 회의에서 진행 상황을 확인합니다.',
    ]),
    heading('3. 실행 과제 (Action Items)'),
    {
      type: 'table',
      content: [
        row('tableHeader', ['과제 내용', '담당자', '기한']),
        row('tableCell', ['회의 예약 화면 사용성 점검 결과 정리', '김철수', '12.18']),
        row('tableCell', ['회의록 안내 문구 검토', '이영희', '-']),
      ],
    },
  ],
}

const completedMinutes = {
  status: 'COMPLETED',
  content: minutesContent,
  version: 3,
  lastEditor: { participantId: 11, name: '김철수' },
  updatedAt: '2026-12-16T09:30:00',
  failedAt: null,
  publishedAt: null,
  publishedBy: null,
}

const emptyMinutes = {
  content: null, version: null, lastEditor: null, updatedAt: null, failedAt: null, publishedAt: null, publishedBy: null,
}

function buildMinutesView(id) {
  const minutesView = { meeting: { ...meeting, meetingId: id }, transcript, minutes: completedMinutes }
  if (id === 2) {
    minutesView.transcript = { status: 'PROCESSING', segments: null }
    minutesView.minutes = { ...emptyMinutes, status: 'PROCESSING' }
  }
  if (id === 3) {
    minutesView.minutes = { ...emptyMinutes, status: 'FAILED', failedAt: '2026-12-15T15:42:00', updatedAt: '2026-12-15T15:42:00' }
  }
  if (id === 4) minutesView.minutes = { ...emptyMinutes, status: 'PENDING' }
  if (id === 5) {
    minutesView.meeting = { ...minutesView.meeting, status: 'SCHEDULED', startAt: '2026-12-25T16:30:00', endAt: '2026-12-25T17:30:00' }
    minutesView.transcript = { status: null, segments: null }
    minutesView.minutes = { ...emptyMinutes, status: null }
  }
  if (id === 6) {
    minutesView.meeting = { ...minutesView.meeting, status: 'IN_PROGRESS' }
    minutesView.transcript = { status: null, segments: null }
    minutesView.minutes = { ...emptyMinutes, status: null }
  }
  if (id === 7) minutesView.minutes = { ...completedMinutes, publishedAt: '2026-12-16T10:00:00', publishedBy: { ...meeting.host } }
  const viewer = participants.find((participant) => participant.participantId === meeting.host.participantId)
  const canEdit = minutesView.minutes.status === 'COMPLETED' && !minutesView.minutes.publishedAt
  minutesView.viewer = { participantId: viewer.participantId, name: viewer.name, canEdit, canPublish: canEdit && viewer.role === 'HOST' }
  return minutesView
}

function waitForMock(signal) {
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer)
      reject(new DOMException('요청이 취소되었습니다', 'AbortError'))
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort)
      resolve()
    }, 400)
    if (signal?.aborted) abort()
    else signal?.addEventListener('abort', abort, { once: true })
  })
}

export async function getMeetingMinutesMock(meetingId, { signal } = {}) {
  await waitForMock(signal)
  if (String(meetingId) === '403') {
    throw { status: 403, code: 'MEETING_ACCESS_DENIED', message: '이 회의의 기록을 볼 권한이 없습니다' }
  }
  if (!['1', '2', '3', '4', '5', '6', '7'].includes(String(meetingId))) {
    throw { status: 404, code: 'MEETING_NOT_FOUND', message: '회의를 찾을 수 없습니다' }
  }
  return structuredClone(buildMinutesView(Number(meetingId)))
}
