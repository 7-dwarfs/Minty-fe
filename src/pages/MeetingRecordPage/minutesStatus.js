export function isMinutesInProgress(status) {
  return status === 'PENDING' || status === 'PROCESSING'
}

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
