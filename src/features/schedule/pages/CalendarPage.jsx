import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import CalendarToolbar from '../components/CalendarToolbar.jsx';
import MonthGrid from '../components/MonthGrid.jsx';
import {
  addMonths,
  buildMonthWeeks,
  formatMonthTitle,
  parseMonthParam,
  toDateKey,
  toMonthParam,
} from '../utils/calendar.js';
import styles from './CalendarPage.module.css';

function getCurrentMonth() {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

export default function CalendarPage() {
  // 보고 있는 달을 ?month=YYYY-MM에 둔다. 다른 화면에 갔다가 뒤로가기를 하면 같은 달로 돌아온다.
  const [searchParams, setSearchParams] = useSearchParams();
  const monthParam = searchParams.get('month');
  const visibleMonth = useMemo(() => parseMonthParam(monthParam) ?? getCurrentMonth(), [monthParam]);
  const weeks = useMemo(() => buildMonthWeeks(visibleMonth), [visibleMonth]);
  const todayKey = toDateKey(new Date());

  function moveTo(month) {
    setSearchParams({ month: toMonthParam(month) }, { replace: true });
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
      <MonthGrid weeks={weeks} todayKey={todayKey} />
    </section>
  );
}
