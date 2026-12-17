// 회의 목록 화면(F-003-001) 검사. 서버 없이 공통 apiClient의 어댑터를 가짜 응답으로 바꿔 확인한다.
// 실행: node scripts/check-meeting-list.mjs (끝에 PASS가 나오면 통과)
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import axios from 'axios'
import { createServer } from 'vite'
import { matchRoutes } from 'react-router'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const projectDir = fileURLToPath(new URL('..', import.meta.url))
// 실제 자격증명 대신 의미 없는 가짜 문자열로 공통 apiClient의 Bearer 전달만 확인한다.
const FAKE_TOKEN = 'fake-token-list'

// 공통 apiClient는 브라우저 localStorage에서 토큰을 읽고 지운다. Node에서도 브라우저처럼 동작하도록 메모리 저장소를 둔다.
const memoryStorage = new Map()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key) => (memoryStorage.has(key) ? memoryStorage.get(key) : null),
    setItem: (key, value) => memoryStorage.set(key, String(value)),
    removeItem: (key) => memoryStorage.delete(key),
    clear: () => memoryStorage.clear(),
  },
})

function reply(config, status, data, contentType = 'application/json') {
  const response = { status, statusText: String(status), headers: { 'content-type': contentType }, config, data }
  if (config.validateStatus(status)) return response
  const code = status >= 500 ? axios.AxiosError.ERR_BAD_RESPONSE : axios.AxiosError.ERR_BAD_REQUEST
  throw new axios.AxiosError(`Request failed with status code ${status}`, code, config, {}, response)
}
const rejection = (promise) => promise.then(() => assert.fail('요청이 실패해야 합니다'), (error) => error)
const count = (text, part) => text.split(part).length - 1
// 글자가 label인 버튼마다 'on'(누를 수 있음) 또는 'off'(disabled)
const buttonStates = (html, label) => [...html.matchAll(/<button([^>]*)>((?:(?!<\/button>).)*)<\/button>/gs)]
  .filter(([, , inner]) => inner.includes(label))
  .map(([, attrs]) => (/\sdisabled(="")?/.test(attrs) ? 'off' : 'on'))
const enterStates = (html) => buttonStates(html, '회의실 입장')
const detailStates = (html) => buttonStates(html, '일정 보기')
const pdfStates = (html) => buttonStates(html, 'PDF 내보내기')

// myRole: 내가 개설하면 HOST, 초대를 수락하면 ATTENDEE, 초대 대기·거절·미초대는 null. 값이 없거나 모르는 값도 역할 없음이다.
// 장소: 사내 회의실 회의는 meetingRoomName, 외부 장소 회의는 location에 값이 있다.
const sample = [
  { meetingId: 11, title: '예정 회의', meetingRoomName: '본사 4층 중회의실', location: null, startAt: '2026-12-20T09:05:00', meetingStatus: 'SCHEDULED', minuteStatus: null, myRole: 'HOST' },
  { meetingId: 12, title: '진행 회의', meetingRoomName: '본사 5층 소회의실', location: '', startAt: '2026-12-15T14:00:00', meetingStatus: 'IN_PROGRESS', minuteStatus: null, myRole: 'ATTENDEE' },
  { meetingId: 13, title: '대기 회의', meetingRoomName: null, location: '사내 카페', startAt: '2026-12-10T10:00:00.141239', meetingStatus: 'ENDED', minuteStatus: null, myRole: null },
  { meetingId: 14, title: '요약 중 회의', meetingRoomName: '  ', location: '고객사 회의실', startAt: '2026-12-09T10:00:00', meetingStatus: 'ENDED', minuteStatus: 'PROCESSING' },
  { meetingId: 15, title: '완료 회의', meetingRoomName: '본사 4층 중회의실', startAt: '2026-12-08T10:00:00', meetingStatus: 'ENDED', minuteStatus: 'COMPLETED', myRole: 'PENDING' },
  { meetingId: 16, title: '실패 회의', location: '외부 스튜디오', startAt: '2026-12-07T10:00:00', meetingStatus: 'ENDED', minuteStatus: 'FAILED', myRole: 'host' },
  { meetingId: 17, title: '요약 대기 회의', meetingRoomName: '본사 5층 소회의실', location: null, startAt: '2026-12-06T10:00:00', meetingStatus: 'ENDED', minuteStatus: 'PENDING', myRole: 'DECLINED' },
]
const PLACES = ['본사 4층 중회의실', '본사 5층 소회의실', '사내 카페', '고객사 회의실', '본사 4층 중회의실', '외부 스튜디오', '본사 5층 소회의실']
const HOST_ROWS = 1
const ATTENDEE_ROWS = 1
const NO_ROLE_ROWS = sample.length - HOST_ROWS - ATTENDEE_ROWS

const server = await createServer({
  root: projectDir,
  configFile: fileURLToPath(new URL('../vite.config.js', import.meta.url)),
  // 켜 둔 개발 서버의 의존성 캐시(node_modules/.vite)를 다시 만들지 않도록 검사용 캐시를 따로 쓴다.
  cacheDir: fileURLToPath(new URL('../node_modules/.vite-check-meeting-list', import.meta.url)),
  envDir: false,
  define: {
    'import.meta.env.VITE_USE_MOCK': JSON.stringify('false'),
    'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/api'),
  },
  server: { middlewareMode: true, watch: null },
  appType: 'custom',
  logLevel: 'error',
  plugins: [{
    // 라우터를 Node에서 불러오도록 브라우저 라우터를 메모리 라우터로 바꾼다.
    name: 'list-check-memory-router',
    enforce: 'pre',
    transform(source, id) {
      if (id.endsWith('/src/app/router.js')) return source.replaceAll('createBrowserRouter', 'createMemoryRouter')
    },
  }],
})

let router
let passed = 0
const check = async (name, fn) => {
  await fn()
  passed += 1
  console.log(`ok - ${name}`)
}

try {
  const utils = await server.ssrLoadModule('/src/features/meeting/services/overview.js')
  const { default: MeetingList } = await server.ssrLoadModule('/src/features/meeting/components/MeetingList.jsx')
  const { default: MeetingRow, MeetingRowHeader } = await server.ssrLoadModule('/src/shared/components/MeetingRow/index.js')
  const renderList = (meetings, sort = null) => renderToStaticMarkup(createElement(MeetingList, {
    meetings, sort, onSortChange: () => {}, onOpenMinutes: () => {}, onOpenDetail: () => {}, onEnterRoom: () => {},
  }))
  const splitViews = (html) => {
    const cardStart = html.indexOf('<ul')
    return { table: html.slice(0, cardStart), cards: html.slice(cardStart) }
  }

  await check('주소의 목록 조건(parseTab, parsePage, parseSort, parseAbsentOnly, toListSearch)', () => {
    assert.equal(utils.parseTab('me'), 'me')
    assert.equal(utils.parseTab('department'), 'department')
    for (const bad of [null, '', 'ALL', 'x', 'me ']) assert.equal(utils.parseTab(bad), 'all')
    assert.equal(utils.parsePage('3'), 3)
    for (const bad of [null, '', '0', '-1', '1.5', 'abc', '01', '9999999']) assert.equal(utils.parsePage(bad), 1, String(bad))
    assert.equal(utils.toListSearch({ tab: 'all', page: 1 }).toString(), '')
    assert.equal(utils.toListSearch({ tab: 'me', page: 1 }).toString(), 'tab=me')
    assert.equal(utils.toListSearch({ tab: 'department', page: 4 }).toString(), 'tab=department&page=4')
    const sort = { sortBy: 'startAt', direction: 'desc' }
    assert.equal(utils.toListSearch({ tab: 'all', page: 2, sort, absentOnly: true }).toString(), 'page=2&sortBy=startAt&direction=desc&absentOnly=true')
    assert.equal(utils.toListSearch({ tab: 'me', page: 1, sort, absentOnly: true }).toString(), 'tab=me&sortBy=startAt&direction=desc', '내 회의에는 미참석 없음')
    for (const column of ['title', 'myRole', 'location', 'startAt', 'meetingStatus', 'action']) {
      for (const direction of ['asc', 'desc']) assert.deepEqual(utils.parseSort(column, direction), { sortBy: column, direction })
    }
    for (const [sortBy, direction] of [[null, null], ['title', null], [null, 'asc'], ['TITLE', 'asc'], ['title', 'ASC'], ['meetingId', 'asc'], ['title', 'up']]) {
      assert.equal(utils.parseSort(sortBy, direction), null, `${sortBy} ${direction}`)
    }
    assert.equal(utils.parseAbsentOnly('true', 'all'), true)
    assert.equal(utils.parseAbsentOnly('true', 'department'), true)
    assert.equal(utils.parseAbsentOnly('true', 'me'), false)
    for (const value of [null, '', 'false', '1', 'TRUE']) assert.equal(utils.parseAbsentOnly(value, 'all'), false, String(value))
    assert.deepEqual(utils.SORT_COLUMNS.map((column) => column.label), ['회의명', '내 역할', '장소', '일시', '상태', '작업'])
    assert.equal(utils.PAGE_SIZE, 10)
  })

  await check('검색어(parseKeyword, toListSearch): 앞뒤 공백을 빼고, 비면 주소에서 뺌, 탭·정렬·미참석과 함께', () => {
    assert.equal(utils.parseKeyword('  회고 '), '회고')
    for (const none of [null, undefined, '', '   ', '\t\n']) assert.equal(utils.parseKeyword(none), '', JSON.stringify(none))
    assert.equal(utils.parseKeyword('김 민수'), '김 민수', '가운데 공백은 그대로')
    assert.equal(utils.toListSearch({ tab: 'all', page: 1, keyword: '   ' }).toString(), '')
    assert.equal(utils.toListSearch({ tab: 'all', page: 1, keyword: ' 회고 ' }).get('keyword'), '회고')
    const sort = { sortBy: 'startAt', direction: 'desc' }
    const combined = utils.toListSearch({ tab: 'department', page: 3, sort, absentOnly: true, keyword: '분기 계획' })
    assert.deepEqual([...combined.keys()], ['tab', 'page', 'sortBy', 'direction', 'absentOnly', 'keyword'])
    assert.equal(combined.get('keyword'), '분기 계획')
    const me = utils.toListSearch({ tab: 'me', page: 1, absentOnly: true, keyword: '회고' })
    assert.deepEqual([...me.entries()], [['tab', 'me'], ['keyword', '회고']], '내 회의 탭에도 검색어는 남고 미참석은 없음')
    // 주소에서 읽은 값을 다시 주소로 만들면 같다(뒤로 가기·새로고침)
    const params = new URLSearchParams(combined)
    const again = utils.toListSearch({
      tab: utils.parseTab(params.get('tab')),
      page: utils.parsePage(params.get('page')),
      sort: utils.parseSort(params.get('sortBy'), params.get('direction')),
      absentOnly: utils.parseAbsentOnly(params.get('absentOnly'), utils.parseTab(params.get('tab'))),
      keyword: utils.parseKeyword(params.get('keyword')),
    })
    assert.equal(again.toString(), combined.toString())
  })

  await check('헤더 회의실 입장 대상(findMyLiveMeeting): 내 회의 첫 회의가 진행 중이고 내 역할이 있을 때만', () => {
    const live = { meetingId: 9, meetingStatus: 'IN_PROGRESS', myRole: 'HOST' }
    assert.equal(utils.findMyLiveMeeting([live, sample[0]]), live)
    assert.equal(utils.findMyLiveMeeting([{ ...live, myRole: 'ATTENDEE' }])?.meetingId, 9)
    for (const myRole of [null, undefined, 'PENDING', 'DECLINED', 'host']) {
      assert.equal(utils.findMyLiveMeeting([{ ...live, myRole }]), null, String(myRole))
    }
    for (const meetingStatus of ['SCHEDULED', 'ENDED', 'CANCELED', undefined]) {
      assert.equal(utils.findMyLiveMeeting([{ ...live, meetingStatus }]), null, String(meetingStatus))
    }
    assert.equal(utils.findMyLiveMeeting([sample[0], live]), null, '첫 회의만 본다(서버 기본 순서는 내 진행 중이 맨 앞)')
    for (const none of [[], null, undefined, {}]) assert.equal(utils.findMyLiveMeeting(none), null)
  })

  await check('탭 순서: 전체 회의 → 부서 회의 → 내 회의, 탭별 설명·빈 화면 문구·미참석 규칙은 그 탭에 그대로', () => {
    assert.deepEqual(utils.OVERVIEW_TABS.map((option) => option.value), ['all', 'department', 'me'])
    assert.deepEqual(utils.OVERVIEW_TABS.map((option) => option.label), ['전체 회의', '부서 회의', '내 회의'])
    const byValue = Object.fromEntries(utils.OVERVIEW_TABS.map((option) => [option.value, option]))
    assert.match(byValue.all.description, /^같은 회사 사람이 참여한 회의예요\./)
    assert.match(byValue.department.description, /^같은 부서 사람이 참여한 회의예요\./)
    assert.equal(byValue.me.description, '내가 주최하거나 초대를 수락한 회의예요.')
    assert.equal(byValue.all.emptyTitle, '아직 회사에 등록된 회의가 없어요')
    assert.equal(byValue.department.emptyTitle, '아직 부서에 등록된 회의가 없어요')
    assert.equal(byValue.me.emptyTitle, '아직 참석하거나 주최한 회의가 없어요')
    // 미참석 회의는 전체·부서에서만 켜지고, 기본 탭은 그대로 전체 회의다.
    assert.deepEqual(['all', 'department', 'me'].map((tab) => utils.parseAbsentOnly('true', tab)), [true, true, false])
    assert.equal(utils.parseTab(null), 'all')
    assert.equal(utils.toListSearch({ tab: 'department', page: 1, absentOnly: true }).toString(), 'tab=department&absentOnly=true')
  })

  await check('상태 배지: 예정됨·진행 중은 회의 상태, 끝난 회의는 AI 요약 상태 하나', () => {
    assert.deepEqual(sample.map((meeting) => utils.getStatusBadge(meeting)), [
      { kind: 'meeting', status: 'scheduled' },
      { kind: 'meeting', status: 'live' },
      { kind: 'summary', status: 'waiting' },
      { kind: 'summary', status: 'summarizing' },
      { kind: 'summary', status: 'done' },
      { kind: 'summary', status: 'failed' },
      { kind: 'summary', status: 'waiting' },
    ])
    assert.deepEqual(utils.getStatusBadge({ meetingStatus: 'ENDED', minuteStatus: 'UNKNOWN' }), { kind: 'summary', status: 'waiting' })
    assert.deepEqual(utils.getStatusBadge({ meetingStatus: 'SCHEDULED', minuteStatus: 'COMPLETED' }), { kind: 'meeting', status: 'scheduled' }, '예정 회의는 AI 배지 없음')
    assert.deepEqual(utils.getStatusBadge({ meetingStatus: 'IN_PROGRESS', minuteStatus: 'PROCESSING' }), { kind: 'meeting', status: 'live' }, '진행 중 회의는 AI 배지 없음')
    assert.equal(utils.getStatusBadge({ meetingStatus: 'CANCELED' }), null)
    assert.equal(utils.getStatusBadge({}), null)
  })

  await check('장소: meetingRoomName, 없으면 location, 빈 문자열·공백은 없음으로', () => {
    assert.deepEqual(sample.map((meeting) => utils.formatPlace(meeting)), PLACES)
    assert.equal(utils.formatPlace({ meetingRoomName: ' 본사 4층 중회의실 ', location: '사내 카페' }), '본사 4층 중회의실')
    for (const none of [{}, { meetingRoomName: null, location: null }, { meetingRoomName: '', location: '  ' }, { meetingRoomName: 3, location: {} }]) {
      assert.equal(utils.formatPlace(none), '—', JSON.stringify(none))
    }
  })

  await check('일시는 서버 시각 그대로(마이크로초 포함 문자열도)', () => {
    assert.equal(utils.formatStartAt('2026-12-20T09:05:00'), '2026.12.20 09:05')
    assert.equal(utils.formatStartAt('2026-12-03T21:50:41.141239'), '2026.12.03 21:50')
    assert.equal(utils.formatStartAt('2026-01-02T23:59'), '2026.01.02 23:59')
    assert.equal(utils.formatStartAt(null), '—')
    assert.equal(utils.formatStartAt('garbage'), '—')
  })

  await check('내 역할 값(HOST 주최자, ATTENDEE 참여자, 그 밖은 역할 없음)', () => {
    assert.equal(utils.toRoleBadge('HOST'), 'host')
    assert.equal(utils.toRoleBadge('ATTENDEE'), 'attendee')
    for (const none of [null, undefined, '', 'PENDING', 'DECLINED', 'INVITED', 'host', 'attendee', 'GUEST', 'toString', 'hasOwnProperty', 1, {}]) {
      assert.equal(utils.toRoleBadge(none), null, String(none))
    }
  })

  const { getOverviewMeetings } = await server.ssrLoadModule('/src/features/meeting/api/overviewApi.js')
  const { default: client } = await server.ssrLoadModule('/src/features/minutes/api/client.js')
  const tokenStorage = await server.ssrLoadModule('/src/shared/api/tokenStorage.js')
  const sharedApi = await server.ssrLoadModule('/src/shared/api/index.js')
  const calls = []
  let respond
  client.defaults.adapter = async (config) => {
    calls.push({ url: client.getUri(config), auth: config.headers.get('Authorization') })
    return respond(config)
  }
  const pageBody = (content, extra = {}) => ({
    status: 200,
    message: '요청이 성공적으로 처리되었습니다.',
    data: { content, page: 0, size: 10, totalElements: content.length, totalPages: content.length ? 1 : 0, hasNext: false, ...extra },
  })

  await check('탭별 API 경로·page/size·공통 Bearer, 쪽마다 한 번만 요청하고 받은 목록을 그대로 돌려줌', async () => {
    tokenStorage.saveAccessToken(FAKE_TOKEN)
    respond = (config) => reply(config, 200, pageBody(sample))
    const expected = { all: '/api/overview?page=0&size=10', me: '/api/overview/me?page=0&size=10', department: '/api/overview/department?page=2&size=10' }
    for (const [tab, url] of Object.entries(expected)) {
      calls.length = 0
      const pageData = await getOverviewMeetings({ tab, page: tab === 'department' ? 2 : 0, size: 10 })
      assert.equal(calls.length, 1, '회의별 추가 요청이 없어야 합니다')
      assert.equal(calls[0].url, url)
      assert.equal(calls[0].auth, `Bearer ${FAKE_TOKEN}`)
      assert.deepEqual(pageData.content, sample, '역할 없는 회의도 거르지 않습니다')
      assert.equal(pageData.totalPages, 1)
    }
    calls.length = 0
    await getOverviewMeetings({ tab: 'department', page: 1, size: 10, sort: { sortBy: 'location', direction: 'desc' }, absentOnly: true })
    assert.equal(calls[0].url, '/api/overview/department?page=1&size=10&sortBy=location&direction=desc&absentOnly=true')
    calls.length = 0
    await getOverviewMeetings({ tab: 'all', page: 0, size: 10, sort: null, absentOnly: false })
    assert.equal(calls[0].url, '/api/overview?page=0&size=10', '기본 순서·미참석 해제면 선택 값을 보내지 않음')
    // 검색어는 앞뒤 공백을 빼서 보내고, 비거나 공백뿐이면 보내지 않는다. 세 탭 모두 같은 이름(keyword)이다.
    for (const blank of ['', '   ', undefined, null]) {
      calls.length = 0
      await getOverviewMeetings({ tab: 'all', page: 0, size: 10, keyword: blank })
      assert.equal(calls[0].url, '/api/overview?page=0&size=10', JSON.stringify(blank))
    }
    const keywordPaths = { all: '/api/overview', me: '/api/overview/me', department: '/api/overview/department' }
    for (const [tab, path] of Object.entries(keywordPaths)) {
      calls.length = 0
      await getOverviewMeetings({ tab, page: 0, size: 10, keyword: '  분기 계획 ' })
      assert.equal(calls.length, 1)
      assert.equal(calls[0].url, `${path}?page=0&size=10&keyword=${encodeURIComponent('분기 계획').replaceAll('%20', '+')}`)
    }
    calls.length = 0
    await getOverviewMeetings({ tab: 'department', page: 1, size: 10, sort: { sortBy: 'title', direction: 'asc' }, absentOnly: true, keyword: '회고' })
    assert.equal(calls[0].url, `/api/overview/department?page=1&size=10&sortBy=title&direction=asc&absentOnly=true&keyword=${encodeURIComponent('회고')}`)
    // 탭별 건수(size=1)와 헤더 입장 확인(내 회의 size=1)도 같은 함수로 묻는다.
    calls.length = 0
    await getOverviewMeetings({ tab: 'me', page: 0, size: 1, keyword: '회고' })
    assert.equal(calls[0].url, `/api/overview/me?page=0&size=1&keyword=${encodeURIComponent('회고')}`)
    // 다음 쪽도 같은 정렬 값으로 서버에 묻는다(쪽 경계의 순서는 서버가 정함). 세 탭 · 두 방향.
    const paths = { all: '/api/overview', me: '/api/overview/me', department: '/api/overview/department' }
    for (const [tab, path] of Object.entries(paths)) {
      for (const direction of ['asc', 'desc']) {
        calls.length = 0
        await getOverviewMeetings({ tab, page: 1, size: 10, sort: { sortBy: 'meetingStatus', direction } })
        assert.equal(calls[0].url, `${path}?page=1&size=10&sortBy=meetingStatus&direction=${direction}`)
      }
    }
  })

  await check('성공 응답 형식이 다르거나 HTML이면 오류', async () => {
    respond = (config) => reply(config, 200, { status: 200, data: { items: [] }, message: 'ok' })
    let error = await rejection(getOverviewMeetings({ tab: 'all', page: 0, size: 10 }))
    assert.equal(error.code, 'INVALID_RESPONSE')
    respond = (config) => reply(config, 200, { content: [] })
    error = await rejection(getOverviewMeetings({ tab: 'all', page: 0, size: 10 }))
    assert.equal(error.code, 'INVALID_RESPONSE')
    respond = (config) => reply(config, 200, '<!doctype html><html></html>', 'text/html')
    error = await rejection(getOverviewMeetings({ tab: 'all', page: 0, size: 10 }))
    assert.equal(error.code, 'API_RESPONSE_NOT_JSON')
  })

  await check('401·500·네트워크 오류는 화면 문구에 쓸 status·code를 남김', async () => {
    let unauthorized = 0
    sharedApi.setUnauthorizedHandler(() => { unauthorized += 1 })
    respond = (config) => reply(config, 401, { status: 401, message: '요청 처리에 실패했습니다.', data: { code: 'TOKEN_EXPIRED', detail: '' } })
    let error = await rejection(getOverviewMeetings({ tab: 'me', page: 0, size: 10 }))
    assert.equal(error.status, 401)
    assert.equal(error.code, 'TOKEN_EXPIRED')
    assert.equal(unauthorized, 1)
    assert.equal(tokenStorage.getAccessToken(), null)
    sharedApi.setUnauthorizedHandler(null)
    respond = (config) => reply(config, 500, { status: 500, message: '서버 오류', data: { code: 'INTERNAL_ERROR', detail: null } })
    error = await rejection(getOverviewMeetings({ tab: 'all', page: 0, size: 10 }))
    assert.equal(error.status, 500)
    assert.equal(error.code, 'INTERNAL_ERROR')
    respond = (config) => { throw new axios.AxiosError('Network Error', axios.AxiosError.ERR_NETWORK, config, {}) }
    error = await rejection(getOverviewMeetings({ tab: 'all', page: 0, size: 10 }))
    assert.equal(error.status, 0)
  })

  await check('취소한 요청은 취소 오류', async () => {
    const controller = new AbortController()
    controller.abort()
    respond = (config) => reply(config, 200, pageBody(sample))
    const error = await rejection(getOverviewMeetings({ tab: 'all', page: 0, size: 10 }, { signal: controller.signal }))
    assert.ok(axios.isCancel(error))
  })

  await check('목록: 표와 카드에 모든 회의·장소·상태 배지·작업 버튼, 정상 응답에는 「—」 장소 없음', () => {
    const { table, cards } = splitViews(renderList(sample))
    for (const view of [table, cards]) {
      for (const meeting of sample) assert.equal(count(view, `>${meeting.title}<`), 1, meeting.title)
      for (const place of new Set(PLACES)) assert.equal(count(view, `>${place}<`), PLACES.filter((value) => value === place).length, place)
      assert.equal(count(view, '>종료<'), 0, '종료는 AI 요약 상태 배지로 나타냄')
      assert.equal(count(view, '>AI 요약 대기<'), 2, 'PENDING과 null')
      for (const label of ['예정됨', '진행 중', 'AI 요약 중', 'AI 요약 완료', 'AI 요약 실패']) assert.equal(count(view, `>${label}<`), 1, label)
      assert.equal(count(view, '>일정 보기<'), 1)
      assert.equal(count(view, '>회의실 입장<'), 1)
      assert.deepEqual(enterStates(view), ['on'], '참여자인 진행 중 회의는 누를 수 있음')
      assert.deepEqual(detailStates(view), ['on'], '주최한 예정 회의는 누를 수 있음')
      assert.ok(view.includes('2026.12.20 09:05'))
      // AI 요약이 완료된 끝난 회의(15)에만 PDF 내보내기 자리. 역할이 없어 비활성이고 사유를 함께 둔다.
      assert.deepEqual(pdfStates(view), ['off'])
      assert.equal(count(view, '역할이 없는 회의는 내보낼 수 없어요'), 2, 'title과 화면 읽기 글자')
    }
    assert.ok(table.includes('role="table"'))
    // 장소 칸(셋째 칸)에 「—」가 없어야 한다.
    const placeCells = table.split('role="row"').slice(2)
      .map((row) => row.split(/<span role="cell"[^>]*>/)[3].replace(/<[^>]+>/g, ''))
    assert.deepEqual(placeCells, PLACES)
    // 상태 칸(다섯째 칸)은 배지 하나다.
    const statusCells = table.split('role="row"').slice(2)
      .map((row) => row.split(/<span role="cell"[^>]*>/)[5].replace(/<[^>]+>/g, ''))
    assert.deepEqual(statusCells, ['예정됨', '진행 중', 'AI 요약 대기', 'AI 요약 중', 'AI 요약 완료', 'AI 요약 실패', 'AI 요약 대기'])
    // 표의 작업 버튼은 칸 너비를 채운다(카드는 글자 폭). 일정 보기·회의실 입장·PDF 내보내기
    assert.equal(count(table, 'fullWidth'), 3)
    assert.equal(count(cards, 'fullWidth'), 0)
  })

  await check('공통 상태 배지 회귀: 회의 상태는 main과 같고, AI 요약 대기 글자만 바뀜', async () => {
    const { default: MeetingStatusBadge } = await server.ssrLoadModule('/src/shared/components/MeetingStatusBadge/index.js')
    const { default: AiSummaryStatusBadge } = await server.ssrLoadModule('/src/shared/components/AiSummaryStatusBadge/index.js')
    const text = (element) => renderToStaticMarkup(element).replace(/<[^>]+>/g, '')
    assert.deepEqual(['scheduled', 'live', 'recording'].map((status) => text(createElement(MeetingStatusBadge, { status }))), ['예정됨', '진행 중', '녹음 중'])
    assert.deepEqual(['waiting', 'summarizing', 'done', 'failed'].map((status) => text(createElement(AiSummaryStatusBadge, { status }))), ['AI 요약 대기', 'AI 요약 중', 'AI 요약 완료', 'AI 요약 실패'])
    const tableClass = renderToStaticMarkup(createElement(MeetingStatusBadge, { status: 'scheduled', size: 'table' }))
    assert.match(tableClass, /class="[^"]*table[^"]*"/, '표 안 배지는 기존처럼 너비 100 클래스')
    const warn = console.warn
    console.warn = () => {}
    try {
      assert.equal(renderToStaticMarkup(createElement(MeetingStatusBadge, { status: 'ended' })), '', '종료 배지는 없음')
      assert.equal(renderToStaticMarkup(createElement(MeetingStatusBadge, { status: 'canceled' })), '')
      assert.equal(renderToStaticMarkup(createElement(AiSummaryStatusBadge, { status: 'unknown' })), '')
    } finally {
      console.warn = warn
    }
  })

  await check('목록: 내 역할을 표와 카드에 같은 규칙으로(주최자·참여자·「—」), 기본 참여자 없음', () => {
    const { table, cards } = splitViews(renderList(sample))
    for (const view of [table, cards]) {
      assert.equal(count(view, '>주최자<'), HOST_ROWS)
      assert.equal(count(view, '>참여자<'), ATTENDEE_ROWS, 'myRole이 ATTENDEE인 회의만 참여자')
      assert.equal(count(view, '>—<'), NO_ROLE_ROWS, 'null·없음·모르는 값은 「—」')
    }
    assert.equal(count(cards, '내 역할'), sample.length)
    // 행마다 역할 칸이 제자리에 있는지: 머리 행을 빼고 행 순서대로 둘째 칸의 글자를 읽는다.
    const roleCells = table.split('role="row"').slice(2)
      .map((row) => row.split(/<span role="cell"[^>]*>/)[2].replace(/<[^>]+>/g, ''))
    assert.deepEqual(roleCells, ['주최자', '참여자', '—', '—', '—', '—', '—'])
  })

  await check('목록: 역할이 모두 없을 때도 모든 행을 그리고 참여자로 보이지 않음, 입장·일정 보기 버튼은 비활성', () => {
    const noRoles = sample.map(({ myRole: _ignored, ...meeting }) => ({ ...meeting, myRole: null }))
    const { table, cards } = splitViews(renderList(noRoles))
    for (const view of [table, cards]) {
      assert.ok(!view.includes('주최자') && !view.includes('참여자'))
      assert.equal(count(view, '>—<'), sample.length)
    }
    assert.equal(count(table, 'role="row"'), sample.length + 1, '머리 행 + 회의 행')
    assert.equal(count(cards, '<li'), sample.length)
    // 역할이 없는(미초대·대기·거절) 회의는 같은 자리에 비활성 「회의실 입장」·「일정 보기」만 둔다.
    for (const view of [table, cards]) {
      assert.deepEqual(enterStates(view), ['off'])
      assert.deepEqual(detailStates(view), ['off'])
      assert.equal(count(view, '>진행 중<'), 1)
    }
    const roleCases = ['HOST', 'ATTENDEE', null, undefined, 'PENDING', 'DECLINED']
    const expected = ['on,on', 'on,on', 'off,off', 'off,off', 'off,off', 'off,off']
    const enter = roleCases.map((myRole) => enterStates(renderList([{ ...sample[1], myRole }])).join(','))
    assert.deepEqual(enter, expected, '회의실 입장(표·카드): 주최자·수락한 참여자만 누를 수 있음')
    const detail = roleCases.map((myRole) => detailStates(renderList([{ ...sample[0], myRole }])).join(','))
    assert.deepEqual(detail, expected, '일정 보기(표·카드): 주최자·수락한 참여자만 누를 수 있음')
    // 예정 회의에는 입장 버튼, 진행 중 회의에는 일정 보기, 종료 회의에는 둘 다 없음(역할과 무관)
    for (const myRole of ['HOST', null]) {
      assert.deepEqual(enterStates(renderList([{ ...sample[0], myRole }])), [])
      assert.deepEqual(detailStates(renderList([{ ...sample[1], myRole }])), [])
      const ended = renderList([{ ...sample[2], myRole }])
      assert.deepEqual([...enterStates(ended), ...detailStates(ended)], [])
    }
  })

  await check('PDF 내보내기: AI 요약 완료된 끝난 회의만, 배포됨 + 내 역할이면 켜지고 아니면 사유와 함께 비활성, 링크 없음', () => {
    const ended = { ...sample[4], myRole: 'HOST', minutesPublished: true }
    const cases = [
      [ended, ['on', 'on']],
      [{ ...ended, myRole: 'ATTENDEE' }, ['on', 'on']],
      [{ ...ended, minutesPublished: false }, ['off', 'off']],
      [{ ...ended, minutesPublished: undefined }, ['off', 'off']],
      [{ ...ended, minutesPublished: 'true' }, ['off', 'off']],
      [{ ...ended, myRole: null }, ['off', 'off']],
      [{ ...ended, myRole: 'PENDING' }, ['off', 'off']],
      [{ ...ended, myRole: undefined }, ['off', 'off']],
      [{ ...ended, meetingId: 'x' }, ['off', 'off']],
      [{ ...sample[2], minutesPublished: true, myRole: 'HOST' }, []],
      [{ ...sample[3], minutesPublished: true, myRole: 'HOST' }, []],
      [{ ...sample[5], minutesPublished: true, myRole: 'HOST' }, []],
      [{ ...sample[6], minutesPublished: true, myRole: 'HOST' }, []],
      [{ ...sample[0], minuteStatus: 'COMPLETED', minutesPublished: true }, []],
      [{ ...sample[1], minuteStatus: 'COMPLETED', minutesPublished: true }, []],
    ]
    for (const [meeting, expected] of cases) {
      const html = renderList([meeting])
      assert.deepEqual(pdfStates(html), expected, `${meeting.meetingStatus}/${meeting.minuteStatus}/${meeting.myRole}/${meeting.minutesPublished}`)
      assert.ok(!html.includes('href='), '가짜 링크 없음')
    }
    const NOT_PUBLISHED = '회의록이 아직 배포되지 않았어요'
    const NO_ROLE = '역할이 없는 회의는 내보낼 수 없어요'
    const on = renderList([ended])
    assert.ok(on.includes('picture_as_pdf'))
    assert.ok(!on.includes(NOT_PUBLISHED) && !on.includes(NO_ROLE), '켜진 버튼에는 사유 없음')
    assert.ok(!on.includes('role="alert"'), '처음에는 오류 문구 없음')
    for (const unpublished of [false, undefined]) {
      const html = renderList([{ ...ended, minutesPublished: unpublished }])
      assert.equal(count(html, NOT_PUBLISHED), 4, '표·카드의 title과 화면 읽기 글자')
      assert.match(html, new RegExp(`title="${NOT_PUBLISHED}"`))
    }
    const noRole = renderList([{ ...ended, myRole: null }])
    assert.equal(count(noRole, NO_ROLE), 4, '표·카드의 title과 화면 읽기 글자')
    assert.ok(!noRole.includes(NOT_PUBLISHED), '역할이 없으면 역할 사유가 먼저')
    assert.ok(!renderList([ended]).includes('아직 준비 중이에요'))
  })

  await check('MeetingRow 회귀: 역할 있으면 배지, 없으면 칸을 남기고 「—」', () => {
    const base = { title: 'T', onTitleClick: () => {}, location: 'L', datetime: 'D', status: null, action: null }
    const cells = (html) => html.match(/role="cell"/g)?.length ?? 0
    const host = renderToStaticMarkup(createElement(MeetingRow, { ...base, role: 'host' }))
    const attendee = renderToStaticMarkup(createElement(MeetingRow, { ...base, role: 'attendee' }))
    const none = renderToStaticMarkup(createElement(MeetingRow, base))
    const nullRole = renderToStaticMarkup(createElement(MeetingRow, { ...base, role: null }))
    assert.ok(host.includes('>주최자<') && !host.includes('참여자') && !host.includes('—'))
    assert.ok(attendee.includes('>참여자<') && !attendee.includes('주최자') && !attendee.includes('—'))
    for (const html of [none, nullRole]) {
      assert.ok(!html.includes('주최자') && !html.includes('참여자'))
      assert.equal(count(html, '>—<'), 1)
      assert.equal(cells(html), 6, '열 너비가 유지되도록 역할 칸을 남깁니다')
    }
    assert.equal(cells(host), 6)
    const header = renderToStaticMarkup(createElement(MeetingRowHeader))
    assert.equal(header.match(/role="columnheader"/g).length, 6)
    assert.ok(header.includes('내 역할'))
    // 칸보다 긴 회의명·장소·일시는 말줄임표로 자르므로, 글자일 때 마우스를 올리면 전체가 보이게 title을 단다.
    const long = '2027 상반기 전사 로드맵 수립을 위한 부서별 우선순위 조율 워크숍'
    const titled = renderToStaticMarkup(createElement(MeetingRow, { ...base, title: long, location: '스타벅스 가산에스케이점' }))
    assert.ok(titled.includes(`title="${long}"`) && titled.includes(`>${long}</button>`))
    assert.ok(titled.includes('title="스타벅스 가산에스케이점"') && titled.includes('title="D"'))
    const nodeTitle = renderToStaticMarkup(createElement(MeetingRow, { ...base, title: createElement('b', null, 'N') }))
    assert.ok(!/<button[^>]*title=/.test(nodeTitle), '글자가 아니면 title 없음')
  })

  await check('표 머리: 여섯 열 모두 정렬 메뉴 버튼, 정렬한 열만 aria-sort와 방향 표시', async () => {
    const header = (html) => html.slice(html.indexOf('role="table"'), html.indexOf('role="table"') + html.slice(html.indexOf('role="table"')).indexOf('</div>'))
    const plain = header(renderList(sample))
    assert.equal(count(plain, 'role="columnheader"'), 6)
    assert.equal(count(plain, 'aria-expanded="false"'), 6, '열마다 TableFilterButton')
    for (const label of ['회의명', '내 역할', '장소', '일시', '상태', '작업']) assert.ok(plain.includes(`aria-label="${label} 정렬, 현재 기본 순서"`), label)
    assert.ok(!plain.includes('aria-sort'), '기본 순서에는 aria-sort 없음')
    assert.ok(!plain.includes('arrow_upward') && !plain.includes('arrow_downward'))
    const sorted = header(renderList(sample, { sortBy: 'startAt', direction: 'desc' }))
    assert.equal(count(sorted, 'aria-sort='), 1)
    assert.match(sorted, /aria-sort="descending"[^>]*>일시/)
    assert.ok(sorted.includes('aria-label="일시 정렬, 현재 내림차순"'))
    assert.equal(count(sorted, 'arrow_downward'), 1)
    const ascending = header(renderList(sample, { sortBy: 'myRole', direction: 'asc' }))
    assert.match(ascending, /aria-sort="ascending"[^>]*>내 역할/)
    assert.equal(count(ascending, 'arrow_upward'), 1)
  })

  await check('목록: 정렬을 골라도 받은 순서 그대로 그림(진행 중 고정은 서버 몫, 화면에서 다시 정렬하지 않음)', () => {
    const live = (meetingId, title, myRole) => ({ ...sample[1], meetingId, title, myRole })
    const shuffled = [sample[4], sample[1], sample[6], sample[0], sample[3], sample[2], sample[5]]
    // 서버가 진행 중 여러 건을 맨 위에 둔 쪽, 진행 중이 없는 쪽(둘째 쪽 등)
    const pinnedMany = [live(91, '진행 중 가', 'HOST'), live(92, '진행 중 나', null), ...sample.filter((meeting) => meeting.meetingStatus !== 'IN_PROGRESS')]
    const noLive = sample.filter((meeting) => meeting.meetingStatus !== 'IN_PROGRESS').reverse()
    // 서버 기본 순서(오너 결정): 내 진행 중 → 내 예정 → 남의 진행 중 → 남의 예정 → 종료
    const myFirst = [
      live(91, '내 진행 중', 'HOST'),
      { ...sample[0], meetingId: 93, title: '내 예정', myRole: 'ATTENDEE' },
      live(92, '남의 진행 중', null),
      { ...sample[0], meetingId: 94, title: '남의 예정', myRole: null },
      ...sample.filter((meeting) => meeting.meetingStatus === 'ENDED'),
    ]
    for (const rows of [shuffled, pinnedMany, noLive, myFirst]) {
      for (const sort of [null, { sortBy: 'title', direction: 'asc' }, { sortBy: 'startAt', direction: 'desc' }]) {
        const { table, cards } = splitViews(renderList(rows, sort))
        const order = (view) => rows.map((meeting) => view.indexOf(`>${meeting.title}<`))
        for (const positions of [order(table), order(cards)]) {
          assert.ok(positions.every((position) => position >= 0), '모든 회의를 그림')
          assert.deepEqual([...positions].sort((a, b) => a - b), positions, JSON.stringify(sort))
        }
      }
    }
    // 진행 중 두 건: 역할 있는 회의는 누를 수 있고, 없는 회의는 비활성(표 다음 카드 순)
    assert.deepEqual(enterStates(renderList(pinnedMany)), ['on', 'off', 'on', 'off'])
    assert.deepEqual(enterStates(renderList(myFirst)), ['on', 'off', 'on', 'off'])
    assert.deepEqual(detailStates(renderList(myFirst)), ['on', 'off', 'on', 'off'], '내 예정은 누를 수 있고 남의 예정은 비활성')
    assert.deepEqual(enterStates(renderList(noLive)), [])
  })

  await check('카드 배치: 같은 정렬을 고르는 목록(기본 순서 + 여섯 열 × 두 방향)', () => {
    const html = renderList(sample, { sortBy: 'title', direction: 'asc' })
    const select = html.slice(html.indexOf('<select'), html.indexOf('</select>'))
    assert.ok(select.includes('aria-label="회의 목록 정렬"'))
    assert.equal(count(select, '<option'), 13)
    assert.ok(select.includes('>기본 순서<') && select.includes('>회의명 오름차순<') && select.includes('>작업 내림차순<'))
    assert.match(select, /<option value="title:asc" selected="">/)
    const plain = renderList(sample)
    assert.match(plain.slice(plain.indexOf('<select')), /<option value="default" selected="">/)
  })

  await check('MeetingRowHeader 회귀: props 없으면 기존과 같음, filters가 있으면 열 이름도 누를 수 있음', async () => {
    const { default: TableFilterButton } = await server.ssrLoadModule('/src/shared/components/TableFilterButton/index.js')
    const plain = renderToStaticMarkup(createElement(MeetingRowHeader))
    assert.ok(!plain.includes('aria-sort') && !plain.includes('button'))
    assert.ok(!/headerCellPressable/.test(plain))
    const withFilter = renderToStaticMarkup(createElement(MeetingRowHeader, {
      filters: { '내 역할': createElement(TableFilterButton, { label: '내 역할 필터' }) },
      sorts: { '내 역할': 'ascending' },
    }))
    assert.equal(count(withFilter, 'headerCellPressable'), 1)
    assert.match(withFilter, /aria-sort="ascending"[^>]*>내 역할<button/)
  })

  await check('/meetings 경로: RequireAuth·WorkspaceLayout 안의 회의 목록 화면, 버튼·링크 대상은 기존 경로', async () => {
    const loaded = await server.ssrLoadModule('/src/app/router.js')
    router = loaded.router
    const matches = matchRoutes(router.routes, '/meetings')
    assert.deepEqual(matches.slice(0, 2).map(({ route }) => route.element.type.name), ['RequireAuth', 'WorkspaceLayout'])
    const element = matches.at(-1).route.element
    assert.equal(element.props.children[0].type.name, 'MeetingListPage')
    assert.equal(element.props.children[1], null, 'VITE_USE_MOCK=false이면 예시 목록 없음')
    assert.equal(matchRoutes(router.routes, '/meetings/15/minutes').at(-1).route.element.type.name, 'MeetingMinutesPage')
    const { meetingMinutesPath, meetingDetailPath, meetingRoomPath } = await server.ssrLoadModule('/src/routes.js')
    assert.equal(meetingMinutesPath(15), '/meetings/15/minutes')
    // 목록의 버튼·링크는 main에 있는 경로로만 간다(대상 화면은 각 담당 기능). 모르는 경로(*)로 빠지지 않음.
    const routeOf = (url) => matchRoutes(router.routes, url).at(-1).route.path
    assert.equal(routeOf(meetingDetailPath(11)), 'meetings/:meetingId', '일정 보기')
    assert.equal(routeOf(meetingRoomPath(12)), 'meetings/:meetingId/room', '회의실 입장')
    assert.equal(routeOf(meetingMinutesPath(15)), '/meetings/:meetingId/minutes', '회의명')
    assert.equal(routeOf('/meetings/new'), 'meetings/new', '새 회의 예약(빈 목록)')
  })

  console.log(`PASS: 회의 목록 검사 ${passed}건`)
} finally {
  router?.dispose()
  await server.close()
}
