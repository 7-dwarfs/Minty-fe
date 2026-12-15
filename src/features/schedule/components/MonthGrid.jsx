import { WEEKDAY_LABELS } from '../utils/calendar.js';
import styles from './MonthGrid.module.css';

function dayClassName(day) {
  const classNames = [styles.day];
  if (!day.isCurrentMonth) classNames.push(styles.outsideMonth);
  if (day.isSunday) classNames.push(styles.sunday);
  return classNames.join(' ');
}

// renderDayContent: 날짜 칸 안에 그릴 내용(일정 칩 등). 칩 단계에서 넘긴다.
export default function MonthGrid({ weeks, todayKey, renderDayContent }) {
  return (
    <div className={styles.card} role="grid" aria-readonly="true">
      <div className={styles.weekdays} role="row">
        {WEEKDAY_LABELS.map((label, index) => (
          <div
            key={label}
            role="columnheader"
            className={index === 0 ? `${styles.weekday} ${styles.sunday}` : styles.weekday}
          >
            {label}
          </div>
        ))}
      </div>
      {weeks.map((week) => (
        <div key={week[0].key} className={styles.week} role="row">
          {week.map((day) => {
            const isToday = day.key === todayKey;
            return (
              <div key={day.key} className={dayClassName(day)} role="gridcell">
                <time
                  dateTime={day.key}
                  className={isToday ? `${styles.dayNumber} ${styles.today}` : styles.dayNumber}
                  aria-current={isToday ? 'date' : undefined}
                >
                  {day.date.getDate()}
                </time>
                {renderDayContent ? renderDayContent(day) : null}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
