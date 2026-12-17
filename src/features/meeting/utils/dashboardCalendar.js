import { WEEKDAY_LABELS } from '@/features/schedule/utils/calendar.js';
import { cardActionOf, formatTimeRange } from './dashboardCard.js';

// 홈 대시보드 미니 달력(F-003-005, #66). 캘린더 기능(F-002-002)의 일정 조회 함수(getCalendarMeetings) 응답으로 그린다.
// 일정 한 건: { meetingId, title, startAt, endAt, eventColor, role, status, meetingRoomName, location, hostName }
// 날짜는 시간대 변환 없이 startAt의 앞 10자리('YYYY-MM-DD')로 읽는다. 여러 날에 걸친 회의는 캘린더 화면처럼 시작일에만 둔다.

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}/;

function dateKeyOf(value) {
  return typeof value === 'string' && DATE_KEY_PATTERN.test(value) ? value.slice(0, 10) : null;
}

// 시작일('YYYY-MM-DD')별로 묶고, 하루 안에서는 시작 시각 순으로 둔다.
export function groupMeetingsByDate(meetings) {
  const groups = new Map();
  meetings.forEach((meeting) => {
    const key = dateKeyOf(meeting.startAt);
    if (!key) return;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(meeting);
  });
  groups.forEach((list) => list.sort((a, b) => a.startAt.localeCompare(b.startAt)));
  return groups;
}

function partsOfKey(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  return { year, month, day, weekday: WEEKDAY_LABELS[new Date(year, month - 1, day).getDay()] };
}

// 'YYYY-MM-DD' → { year, month(0부터) }
export function monthOfKey(dateKey) {
  const { year, month } = partsOfKey(dateKey);
  return { year, month: month - 1 };
}

// '12월 16일 (수) 목록'
export function agendaTitleOf(dateKey) {
  const { month, day, weekday } = partsOfKey(dateKey);
  return `${month}월 ${day}일 (${weekday}) 목록`;
}

// 날짜 칸 이름(화면 읽기 프로그램용): '12월 16일 수요일, 일정 2건'
export function dayLabelOf(dateKey, count) {
  const { month, day, weekday } = partsOfKey(dateKey);
  return `${month}월 ${day}일 ${weekday}요일, ${count > 0 ? `일정 ${count}건` : '일정 없음'}`;
}

// 제목 줄 날짜: '2026.12.16 (수)'
export function headerDateOf(dateKey) {
  const { year, month, day, weekday } = partsOfKey(dateKey);
  return `${year}.${String(month).padStart(2, '0')}.${String(day).padStart(2, '0')} (${weekday})`;
}

// eventColor(MINT 등) → 공통 EventDot의 color. 모르는 값이나 없으면 회색.
const DOT_COLORS = ['gray', 'mint', 'sky', 'purple', 'pink', 'amber'];

function dotColorOf(eventColor) {
  const color = typeof eventColor === 'string' ? eventColor.toLowerCase() : '';
  return DOT_COLORS.includes(color) ? color : 'gray';
}

// 일정 목록 한 줄. 점 색은 일정 색(eventColor)이고, 진행 중인 회의는 제목을 굵게 보여 준다.
// 누르면 카드 버튼과 같은 화면(진행 중: 회의실, 예정: 일정 상세, 종료: 회의록)으로 이동한다.
export function toAgendaItem(meeting, index) {
  return {
    key: meeting.meetingId ?? `agenda-${index}`,
    inviteStatus: meeting.inviteStatus,
    title: typeof meeting.title === 'string' && meeting.title.trim() !== '' ? meeting.title : '제목 없는 회의',
    time: formatTimeRange(meeting.startAt, meeting.endAt) ?? '시각 미정',
    dotColor: dotColorOf(meeting.eventColor),
    titleBold: meeting.status === 'IN_PROGRESS',
    action: cardActionOf({ meetingId: meeting.meetingId, meetingStatus: meeting.status }),
  };
}
