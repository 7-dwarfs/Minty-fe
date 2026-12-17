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

// ---------------------------------------------------------------------------
// 전체 회의 목록을 한 번 받아 화면에서 거르기·정렬·쪽 나누기·건수를 계산한다.
// 서버(BE OverviewMeetingQueryRepositoryImpl)의 규칙을 그대로 옮긴 순수 함수이므로 요청 없이 같은 결과를 낸다.
// ---------------------------------------------------------------------------

// 목록을 받을 때 요청하는 쪽 크기. 남는 쪽이 있으면 이어서 받는다. 응답의 totalPages를 기준으로 하므로 서버가 크기를 줄여도 모두 받는다.
export const FETCH_PAGE_SIZE = 200
// 남는 쪽을 동시에 요청하는 수. 쪽이 많아도 한꺼번에 몰리지 않게 한다.
export const FETCH_CONCURRENCY = 4

function abortError() {
  return new DOMException('요청이 취소되었습니다', 'AbortError')
}

// 첫 쪽(0)을 받아 totalPages만큼 남는 쪽을 이어서 받고, 회의 ID가 같은 중복(받는 동안 목록이 바뀐 경우)은 먼저 받은 것만 남긴다.
// fetchPage(page)는 그 쪽의 {content, totalPages}를 돌려준다. signal이 취소되면 남는 쪽을 더 요청하지 않고 취소 오류를 던진다.
export async function loadAllMeetings(fetchPage, { signal } = {}) {
  const first = await fetchPage(0)
  const pages = [first]
  for (let start = 1; start < first.totalPages; start += FETCH_CONCURRENCY) {
    if (signal?.aborted) throw abortError()
    const batch = []
    for (let page = start; page < Math.min(start + FETCH_CONCURRENCY, first.totalPages); page += 1) batch.push(fetchPage(page))
    pages.push(...(await Promise.all(batch)))
  }
  const seen = new Set()
  return pages.flatMap((pageData) => pageData.content).filter((meeting) => {
    if (seen.has(meeting.meetingId)) return false
    seen.add(meeting.meetingId)
    return true
  })
}

// 화면 훅이 쓰는 요청 시작·취소. 시작할 때마다 새 요청이고, 돌려받은 함수로 취소하면 그 요청의 결과는 전달하지 않는다.
// (StrictMode의 시작 → 정리 → 시작: 앞 요청은 취소되고 뒤 요청의 결과만 전달된다.)
export function runOverviewLoad(load, onResult) {
  const controller = new AbortController()
  load({ signal: controller.signal }).then(
    (meetings) => {
      if (!controller.signal.aborted) onResult({ status: 'success', meetings, error: null })
    },
    (error) => {
      if (!controller.signal.aborted) onResult({ status: 'error', meetings: null, error })
    },
  )
  return () => controller.abort()
}

const hasMyRole = (meeting) => toRoleBadge(meeting.myRole) !== null

// 탭 범위. 전체 회의는 받은 전체, 부서 회의는 inMyDepartment, 내 회의는 내 역할(주최자·수락한 참여자)이 있는 회의다.
export function matchesTab(meeting, tab) {
  if (tab === 'department') return meeting.inMyDepartment === true
  if (tab === 'me') return hasMyRole(meeting)
  return true
}

const nameList = (value) => (Array.isArray(value) ? value : typeof value === 'string' ? [value] : [])

// 검색: 회의명, 주최자 이름, 수락한 참여자 이름 중 하나에 검색어가 들어 있으면 맞다(대소문자 무시, 앞뒤 공백 제외). 검색어가 비면 모두 맞다.
export function matchesKeyword(meeting, keyword) {
  const needle = parseKeyword(keyword).toLowerCase()
  if (!needle) return true
  return [meeting.title, meeting.hostName, ...nameList(meeting.attendeeNames)]
    .some((text) => typeof text === 'string' && text.toLowerCase().includes(needle))
}

// 탭 → 미참석(내 역할 없음, 내 회의 탭에서는 해제) → 검색 순으로 거른다. 받은 순서는 그대로 둔다.
export function filterMeetings(meetings, { tab, absentOnly = false, keyword = '' }) {
  const onlyAbsent = absentOnly && tab !== 'me'
  return meetings.filter((meeting) => matchesTab(meeting, tab)
    && (!onlyAbsent || !hasMyRole(meeting))
    && matchesKeyword(meeting, keyword))
}

// 세 탭의 건수. 미참석(내 회의 제외)과 검색어는 세 탭에 같이 적용한다.
export function countTabs(meetings, { absentOnly = false, keyword = '' }) {
  return Object.fromEntries(OVERVIEW_TABS.map((option) => [
    option.value,
    filterMeetings(meetings, { tab: option.value, absentOnly, keyword }).length,
  ]))
}

// 시작 일시를 비교용 문자열로 바꾼다('2026-12-09T14:00' = '2026-12-09T14:00:00' = '…:00.000'). 읽지 못하면 ''(가장 이른 값)이다.
function startKey(value) {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(?:\.(\d+))?/.exec(value ?? '')
  if (!match) return ''
  const [, date, hour, minute, second = '00', fraction = ''] = match
  return `${date}T${hour}:${minute}:${second}.${fraction.padEnd(9, '0')}`
}

const compareText = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
const compareId = (a, b) => (typeof a.meetingId === 'number' && typeof b.meetingId === 'number'
  ? a.meetingId - b.meetingId
  : compareText(String(a.meetingId), String(b.meetingId)))

// 기본 순서: 내 진행 중 → 내 예정 → 남의 진행 중 → 남의 예정 → 종료(역할 무관) → 회의 ID 오름차순.
// 진행 중·종료는 시작 최신순, 예정은 시작이 가까운 순이다.
function defaultRank(meeting) {
  const mine = hasMyRole(meeting)
  if (meeting.meetingStatus === 'IN_PROGRESS') return mine ? 0 : 2
  if (meeting.meetingStatus === 'SCHEDULED') return mine ? 1 : 3
  return 4
}

function compareDefault(a, b) {
  const rank = defaultRank(a) - defaultRank(b)
  if (rank !== 0) return rank
  const start = compareText(startKey(a.startAt), startKey(b.startAt))
  if (start !== 0) return a.meetingStatus === 'SCHEDULED' ? start : -start
  return compareId(a, b)
}

// 제목·장소 비교는 대소문자·악센트를 구분하지 않고 영문이 한글보다 앞선다(서버 DB utf8mb4_0900_ai_ci와 같다).
// 'en'을 고정해 사용자 환경(locale)에 따라 순서가 달라지지 않게 한다.
const titleCollator = new Intl.Collator('en', { sensitivity: 'base' })

function place(meeting) {
  return filled(meeting.meetingRoomName) || filled(meeting.location)
}

// 상태: 진행 중 → 예정 → 종료(요약 대기 → 요약 중 → 완료 → 실패)
const MINUTE_RANK = { PROCESSING: 3, COMPLETED: 4, FAILED: 5 }
function statusRank(meeting) {
  if (meeting.meetingStatus === 'IN_PROGRESS') return 0
  if (meeting.meetingStatus === 'SCHEDULED') return 1
  return MINUTE_RANK[meeting.minuteStatus] ?? 2
}

// 내 역할: 오름차순은 주최자 → 참여자 → 없음, 내림차순은 참여자 → 주최자이고 없음은 어느 쪽이든 마지막이다.
function roleRank(meeting, direction) {
  const role = toRoleBadge(meeting.myRole)
  if (role === null) return 2
  return (role === 'host') === (direction === 'asc') ? 0 : 1
}

// 작업: 오름차순은 일정 보기(예정) → 회의실 입장(진행 중) → 없음, 내림차순은 진행 중 → 예정 → 없음(없음은 마지막).
function actionRank(meeting, direction) {
  const scheduled = meeting.meetingStatus === 'SCHEDULED'
  const live = meeting.meetingStatus === 'IN_PROGRESS'
  if (!scheduled && !live) return 2
  return scheduled === (direction === 'asc') ? 0 : 1
}

function comparePrimary(a, b, { sortBy, direction }) {
  const sign = direction === 'asc' ? 1 : -1
  switch (sortBy) {
    case 'title': return sign * titleCollator.compare(a.title ?? '', b.title ?? '')
    case 'location': return sign * titleCollator.compare(place(a), place(b))
    case 'startAt': return sign * compareText(startKey(a.startAt), startKey(b.startAt))
    case 'meetingStatus': return sign * (statusRank(a) - statusRank(b))
    case 'myRole': return roleRank(a, direction) - roleRank(b, direction)
    case 'action': return actionRank(a, direction) - actionRank(b, direction)
    default: return 0
  }
}

// 정렬(서버 규칙과 같다). sort가 null이면 기본 순서이고, 열을 고르면 진행 중 회의를 맨 위에 고정한 뒤
// 진행 중 묶음과 나머지(예정+종료) 묶음 안에서 각각 고른 열로 정렬하며 동률은 기본 순서로 정한다. 받은 배열은 바꾸지 않는다.
export function sortMeetings(meetings, sort = null) {
  if (!sort) return [...meetings].sort(compareDefault)
  const pinned = (meeting) => (meeting.meetingStatus === 'IN_PROGRESS' ? 0 : 1)
  return [...meetings].sort((a, b) => pinned(a) - pinned(b) || comparePrimary(a, b, sort) || compareDefault(a, b))
}

// 쪽 나누기. page는 화면 번호(1부터)이고, 서버 응답처럼 content·totalElements·totalPages를 돌려준다(빈 목록은 totalPages 0).
// 마지막 쪽을 넘는 page는 빈 content다(화면이 마지막 쪽으로 보정한다).
export function paginateMeetings(meetings, page, size = PAGE_SIZE) {
  const start = (Math.max(page, 1) - 1) * size
  return {
    content: meetings.slice(start, start + size),
    page: Math.max(page, 1) - 1,
    size,
    totalElements: meetings.length,
    totalPages: Math.ceil(meetings.length / size),
  }
}
