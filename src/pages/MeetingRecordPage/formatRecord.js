const weekdays = ['일', '월', '화', '수', '목', '금', '토']

export function formatKoreanDate(value) {
  if (!value) return '-'
  const [date] = value.split('T')
  const [year, month, day] = date.split('-').map(Number)
  // 서버의 한국 시각을 유지하고, 요일만 UTC 날짜로 계산한다.
  const weekday = weekdays[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]
  return `${year}년 ${month}월 ${day}일 (${weekday})`
}

export function formatKoreanDateTime(value) {
  if (!value) return '-'
  const [, time] = value.split('T')
  return `${formatKoreanDate(value)}${time ? ` ${time.slice(0, 5)}` : ''}`
}

export function formatMeetingPeriod(startAt, endAt) {
  if (!endAt) return formatKoreanDateTime(startAt)
  const sameDay = startAt?.split('T')[0] === endAt.split('T')[0]
  const end = sameDay ? endAt.split('T')[1]?.slice(0, 5) : formatKoreanDateTime(endAt)
  return `${formatKoreanDateTime(startAt)} ~ ${end || '-'}`
}

export function formatElapsedTime(milliseconds) {
  const seconds = Math.floor(Math.max(0, milliseconds ?? 0) / 1000)
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}
