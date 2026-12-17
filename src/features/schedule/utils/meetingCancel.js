export function canCancelMeeting(meeting, currentUserId) {
  return Number.isInteger(currentUserId)
    && currentUserId === meeting.hostId
    && ['SCHEDULED', 'IN_PROGRESS'].includes(meeting.status);
}

export function getMeetingCancelError(error) {
  const status = error?.status ?? error?.response?.status;
  if (status === 401) return '로그인이 만료되었습니다. 다시 로그인한 뒤 시도해 주세요.';
  if (status === 403) return '주최자만 회의를 취소할 수 있습니다.';
  if (status === 404) return '회의를 찾을 수 없습니다. 상세 페이지를 다시 확인해 주세요.';
  if (status === 409) return error?.response?.data?.data?.reason || '이미 종료되었거나 취소된 회의입니다. 상세 페이지를 다시 확인해 주세요.';
  return '회의를 취소하지 못했습니다. 잠시 후 다시 시도해 주세요.';
}
