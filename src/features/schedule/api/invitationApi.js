import { apiClient } from '@/shared/api';
import { invalidateCalendarMeetings } from '../utils/calendarRefresh.js';

// 향후 초대 응답 UI에서 사용한다. 성공한 뒤에만 표시 중인 일정을 다시 조회한다.
export async function respondToInvitation(meetingId, status) {
  if (!['ACCEPTED', 'DECLINED'].includes(status)) throw new Error('올바른 초대 응답이 아닙니다.');
  await apiClient.patch(`/meetings/${meetingId}/invitation`, { status });
  invalidateCalendarMeetings();
}
