// 한 페이지에 보여 줄 회의 수(Figma 회의 목록 10행)
export const PAGE_SIZE = 10

// 회의록은 주최자와 초대를 수락한 참여자만 열람할 수 있다(BE 열람 권한). 목록에 보이는 회의라도 열람은 서버가 정한다.
const READ_RULE = '회의록은 주최자와 초대를 수락한 참여자만 열람할 수 있어요.'

// 탭 표시 순서: 전체 회의(로그인 회원의 회사) → 부서 회의(소속 부서) → 내 회의(주최·수락)(오너 결정 2026-12-16).
// 탭별 경로·건수·설명·미참석 회의 규칙은 value로 정하므로 순서와 무관하다.
export const OVERVIEW_TABS = [
  {
    value: 'all',
    label: '전체 회의',
    description: `같은 회사 사람이 참여한 회의예요. ${READ_RULE}`,
    emptyTitle: '아직 회사에 등록된 회의가 없어요',
  },
  {
    value: 'department',
    label: '부서 회의',
    description: `같은 부서 사람이 참여한 회의예요. ${READ_RULE}`,
    emptyTitle: '아직 부서에 등록된 회의가 없어요',
  },
  {
    value: 'me',
    label: '내 회의',
    description: '내가 주최하거나 초대를 수락한 회의예요.',
    emptyTitle: '아직 참석하거나 주최한 회의가 없어요',
  },
]

const DEFAULT_TAB = 'all'

// 주소의 ?tab= 값. 모르는 값이면 전체 회의 탭이다.
export function parseTab(value) {
  return OVERVIEW_TABS.some((tab) => tab.value === value) ? value : DEFAULT_TAB
}

// 주소의 ?page= 값(화면 번호, 1부터). 1 이상의 정수가 아니면 1이다.
export function parsePage(value) {
  if (!/^[1-9]\d{0,5}$/.test(value ?? '')) return 1
  return Number(value)
}

// 열 이름을 눌러 고르는 정렬(서버 sortBy·direction). 정렬은 서버가 걸러 낸 전체 결과에서 하고 화면은 받은 순서 그대로 그린다.
// 고르지 않으면 서버 기본 순서다(오너 결정 2026-12-16): 내 진행 중 → 내 예정 → 남의 진행 중 → 남의 예정 → 종료(역할과 무관하게 시작 최신순).
// 「내」는 내 역할(주최자·수락한 참여자)이 있는 회의다. 열을 골라도 모든 진행 중 회의는 맨 위에 고정되고,
// 진행 중 묶음과 나머지(예정+종료) 묶음 안에서 각각 고른 열로 정렬된다. 화면은 어느 경우든 다시 정렬하지 않는다.
export const SORT_COLUMNS = [
  { sortBy: 'title', label: '회의명' },
  { sortBy: 'myRole', label: '내 역할' },
  { sortBy: 'location', label: '장소' },
  { sortBy: 'startAt', label: '일시' },
  { sortBy: 'meetingStatus', label: '상태' },
  { sortBy: 'action', label: '작업' },
]

export const SORT_DIRECTIONS = [
  { value: 'asc', label: '오름차순' },
  { value: 'desc', label: '내림차순' },
]

export const DEFAULT_SORT_LABEL = '기본 순서'

// 주소의 ?sortBy=&direction=. 둘 다 정해진 값일 때만 정렬이고, 아니면 null(기본 순서)이다.
export function parseSort(sortBy, direction) {
  const column = SORT_COLUMNS.some((option) => option.sortBy === sortBy)
  const order = SORT_DIRECTIONS.some((option) => option.value === direction)
  return column && order ? { sortBy, direction } : null
}

// 주소의 ?absentOnly=. 미참석 회의(내 역할 없음)만 보기다. 내 회의 탭에는 미참석 회의가 없으므로 늘 false다.
export function parseAbsentOnly(value, tab) {
  return value === 'true' && tab !== 'me'
}

// 주소의 ?keyword=. 회의명 또는 주최자·수락한 참여자 이름 검색어(서버가 부분 일치로 찾음). 앞뒤 공백을 빼고, 비면 ''(검색 없음)이다.
export function parseKeyword(value) {
  return typeof value === 'string' ? value.trim() : ''
}

// 목록 조건을 주소 값으로 바꾼다. 기본값(전체 회의 탭, 1쪽, 기본 순서, 미참석 해제, 검색 없음)은 주소에서 뺀다.
export function toListSearch({ tab, page = 1, sort = null, absentOnly = false, keyword = '' }) {
  const params = new URLSearchParams()
  if (tab !== DEFAULT_TAB) params.set('tab', tab)
  if (page > 1) params.set('page', String(page))
  if (sort) {
    params.set('sortBy', sort.sortBy)
    params.set('direction', sort.direction)
  }
  if (absentOnly && tab !== 'me') params.set('absentOnly', 'true')
  const trimmed = parseKeyword(keyword)
  if (trimmed) params.set('keyword', trimmed)
  return params
}

const SUMMARY_STATUS = {
  PENDING: 'waiting',
  PROCESSING: 'summarizing',
  COMPLETED: 'done',
  FAILED: 'failed',
}

// 헤더 「회의실 입장」에 쓸 내 진행 중 회의. 내 회의 탭 기본 순서의 첫 회의(서버 기본 순서는 내 진행 중 회의가 맨 앞, BE #123)가
// 진행 중이고 내 역할(주최자·수락한 참여자)이 있을 때만 그 회의다. 목록의 「회의실 입장」을 켜는 조건과 같다.
// 기본 순서가 다른 서버라면 놓칠 수는 있어도(버튼 꺼짐) 권한 없는 회의로 켜지지는 않는다.
export function findMyLiveMeeting(content) {
  const first = Array.isArray(content) ? content[0] : null
  if (first?.meetingStatus !== 'IN_PROGRESS' || !toRoleBadge(first.myRole)) return null
  return first
}

// 값이 없을 때 칸에 쓰는 글자(역할 없음, 장소·일시를 읽지 못함)
export const EMPTY_TEXT = '—'

// 상태 칸의 배지 하나. 회의 상태를 먼저 보고(열람 화면과 같은 순서), 예정·진행 중은 회의 상태 배지다.
// 끝난 회의는 AI 요약 상태 배지로 나타낸다. 회의록 행이 아직 없으면(minuteStatus null) AI 요약 대기다.
// 모르는 상태(취소 등)는 배지를 그리지 않는다.
export function getStatusBadge(meeting) {
  if (meeting.meetingStatus === 'SCHEDULED') return { kind: 'meeting', status: 'scheduled' }
  if (meeting.meetingStatus === 'IN_PROGRESS') return { kind: 'meeting', status: 'live' }
  if (meeting.meetingStatus === 'ENDED') {
    return { kind: 'summary', status: SUMMARY_STATUS[meeting.minuteStatus ?? 'PENDING'] ?? 'waiting' }
  }
  return null
}

const filled = (value) => (typeof value === 'string' ? value.trim() : '')

// 장소 칸. 사내 회의실 회의는 meetingRoomName(회의실 이름), 외부 장소 회의는 location이다(일정 화면과 같은 순서).
// 빈 문자열·공백은 값이 없는 것으로 보고, 둘 다 없을 때만 「—」다.
export function formatPlace(meeting) {
  return filled(meeting.meetingRoomName) || filled(meeting.location) || EMPTY_TEXT
}

const MY_ROLE = {
  HOST: 'host',
  ATTENDEE: 'attendee',
}

// 내 역할 칸(RoleBadge의 role). 서버 myRole이 HOST(내가 개설)면 주최자, ATTENDEE(초대 수락)면 참여자다.
// 초대 대기·거절·미초대(null)와 값이 없거나 모르는 값은 null이고, 화면은 「—」로 쓴다(RoleBadge 기본값 참여자로 보이지 않게).
export function toRoleBadge(myRole) {
  return Object.hasOwn(MY_ROLE, myRole ?? '') ? MY_ROLE[myRole] : null
}

const pad = (number) => String(number).padStart(2, '0')

// 서버의 시간대 없는 날짜·시각('2026-12-09T14:00:00')을 바꾸지 않고 'YYYY.MM.DD HH:mm'으로 쓴다.
export function formatStartAt(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value ?? '')
  if (!match) return EMPTY_TEXT
  const [, year, month, day, hour, minute] = match
  return `${year}.${pad(month)}.${pad(day)} ${hour}:${minute}`
}

// 목록 훅이 지금 요청의 결과만 고른다. 같은 조건(key)으로 돌아와도 요청 세대(generation)가 다르면 이전 성공 결과를 쓰지 않는다.
// (A 성공 → B 불러오는 중 → A로 복귀: 새 A가 끝나기 전까지는 불러오는 중이다.)
export function pickCurrentResult(result, key, generation) {
  return result?.key === key && result.generation === generation ? result : { status: 'loading', pageData: null, error: null }
}
