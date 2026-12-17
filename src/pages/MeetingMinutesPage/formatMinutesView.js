const weekdays = ['일', '월', '화', '수', '목', '금', '토']

function parseDateTime(value) {
  const [date, time] = value.split('T')
  const [year, month, day] = date.split('-').map(Number)
  // 서버의 한국 시각을 유지하고, 요일만 UTC 날짜로 계산한다.
  const weekday = weekdays[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]
  return { year, month, day, weekday, time: time?.slice(0, 5) ?? '' }
}

const pad = (number) => String(number).padStart(2, '0')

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

export function formatFailedAt(value) {
  if (!value) return ''
  const { year, month, day, time } = parseDateTime(value)
  return `${year}.${pad(month)}.${pad(day)} ${time}`.trim()
}

export function formatStartNotice(value) {
  if (!value) return ''
  const { month, day, weekday, time } = parseDateTime(value)
  return `${month}월 ${day}일(${weekday}) ${time}`.trim()
}

// 오늘 날짜는 한국 시간 기준으로 센다.
export function daysUntil(startAt) {
  if (!startAt) return null
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date())
  const [ty, tm, td] = today.split('-').map(Number)
  const { year, month, day } = parseDateTime(startAt)
  return Math.round((Date.UTC(year, month - 1, day) - Date.UTC(ty, tm - 1, td)) / 86400000)
}

export function formatParticipants(participants) {
  const names = (participants ?? []).map((participant) => participant.name).filter(Boolean)
  if (!names.length) return ''
  const shown = names.slice(0, 4).join(', ')
  return names.length > 4 ? `${shown} 외 ${names.length - 4}명` : shown
}

export function formatKoreanDateTime(value) {
  if (!value) return '-'
  const { year, month, day, weekday, time } = parseDateTime(value)
  return `${year}년 ${month}월 ${day}일 (${weekday})${time ? ` ${time}` : ''}`
}

export function formatShortDateTime(value) {
  if (!value) return ''
  const { month, day, time } = parseDateTime(value)
  return `${pad(month)}.${pad(day)} ${time}`.trim()
}

const cleanText = (value) => (typeof value === 'string' ? value.trim() : '')

// 호스트는 응답의 host(주최자 참여자)의 이름이다. 없거나 비어 있으면 빈 문자열을 돌려 표시하지 않는다.
export function formatHostName(host) {
  return cleanText(host?.name)
}

// 장소는 예약한 회의실 이름(roomName)을 먼저, 없으면 직접 입력한 장소(location)를 쓴다. 둘 다 없으면 빈 문자열이다.
export function formatPlace(meeting) {
  return cleanText(meeting?.roomName) || cleanText(meeting?.location)
}
