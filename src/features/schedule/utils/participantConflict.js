// 참여자 일정 중복(7-dwarfs/Minty-be#33). 고른 시간에 다른 회의가 있는 참여자를 예약 전에 알려 준다.

// 서버가 예약 저장 직전에 다시 확인해 겹치면 409와 함께 보내는 문구(백엔드 MeetingErrorCode.MEETING_PARTICIPANT_TIME_CONFLICT).
// 회의실 중복도 409라 오류 코드 대신 문구로 구분한다.
export const PARTICIPANT_CONFLICT_REASON = '다른 회의가 있는 참여자가 포함되어 있습니다.';

// 중복 조회가 실패했을 때. 예약은 막지 않고, 서버가 예약할 때 다시 확인한다.
export const CONFLICT_CHECK_FAILED_MESSAGE = '참여자 일정을 확인하지 못했습니다. 예약할 때 다시 확인합니다.';

// 중복을 조회할 시간. 날짜·시작·종료를 모두 골랐고, 순서가 맞고, 시작이 지금 이후일 때만 보낸다.
export function getConflictTimeRange(form, now = new Date()) {
  if (!form.date || !form.startTime || !form.endTime || form.endTime <= form.startTime) return null;
  const startAt = `${form.date}T${form.startTime}:00`;
  if (new Date(startAt) <= now) return null;
  return { startAt, endAt: `${form.date}T${form.endTime}:00` };
}

// 겹치는 회원 목록을 화면 문구로 바꾼다. 주최자(로그인 회원)는 서버가 따로 넣지 않아도 함께 확인해 돌려준다.
export function getConflictMessage(conflicts, hostId) {
  if (!conflicts || conflicts.length === 0) return undefined;
  const hostConflict = conflicts.some((conflict) => conflict.memberId === hostId);
  const names = conflicts.filter((conflict) => conflict.memberId !== hostId).map((conflict) => conflict.name);
  const messages = [];
  if (hostConflict) messages.push('내 일정과 겹치는 회의가 있습니다.');
  if (names.length > 0) messages.push(`${names.join(', ')}님은 이 시간에 다른 회의가 있습니다.`);
  return messages.join(' ');
}
