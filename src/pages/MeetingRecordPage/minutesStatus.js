// 회의록 요약 상태(minutes.status): PENDING 요약 대기, PROCESSING 요약 중, COMPLETED 요약·저장 완료, FAILED 실패
export function isMinutesInProgress(status) {
  return status === 'PENDING' || status === 'PROCESSING'
}

// 화면 종류는 회의 상태를 먼저 보고, 끝난 회의는 회의록 상태로 나눈다.
export function getRecordView(record) {
  const meetingStatus = record.meeting.status
  if (meetingStatus === 'SCHEDULED') return 'scheduled'
  if (meetingStatus === 'IN_PROGRESS') return 'inProgress'
  switch (record.minutes?.status) {
    case 'PENDING': return 'pending'
    case 'PROCESSING': return 'processing'
    case 'COMPLETED': return 'completed'
    case 'FAILED': return 'failed'
    default: return 'empty'
  }
}
