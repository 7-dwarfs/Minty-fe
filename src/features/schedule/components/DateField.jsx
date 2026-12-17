import { useEffect, useRef, useState } from 'react';
import { DayPicker } from 'react-day-picker';
import { ko } from 'react-day-picker/locale';
import Icon from '@/shared/components/Icon';
import { formatDateLabel } from '../utils/reservation.js';
import styles from './DateField.module.css';

// react-day-picker 각 부분에 붙일 클래스. 라이브러리 기본 CSS는 쓰지 않고 토큰으로 직접 그린다.
const CALENDAR_CLASS_NAMES = {
  root: styles.calendar,
  months: styles.months,
  month: styles.month,
  month_caption: styles.caption,
  caption_label: styles.captionLabel,
  nav: styles.nav,
  button_previous: styles.navButton,
  button_next: styles.navButton,
  month_grid: styles.grid,
  weekdays: styles.weekdays,
  weekday: styles.weekday,
  week: styles.week,
  day: styles.day,
  day_button: styles.dayButton,
  today: styles.today,
  selected: styles.selected,
  outside: styles.outside,
  disabled: styles.disabled,
};

const CALENDAR_FORMATTERS = {
  formatCaption: (month) => `${month.getFullYear()}년 ${month.getMonth() + 1}월`,
};

function CalendarChevron({ orientation }) {
  return <Icon name={orientation === 'left' ? 'chevron_left' : 'chevron_right'} size={20} />;
}

function toDate(value) {
  if (!value) return undefined;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function toValue(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// 회의 날짜 입력(Figma Date Input). 공통 컴포넌트가 아니라 회의 예약 화면에서만 쓴다(카탈로그 5절).
// 보이는 글자는 「2026년 12월 10일 (목)」 형식이고, 누르면 칸 아래에 달력(react-day-picker)이 열린다.
// value·onChange는 'YYYY-MM-DD' 문자열이다. 오늘 이전 날짜는 고를 수 없고, 이번 달보다 앞 달로는 넘어가지 않는다(#12 입력 검증).
export default function DateField({ value, onChange, label = '날짜', fullWidth = false }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const selected = toDate(value);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // 달력 바깥을 누르면 닫는다.
  useEffect(() => {
    if (!open) return undefined;
    function handlePointerDown(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleKeyDown(event) {
    if (open && event.key === 'Escape') {
      // 수정 모달 안에서는 달력만 닫고, 바깥 dialog의 기본 Esc 닫기는 막는다.
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }

  function handleSelect(date) {
    onChange(toValue(date));
    close();
  }

  return (
    <div ref={rootRef} className={[styles.root, fullWidth && styles.fullWidth].filter(Boolean).join(' ')} onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.field}
        aria-label={value ? `${label}, ${formatDateLabel(value)}` : `${label} 선택`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((previous) => !previous)}
      >
        <span className={styles.icon}>
          <Icon name="calendar_today" size={20} />
        </span>
        <span className={value ? styles.value : styles.placeholder}>{value ? formatDateLabel(value) : '날짜 선택'}</span>
        <span className={styles.icon}>
          <Icon name="expand_more" size={20} />
        </span>
      </button>

      {open && (
        <div className={styles.popover} role="dialog" aria-label={`${label} 선택`}>
          <DayPicker
            mode="single"
            required
            autoFocus
            showOutsideDays
            locale={ko}
            selected={selected}
            defaultMonth={selected}
            onSelect={handleSelect}
            disabled={{ before: today }}
            startMonth={today}
            modifiers={{ sunday: { dayOfWeek: [0] } }}
            modifiersClassNames={{ sunday: styles.sunday }}
            classNames={CALENDAR_CLASS_NAMES}
            formatters={CALENDAR_FORMATTERS}
            components={{ Chevron: CalendarChevron }}
          />
        </div>
      )}
    </div>
  );
}
