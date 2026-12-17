import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { getCalendarMeetings } from '../api/calendarApi.js';
import useCalendarRevision from '../hooks/useCalendarRevision.js';
import { MeetingInfoPopover, MeetingListPopover } from '../components/CalendarPopovers.jsx';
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

// 날짜 칸에 바로 보여 주는 칩 수. 더 많으면 나머지를 +N으로 묶는다.
const MAX_VISIBLE_CHIPS = 2;

// 팝오버를 누른 요소 바로 아래(top)에 둔다. 카드 아래로 넘치면 바로 위(bottomEdge에서 위로)에 둔다.
// 위치는 날짜 칸 기준이다.
function getPopoverPosition(day, anchor) {
  const cellTop = anchor.closest('[role="gridcell"]').getBoundingClientRect().top;
  const anchorRect = anchor.getBoundingClientRect();
  const weekday = day.date.getDay();
  return {
    top: anchorRect.bottom - cellTop + 4,
    bottomEdge: anchorRect.top - cellTop - 4,
    align: weekday === 0 ? 'start' : weekday === 6 ? 'end' : 'center',
  };
}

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
  const revision = useCalendarRevision();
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
  }, [from, to, revision]);

  const meetingsByDate = useMemo(
    () => groupByStartDate(result.rangeKey === rangeKey ? result.meetings : []),
    [result, rangeKey],
  );

  // 열린 팝오버 하나. { kind: 'list' | 'info', dateKey, meeting?, top, align, anchor }
  const [popover, setPopover] = useState(null);
  const popoverRef = useRef(null);

  function closePopover({ restoreFocus = false } = {}) {
    if (restoreFocus && popover?.anchor?.isConnected) popover.anchor.focus({ preventScroll: true });
    setPopover(null);
  }

  // 닫기: 바깥 클릭, Esc (× 버튼은 팝오버 안에서 처리)
  useEffect(() => {
    if (!popover) return undefined;

    function handlePointerDown(event) {
      if (popoverRef.current?.contains(event.target)) return;
      // 팝오버를 연 요소를 다시 누르면 그 클릭이 닫기를 처리한다
      if (popover.anchor?.contains(event.target)) return;
      setPopover(null);
    }

    function handleKeyDown(event) {
      if (event.key !== 'Escape') return;
      if (popover.anchor?.isConnected) popover.anchor.focus({ preventScroll: true });
      setPopover(null);
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [popover]);

  function openPopover(next) {
    const isSame =
      popover &&
      popover.kind === next.kind &&
      popover.dateKey === next.dateKey &&
      popover.meeting?.meetingId === next.meeting?.meetingId;
    setPopover(isSame ? null : next);
  }

  function moveTo(month) {
    setPopover(null);
    setSearchParams({ month: toMonthParam(month) }, { replace: true });
  }

  function renderPopover(day, meetings) {
    if (!popover || popover.dateKey !== day.key) return null;
    if (popover.kind === 'list') {
      return (
        <MeetingListPopover
          ref={popoverRef}
          dateKey={day.key}
          meetings={meetings}
          top={popover.top}
          bottomEdge={popover.bottomEdge}
          align={popover.align}
          onClose={() => closePopover({ restoreFocus: true })}
          // 목록 안의 칩을 누르면 같은 자리에서 정보 팝오버로 바뀐다
          onSelectMeeting={(meeting) => setPopover({ ...popover, kind: 'info', meeting })}
        />
      );
    }
    const currentMeeting = meetings.find((meeting) => meeting.meetingId === popover.meeting.meetingId);
    if (!currentMeeting) return null;
    return (
      <MeetingInfoPopover
        key={popover.meeting.meetingId}
        ref={popoverRef}
        meeting={currentMeeting}
        top={popover.top}
        bottomEdge={popover.bottomEdge}
        align={popover.align}
        onClose={() => closePopover({ restoreFocus: true })}
      />
    );
  }

  function renderDayContent(day) {
    const meetings = meetingsByDate.get(day.key);
    if (!meetings) return null;
    const hiddenCount = meetings.length - MAX_VISIBLE_CHIPS;
    return (
      <>
        <ul className={styles.chipList}>
          {meetings.slice(0, MAX_VISIBLE_CHIPS).map((meeting) => (
            <li key={meeting.meetingId}>
              <EventChip
                meeting={meeting}
                onClick={(selected, anchor) =>
                  openPopover({ kind: 'info', dateKey: day.key, meeting: selected, anchor, ...getPopoverPosition(day, anchor) })
                }
              />
            </li>
          ))}
        </ul>
        {hiddenCount > 0 ? (
          <button
            type="button"
            className={styles.moreButton}
            aria-label={`일정 ${hiddenCount}개 더 보기`}
            aria-haspopup="dialog"
            aria-expanded={popover?.dateKey === day.key && popover.kind === 'list'}
            onClick={(event) => {
              const anchor = event.currentTarget;
              openPopover({ kind: 'list', dateKey: day.key, anchor, ...getPopoverPosition(day, anchor) });
            }}
          >
            +{hiddenCount}
          </button>
        ) : null}
        {renderPopover(day, meetings)}
      </>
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
