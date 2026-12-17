import { apiClient } from '@/shared/api';
import { invalidateCalendarMeetings } from '../utils/calendarRefresh.js';

// 초대 응답 성공 뒤 표시 중인 일정 목록을 다시 조회한다.
export async function respondToInvitation(meetingId, status) {
  if (!['ACCEPTED', 'DECLINED'].includes(status)) throw new Error('올바른 초대 응답이 아닙니다.');
  await apiClient.patch(`/meetings/${meetingId}/invitation`, { status });
  invalidateCalendarMeetings();
}
