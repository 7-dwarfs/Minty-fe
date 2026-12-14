import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { getCalendarMeetings } from '../api/calendarApi.js';
import CalendarToolbar from '../components/CalendarToolbar.jsx';
import EventChip from '../components/EventChip.jsx';
import MonthGrid from '../components/MonthGrid.jsx';
import {
  addMonths,
  buildMonthWeeks,
  formatMonthTitle,
  getVisibleRange,
  parseMonthParam,
  toDateKey,
  toMonthParam,
} from '../utils/calendar.js';
import styles from './CalendarPage.module.css';

// 날짜 칸에 바로 보여 주는 칩 수. 더 많으면 +N으로 묶는다(4단계).
const MAX_VISIBLE_CHIPS = 2;

function getCurrentMonth() {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

// 시작일('YYYY-MM-DD')별로 묶고 시작 시각 순으로 정렬한다.
function groupByStartDate(meetings) {
  const groups = new Map();
  for (const meeting of meetings) {
    const key = meeting.startAt.slice(0, 10);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(meeting);
  }
  for (const list of groups.values()) {
    list.sort((a, b) => a.startAt.localeCompare(b.startAt));
  }
  return groups;
}

export default function CalendarPage() {
  // 보고 있는 달을 ?month=YYYY-MM에 둔다. 다른 화면에 갔다가 뒤로가기를 하면 같은 달로 돌아온다.
  const [searchParams, setSearchParams] = useSearchParams();
  const monthParam = searchParams.get('month');
  const visibleMonth = useMemo(() => parseMonthParam(monthParam) ?? getCurrentMonth(), [monthParam]);
  const weeks = useMemo(() => buildMonthWeeks(visibleMonth), [visibleMonth]);
  const { from, to } = getVisibleRange(weeks);
  const rangeKey = `${from}~${to}`;
  const todayKey = toDateKey(new Date());

  // 받은 결과를 기간과 함께 둔다. 달을 바꾸면 새 결과가 올 때까지 이전 달 일정을 보이지 않는다.
  const [result, setResult] = useState({ rangeKey: null, meetings: [] });

  useEffect(() => {
    let ignore = false;
    getCalendarMeetings({ from, to })
      .then((meetings) => {
        if (!ignore) setResult({ rangeKey: `${from}~${to}`, meetings });
      })
      .catch(() => {
        if (!ignore) setResult({ rangeKey: `${from}~${to}`, meetings: [] });
      });
    return () => {
      ignore = true;
    };
  }, [from, to]);

  const meetingsByDate = useMemo(
    () => groupByStartDate(result.rangeKey === rangeKey ? result.meetings : []),
    [result, rangeKey],
  );

  function moveTo(month) {
    setSearchParams({ month: toMonthParam(month) }, { replace: true });
  }

  function renderDayContent(day) {
    const meetings = meetingsByDate.get(day.key);
    if (!meetings) return null;
    return (
      <ul className={styles.chipList}>
        {meetings.slice(0, MAX_VISIBLE_CHIPS).map((meeting) => (
          <li key={meeting.meetingId}>
            <EventChip meeting={meeting} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>캘린더</h1>
        <p className={styles.description}>참석하거나 주최하는 회의를 월별로 확인하세요.</p>
      </header>
      <CalendarToolbar
        title={formatMonthTitle(visibleMonth)}
        onToday={() => moveTo(getCurrentMonth())}
        onPrev={() => moveTo(addMonths(visibleMonth, -1))}
        onNext={() => moveTo(addMonths(visibleMonth, 1))}
      />
      <MonthGrid weeks={weeks} todayKey={todayKey} renderDayContent={renderDayContent} />
    </section>
  );
}
