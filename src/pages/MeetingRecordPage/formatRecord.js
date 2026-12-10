const weekdays = ['일', '월', '화', '수', '목', '금', '토']

function parseDateTime(value) {
  const [date, time] = value.split('T')
  const [year, month, day] = date.split('-').map(Number)
  // 서버의 한국 시각을 유지하고, 요일만 UTC 날짜로 계산한다.
  const weekday = weekdays[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]
  return { year, month, day, weekday, time: time?.slice(0, 5) ?? '' }
}

const pad = (number) => String(number).padStart(2, '0')

// 예: 2026.12.04 (금) 15:00 – 15:45
export function formatMeetingRange(startAt, endAt) {
  if (!startAt) return '-'
  const start = parseDateTime(startAt)
  const head = `${start.year}.${pad(start.month)}.${pad(start.day)} (${start.weekday})`
  if (!endAt) return `${head} ${start.time}`.trim()
  const end = parseDateTime(endAt)
  const sameDay = startAt.split('T')[0] === endAt.split('T')[0]
  const endText = sameDay
    ? end.time
    : `${end.year}.${pad(end.month)}.${pad(end.day)} (${end.weekday}) ${end.time}`
  return `${head} ${start.time} – ${endText}`
}

// 예: 2026.12.02 11:42
export function formatFailedAt(value) {
  if (!value) return ''
  const { year, month, day, time } = parseDateTime(value)
  return `${year}.${pad(month)}.${pad(day)} ${time}`.trim()
}

// 예: 12월 11일(금) 16:30
export function formatStartNotice(value) {
  if (!value) return ''
  const { month, day, weekday, time } = parseDateTime(value)
  return `${month}월 ${day}일(${weekday}) ${time}`.trim()
}

// 시작 날짜까지 남은 달력 일수. 오늘 날짜는 한국 시간 기준으로 센다.
export function daysUntil(startAt) {
  if (!startAt) return null
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date())
  const [ty, tm, td] = today.split('-').map(Number)
  const { year, month, day } = parseDateTime(startAt)
  return Math.round((Date.UTC(year, month - 1, day) - Date.UTC(ty, tm - 1, td)) / 86400000)
}

// 참석자 이름을 최대 4명까지 쓰고 나머지는 "외 N명"으로 줄인다.
export function formatParticipants(participants) {
  const names = (participants ?? []).map((participant) => participant.name).filter(Boolean)
  if (!names.length) return ''
  const shown = names.slice(0, 4).join(', ')
  return names.length > 4 ? `${shown} 외 ${names.length - 4}명` : shown
}
