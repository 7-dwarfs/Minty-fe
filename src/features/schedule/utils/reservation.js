import { toDateKey } from './calendar.js';

const WEEKDAYS =['일', '월', '화', '수', '목', '금', '토'];

// 회의를 잡을 수 있는 시간대는 07:00 ~ 22:00(새벽·늦은 밤 제외, 팀이 정한 값).
// 24시간제 HH:mm, 10분 단위다.
// 시작 시간은 22:00에 시작해 끝낼 수 없으므로 21:50까지, 종료 시간은 07:10부터 22:00까지다.
const DAY_START_HOUR = 7;
const DAY_END_HOUR = 22;
const SLOT_MINUTES = 10;

const TIME_SLOTS = Array.from(
  { length: ((DAY_END_HOUR - DAY_START_HOUR) * 60) / SLOT_MINUTES + 1 },
  (_, index) => {
    const totalMinutes = DAY_START_HOUR * 60 + index * SLOT_MINUTES;
    const hour = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const minute = String(totalMinutes % 60).padStart(2, '0');
    return `${hour}:${minute}`;
  },
);

export const START_TIMES = TIME_SLOTS.slice(0, -1);
export const END_TIMES = TIME_SLOTS.slice(1);

// 고른 날짜가 오늘이고 시간이 지금 시각과 같거나 이른지(#12 입력 검증). 예약 폼과 수정 모달이 함께 쓴다.
// 예: 14:10이면 14:10과 그 이전은 지난 시간이고 14:20은 아니다.
export function isPastTime(dateKey, time, now = new Date()) {
  if (dateKey !== toDateKey(now)) return false;
  const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return time <= nowTime;
}

// LocalDateTime 요청은 선택한 날짜·시각을 시간대 변환 없이 보낸다.
export function buildReservationRequest(form, hostId) {
  const isInternal = form.meetingType === 'internal';
  return {
    title: form.title.trim(),
    startAt: `${form.date}T${form.startTime}:00`,
    endAt: `${form.date}T${form.endTime}:00`,
    meetingRoomId: isInternal ? form.room.id : null,
    location: isInternal ? null : form.place.name,
    locationDetail: isInternal ? null : form.placeDetail.trim() || null,
    maxParticipants: form.attendees.length,
    participantIds: form.attendees.filter((attendee) => attendee.id !== hostId).map((attendee) => attendee.id),
    agenda: form.agenda.trim() || null,
  };
}

// 'YYYY-MM-DD'를 날짜 입력칸에 보이는 형식(2026년 12월 10일 (목))으로 바꾼다.
export function formatDateLabel(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()];
  return `${year}년 ${month}월 ${day}일 (${weekday})`;
}

// 실시간 미리보기의 일시(2026. 12. 10. (목) 14:00 ~ 15:00, Figma Preview / 회의 카드).
// 날짜가 없으면 '일시 미선택', 시간은 고른 만큼만 붙인다.
export function formatPreviewDateTime(dateKey, startTime, endTime) {
  if (!dateKey) return '일시 미선택';
  const [year, month, day] = dateKey.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()];
  const date = `${year}. ${month}. ${day}. (${weekday})`;
  if (!startTime && !endTime) return date;
  return `${date} ${startTime || ''} ~ ${endTime || ''}`.trim();
}
