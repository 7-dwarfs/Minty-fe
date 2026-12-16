const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

// 회의를 잡을 수 있는 시간대는 07:00 ~ 22:00(새벽·늦은 밤 제외, 팀이 정한 값).
// 24시간제 HH:mm, 30분 단위다(Figma에 간격이 없어 정함 · 확인 필요).
// 시작 시간은 22:00에 시작해 끝낼 수 없으므로 21:30까지, 종료 시간은 07:30부터 22:00까지다.
const DAY_START_HOUR = 7;
const DAY_END_HOUR = 22;

const TIME_SLOTS = Array.from({ length: (DAY_END_HOUR - DAY_START_HOUR) * 2 + 1 }, (_, index) => {
  const hour = String(DAY_START_HOUR + Math.floor(index / 2)).padStart(2, '0');
  const minute = index % 2 === 0 ? '00' : '30';
  return `${hour}:${minute}`;
});

export const START_TIMES = TIME_SLOTS.slice(0, -1);
export const END_TIMES = TIME_SLOTS.slice(1);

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
