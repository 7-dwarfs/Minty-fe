const participants = [
  { participantId: 10, name: '홍길동', role: 'HOST', joinedAt: '2026-12-15T13:58:00' },
  { participantId: 11, name: '김철수', role: 'ATTENDEE', joinedAt: '2026-12-15T13:59:00' },
  { participantId: 12, name: '이영희', role: 'ATTENDEE', joinedAt: '2026-12-15T14:00:00' },
  { participantId: 13, name: '박민수', role: 'ATTENDEE', joinedAt: '2026-12-15T14:00:00' },
]

const meeting = {
  meetingId: 1,
  title: '주간 서비스 기획 회의',
  meetingType: 'OFFLINE',
  status: 'ENDED',
  startAt: '2026-12-15T14:00:00',
  endAt: '2026-12-15T15:00:00',
  roomName: '본사 4층 중회의실',
  location: null,
  agenda: '출시 준비 상황 공유 및 다음 주 실행 과제 확정',
  host: { participantId: 10, name: '홍길동' },
  participants,
}

const contents = [
  '오늘은 서비스 출시 준비 상황을 공유하고 다음 주 실행 과제를 정하겠습니다.',
  '회의 예약 화면의 기본 흐름을 완성했습니다. 이번 주에 사용성을 점검하겠습니다.',
  '회의록은 핵심 요약, 결정 사항, 실행 과제 순서로 제공하면 좋겠습니다.',
  '실행 과제에는 담당자와 기한을 함께 표시하겠습니다.',
  '첫 출시는 회의 예약과 AI 회의록 열람에 집중하는 것으로 정하겠습니다.',
  '사용성 점검 결과를 금요일까지 정리하겠습니다.',
  '저는 회의록 안내 문구를 검토하겠습니다. 기한은 점검 후에 정하겠습니다.',
  '결정 사항을 반영하고 다음 회의에서 진행 상황을 확인하겠습니다.',
]

const transcript = {
  status: 'DONE',
  segments: contents.map((content, index) => {
    const speaker = participants[index % participants.length]
    return {
      segmentId: index + 1,
      recordingId: 1,
      speakerParticipantId: speaker.participantId,
      speakerName: speaker.name,
      startMs: index * 62000,
      endMs: index * 62000 + 5200,
      content,
    }
  }),
}

const minutes = {
  status: 'DONE',
  summary: '서비스 첫 출시를 앞두고 회의 예약과 AI 회의록 열람을 우선 제공하기로 했습니다. 회의록은 핵심 요약, 주요 결정 사항, 실행 과제로 구성하며, 이번 주 사용성 점검 결과를 바탕으로 안내 문구와 화면을 개선합니다.',
  decisions: [
    { decisionId: 1, content: '첫 출시 범위는 회의 예약과 AI 회의록 열람으로 확정합니다.', sortOrder: 1 },
    { decisionId: 2, content: '회의록은 핵심 요약, 주요 결정 사항, 실행 과제 순서로 제공합니다.', sortOrder: 2 },
    { decisionId: 3, content: '실행 과제에 담당자와 기한을 표시하고 다음 회의에서 진행 상황을 확인합니다.', sortOrder: 3 },
  ],
  actionItems: [
    { actionItemId: 1, content: '회의 예약 화면 사용성 점검 결과 정리', assigneeParticipantId: 11, assigneeName: '김철수', dueDate: '2026-12-18', sortOrder: 1 },
    { actionItemId: 2, content: '회의록 안내 문구 검토', assigneeParticipantId: 12, assigneeName: '이영희', dueDate: null, sortOrder: 2 },
    { actionItemId: 3, content: '출시 전 전체 흐름 최종 점검', assigneeParticipantId: null, assigneeName: null, dueDate: '2026-12-20', sortOrder: 3 },
  ],
  version: 3,
  lastEditor: { participantId: 11, name: '김철수' },
  updatedAt: '2026-12-16T09:30:00',
}

const emptyMinutes = {
  summary: null, decisions: null, actionItems: null,
  version: null, lastEditor: null, updatedAt: null,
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

export async function getMeetingRecordMock(meetingId, { signal } = {}) {
  await waitForMock(signal)
  if (String(meetingId) === '403') {
    throw { status: 403, code: 'MEETING_ACCESS_DENIED', message: '이 회의의 기록을 볼 권한이 없습니다' }
  }
  if (!['1', '2', '3'].includes(String(meetingId))) {
    throw { status: 404, code: 'MEETING_NOT_FOUND', message: '회의를 찾을 수 없습니다' }
  }
  const record = { meeting: { ...meeting, meetingId: Number(meetingId) }, transcript, minutes }
  if (String(meetingId) === '2') {
    record.transcript = { status: 'PROCESSING', segments: null }
    record.minutes = { ...emptyMinutes, status: 'GENERATING' }
  }
  if (String(meetingId) === '3') {
    record.minutes = { ...emptyMinutes, status: 'FAILED' }
  }
  return structuredClone(record)
}
