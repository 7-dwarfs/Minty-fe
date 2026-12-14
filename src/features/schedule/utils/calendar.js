// 월간 캘린더의 날짜 계산. 주는 일요일부터 시작한다(한국식).

export const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

function pad2(value) {
  return String(value).padStart(2, '0');
}

// 로컬 날짜를 'YYYY-MM-DD'로 바꾼다. toISOString은 UTC 기준이라 날짜가 하루 밀릴 수 있어 쓰지 않는다.
export function toDateKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

// 'YYYY-MM'을 { year, month }로 바꾼다. month는 0부터 시작한다. 형식이 틀리면 null.
export function parseMonthParam(value) {
  const match = /^(\d{4})-(\d{2})$/.exec(value ?? '');
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  if (month < 0 || month > 11) return null;
  return { year, month };
}

export function toMonthParam({ year, month }) {
  return `${year}-${pad2(month + 1)}`;
}

export function addMonths({ year, month }, amount) {
  const date = new Date(year, month + amount, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function formatMonthTitle({ year, month }) {
  return `${year}년 ${month + 1}월`;
}

// 그 달을 덮는 주 배열을 만든다. 앞뒤 달 날짜로 주를 채우며, 달에 따라 5주 또는 6주다.
export function buildMonthWeeks({ year, month }) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const start = new Date(year, month, 1 - firstDay.getDay());
  const weekCount = Math.ceil((firstDay.getDay() + lastDay.getDate()) / 7);

  const weeks = [];
  for (let week = 0; week < weekCount; week += 1) {
    const days = [];
    for (let weekday = 0; weekday < 7; weekday += 1) {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + week * 7 + weekday);
      days.push({
        date,
        key: toDateKey(date),
        isCurrentMonth: date.getMonth() === month,
        isSunday: weekday === 0,
      });
    }
    weeks.push(days);
  }
  return weeks;
}

// 'YYYY-MM-DD' → '12월 10일 목요일'
export function formatDayTitle(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const weekday = WEEKDAY_LABELS[new Date(year, month - 1, day).getDay()];
  return `${month}월 ${day}일 ${weekday}요일`;
}

// 'YYYY-MM-DDTHH:mm:ss' → 'HH:mm'
export function formatTime(dateTime) {
  return dateTime.slice(11, 16);
}

// 회의 일시 → '12월 10일 (목) 10:00 – 11:00'. 날짜가 다르면 끝 날짜도 쓴다.
export function formatMeetingPeriod(startAt, endAt) {
  const [, startMonth, startDay] = startAt.slice(0, 10).split('-').map(Number);
  const weekday = WEEKDAY_LABELS[new Date(startAt.slice(0, 10).replace(/-/g, '/')).getDay()];
  const start = `${startMonth}월 ${startDay}일 (${weekday}) ${formatTime(startAt)}`;
  if (startAt.slice(0, 10) === endAt.slice(0, 10)) return `${start} – ${formatTime(endAt)}`;
  const [, endMonth, endDay] = endAt.slice(0, 10).split('-').map(Number);
  return `${start} – ${endMonth}월 ${endDay}일 ${formatTime(endAt)}`;
}

// 화면에 보이는 첫 날과 마지막 날. 캘린더 API의 from·to로 쓴다.
export function getVisibleRange(weeks) {
  const lastWeek = weeks[weeks.length - 1];
  return { from: weeks[0][0].key, to: lastWeek[lastWeek.length - 1].key };
}
