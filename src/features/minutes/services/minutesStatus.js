export function isMinutesInProgress(status) {
  return status === 'PENDING' || status === 'PROCESSING'
}

export function getMinutesView(minutesView) {
  const meetingStatus = minutesView.meeting.status
  if (meetingStatus === 'SCHEDULED') return 'scheduled'
  if (meetingStatus === 'IN_PROGRESS') return 'inProgress'
  switch (minutesView.minutes?.status) {
    case 'PENDING': return 'pending'
    case 'PROCESSING': return 'processing'
    case 'COMPLETED': return 'completed'
    case 'FAILED': return 'failed'
    default: return 'empty'
  }
}
