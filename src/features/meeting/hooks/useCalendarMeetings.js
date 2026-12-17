import { useEffect, useState } from 'react';
import { getCalendarMeetings } from '@/features/schedule/api/calendarApi.js';
import useCalendarRevision from '@/features/schedule/hooks/useCalendarRevision.js';

// 캘린더 기능(F-002-002)의 일정 조회 함수로 기간(from~to, 'YYYY-MM-DD')의 내 회의를 받는다.
// 캘린더 함수가 백엔드 캘린더 API(GET /api/meetings/calendar)로 바뀌면 이 훅도 그대로 실제 일정을 받는다.
// 기간을 바꾸면 새 결과가 올 때까지 이전 기간 일정을 보이지 않는다(loading).
export default function useCalendarMeetings(from, to) {
  const revision = useCalendarRevision();
  const rangeKey = `${from}~${to}`;
  const [result, setResult] = useState({ rangeKey: null, meetings: [], failed: false });

  useEffect(() => {
    let ignore = false;
    getCalendarMeetings({ from, to })
      .then((meetings) => {
        if (!ignore) setResult({ rangeKey: `${from}~${to}`, meetings: Array.isArray(meetings) ? meetings : [], failed: false });
      })
      .catch(() => {
        if (!ignore) setResult({ rangeKey: `${from}~${to}`, meetings: [], failed: true });
      });
    return () => {
      ignore = true;
    };
  }, [from, to, revision]);

  if (result.rangeKey !== rangeKey) return { meetings: [], status: 'loading' };
  return { meetings: result.meetings, status: result.failed ? 'error' : 'success' };
}
