import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import axios from 'axios'
import { createServer } from 'vite'
import { matchRoutes } from 'react-router'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { getMeetingMinutesMock } from '../src/features/minutes/api/meetingMinutesMock.js'
import { getMinutesView } from '../src/features/minutes/services/minutesStatus.js'

// 실제 자격증명 대신 의미 없는 가짜 문자열로 공통 getter의 Bearer 전달만 확인한다.
const FAKE_TOKEN_A = 'fake-token-a'
const FAKE_TOKEN_B = 'fake-token-b'
const FAKE_STORED_TOKEN = 'fake-token-stored'
const LOGIN_TEXT = { title: '로그인이 필요해요', description: '다시 로그인한 뒤 이용해 주세요.', retryable: false }
const RETRYABLE_TEXT = { title: '회의 기록을 불러오지 못했어요', description: '잠시 후 다시 시도해 주세요.', retryable: true }

// 공통 apiClient의 401 처리 계약은 로그인 연동(F-001-003, #48) 전후로 다르다.
// - 연동 전: 처리기가 등록돼 있으면 인증 경로가 아닌 요청의 401마다 한 번 부른다.
// - 연동 후: data.code가 TOKEN_EXPIRED, INVALID_TOKEN일 때만 저장된 토큰을 지우고 한 번 부른다. 그 밖의 401은 부르지 않고 토큰도 남긴다.
// 연동이 더한 토큰 저장 모듈이 있으면 연동 후 계약을 검사한다. 회의록 화면의 계약(401이면 코드와 관계없이 로그인 안내)은 두 경우가 같다.
const AUTH_STORE_CONTRACT = existsSync(new URL('../src/shared/api/tokenStorage.js', import.meta.url))
const SHARED_401_CONTRACT = AUTH_STORE_CONTRACT ? 'F-001-003 token store' : 'before F-001-003'
const TOKEN_LOGOUT_CODES = ['TOKEN_EXPIRED', 'INVALID_TOKEN']
const expectedUnauthorizedCalls = (code) => (!AUTH_STORE_CONTRACT || TOKEN_LOGOUT_CODES.includes(code) ? 1 : 0)

// 연동 후의 공통 apiClient는 브라우저 localStorage에서 토큰을 읽고 지운다. Node 실행 옵션과 관계없이 브라우저처럼 동작하도록 메모리 저장소를 둔다.
const memoryStorage = new Map()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key) => (memoryStorage.has(key) ? memoryStorage.get(key) : null),
    setItem: (key, value) => {
      memoryStorage.set(key, String(value))
    },
    removeItem: (key) => {
      memoryStorage.delete(key)
    },
    clear: () => {
      memoryStorage.clear()
    },
  },
})

// Axios 기본 어댑터처럼 2xx가 아니면 응답을 담은 AxiosError로 거절한다.
function reply(config, status, data, contentType = 'application/json') {
  const response = { status, statusText: String(status), headers: { 'content-type': contentType }, config, data }
  if (config.validateStatus(status)) return response
  const code = status >= 500 ? axios.AxiosError.ERR_BAD_RESPONSE : axios.AxiosError.ERR_BAD_REQUEST
  throw new axios.AxiosError(`Request failed with status code ${status}`, code, config, {}, response)
}

const failure = (status, code, detail = null) => ({ status, message: '요청에 실패했습니다', data: { code, detail } })
const rejection = (promise) => promise.then(() => assert.fail('request should reject'), (error) => error)

const views = await Promise.all([1, 2, 3, 4, 5, 6, 7].map((id) => getMeetingMinutesMock(id)))
const transcriptStatuses = ['DONE', 'PROCESSING', 'FAILED', 'DONE', null, null, 'DONE']
const screenStates = ['completed', 'processing', 'failed', 'pending', 'scheduled', 'inProgress', 'completed']
for (const [index, view] of views.entries()) {
  assert.deepEqual(Object.keys(view.transcript).sort(), ['content', 'status'])
  assert.equal(view.transcript.status, transcriptStatuses[index])
  if (view.transcript.status === 'DONE') {
    assert.equal(typeof view.transcript.content, 'string')
    assert.ok(view.transcript.content.includes('\n'))
  } else {
    assert.equal(view.transcript.content, null)
  }
  assert.equal(getMinutesView(view), screenStates[index])
  assert.equal(view.viewer.canEdit, index === 0)
  assert.equal(view.viewer.canPublish, index === 0)
  if ([0, 6].includes(index)) assert.equal(view.minutes.content.type, 'doc')
  else assert.equal(view.minutes.content, null)
}
assert.deepEqual(views[0].minutes.content, views[6].minutes.content)
assert.ok(views[6].minutes.publishedAt)
views[0].transcript.content = '변경'
assert.notEqual((await getMeetingMinutesMock(1)).transcript.content, '변경')
await assert.rejects(getMeetingMinutesMock(403), { status: 403, code: 'MEETING_ACCESS_DENIED' })
await assert.rejects(getMeetingMinutesMock(404), { status: 404, code: 'MEETING_NOT_FOUND' })
const controller = new AbortController()
const cancelled = getMeetingMinutesMock(1, { signal: controller.signal })
controller.abort()
await assert.rejects(cancelled, { name: 'AbortError' })

for (const useMock of ['true', 'false']) {
  const server = await createServer({
    envDir: false,
    define: {
      'import.meta.env.VITE_USE_MOCK': JSON.stringify(useMock),
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/api'),
      // VITE_DEV_MEMBER_ID가 남아 있어도 X-Member-Id를 보내지 않는지 확인하려고 값을 둔다.
      'import.meta.env.VITE_DEV_MEMBER_ID': JSON.stringify('1'),
    },
    server: { middlewareMode: true, watch: null },
    appType: 'custom',
    plugins: [{
      name: 'minutes-check-memory-router',
      enforce: 'pre',
      transform(source, id) {
        // 실제 선언을 그대로 읽되 브라우저 전역 없이 라우트 트리를 검사한다.
        if (id.endsWith('/src/app/router.js')) {
          return source.replaceAll('createBrowserRouter', 'createMemoryRouter')
        }
      },
    }],
  })
  let router
  try {
    const loaded = await server.ssrLoadModule('/src/app/router.js')
    router = loaded.router
    const minutesMatches = matchRoutes(router.routes, '/meetings/1/minutes')
    assert.deepEqual(minutesMatches.map(({ route }) => route.element.type.name), [
      'RequireAuth', 'WorkspaceLayout', 'MeetingMinutesPage',
    ])
    assert.equal(minutesMatches.at(-1).params.meetingId, '1')
    for (const path of ['/', '/login', '/signup', '/onboarding/profile', '/meetings', '/meetings/new', '/meetings/1', '/meetings/1/room', '/calendar', '/profile']) {
      assert.ok(matchRoutes(router.routes, path)?.length, `route: ${path}`)
    }
    const list = matchRoutes(router.routes, '/meetings').at(-1).route.element
    assert.equal(list.props.children[1]?.type.name ?? null, useMock === 'true' ? 'MinutesExamples' : null)

    if (useMock === 'true') {
      // 문서 제목은 페이지 h1·카드 h2 아래 단계(h3부터)로 그리고, 표 머리 칸의 scope는 고정하지 않는다.
      const { default: MinutesDocument } = await server.ssrLoadModule('/src/features/minutes/components/MinutesDocument.jsx')
      const text = (value) => ({ type: 'text', text: value })
      const html = renderToStaticMarkup(createElement(MinutesDocument, { content: { type: 'doc', content: [
        { type: 'heading', attrs: { level: 1 }, content: [text('제목 1')] },
        { type: 'heading', attrs: { level: 6 }, content: [text('제목 6')] },
        { type: 'table', content: [{ type: 'tableRow', content: [{ type: 'tableHeader', content: [text('머리')] }] }] },
      ] } }))
      assert.match(html, /<h3[^>]*>.*제목 1.*<\/h3>/)
      assert.match(html, /<h6[^>]*>.*제목 6.*<\/h6>/)
      assert.doesNotMatch(html, /<h[12][\s>]/)
      assert.match(html, /<th>/)

      // 제목 아래 첫 줄은 일시 · 호스트 · 참석자, 다음 줄은 장소(회의실 이름, 없으면 직접 입력한 장소)다.
      // 값이 없거나 공백이면 그 항목과 구분자를 빼고, null·undefined를 글자로 그리지 않는다.
      const { formatHostName, formatPlace } = await server.ssrLoadModule('/src/features/minutes/services/formatMinutesView.js')
      assert.equal(formatHostName({ participantId: 10, name: ' 홍길동 ' }), '홍길동')
      for (const host of [null, undefined, {}, { name: null }, { name: '  ' }]) assert.equal(formatHostName(host), '')
      assert.equal(formatPlace({ roomName: '본사 4층 중회의실', location: '외부 카페' }), '본사 4층 중회의실')
      assert.equal(formatPlace({ roomName: null, location: ' 외부 카페 ' }), '외부 카페')
      assert.equal(formatPlace({ roomName: '  ', location: '외부 카페' }), '외부 카페')
      for (const meeting of [{}, { roomName: null, location: null }, { roomName: '', location: '   ' }, null]) assert.equal(formatPlace(meeting), '')

      const { default: MeetingInfo } = await server.ssrLoadModule('/src/features/minutes/components/MeetingInfo.jsx')
      const infoText = (meeting) => {
        const markup = renderToStaticMarkup(createElement(MeetingInfo, { meeting, minutes: { status: 'COMPLETED' } }))
        assert.doesNotMatch(markup, /null|undefined/)
        return [...markup.matchAll(/<p[^>]*>(.*?)<\/p>/g)].map(([, inner]) => inner.replace(/<[^>]+>/g, ''))
      }
      const baseMeeting = (await getMeetingMinutesMock(1)).meeting
      assert.deepEqual(infoText(baseMeeting), [
        '2026.12.15 (화) 14:00 – 15:00 · 호스트: 홍길동 · 참석자: 홍길동, 김철수, 이영희, 박민수',
        '장소: 본사 4층 중회의실',
      ])
      assert.deepEqual(infoText({ ...baseMeeting, roomName: null, location: '외부 카페' })[1], '장소: 외부 카페')
      assert.deepEqual(infoText({ ...baseMeeting, host: null, roomName: null, location: null }), [
        '2026.12.15 (화) 14:00 – 15:00 · 참석자: 홍길동, 김철수, 이영희, 박민수',
      ])
      assert.deepEqual(infoText({ ...baseMeeting, host: { name: ' ' }, participants: [] }), [
        '2026.12.15 (화) 14:00 – 15:00',
        '장소: 본사 4층 중회의실',
      ])
    }

    const { getMeetingMinutes } = await server.ssrLoadModule('/src/features/minutes/api/meetingMinutesApi.js')
    const { default: client, toApiError, unwrapApiResponse } = await server.ssrLoadModule('/src/features/minutes/api/client.js')
    const sharedApi = await server.ssrLoadModule('/src/shared/api/index.js')
    const { getMinutesErrorText } = await server.ssrLoadModule('/src/features/minutes/services/minutesErrorText.js')
    // 회의록 전용 인스턴스를 만들지 않고 공통 apiClient와 그 인증 훅을 그대로 쓴다.
    assert.equal(client, sharedApi.apiClient)
    // 연동 후 계약에서는 공통 apiClient가 쓰는 것과 같은 토큰 저장 모듈로 저장과 삭제를 확인한다.
    const tokenStorage = AUTH_STORE_CONTRACT ? await server.ssrLoadModule('/src/shared/api/tokenStorage.js') : null
    if (tokenStorage) {
      for (const name of ['getAccessToken', 'saveAccessToken', 'clearAccessToken']) {
        assert.equal(typeof tokenStorage[name], 'function', `tokenStorage.${name}`)
      }
      tokenStorage.clearAccessToken()
    }
    let token = FAKE_TOKEN_A
    let unauthorizedCalls = 0
    sharedApi.setAuthTokenGetter(() => token)
    sharedApi.setUnauthorizedHandler(() => {
      unauthorizedCalls += 1
    })
    const requests = []
    let respond = (config) => reply(config, 200, { status: 200, message: 'OK', data: views[6] })
    client.defaults.adapter = async (config) => {
      requests.push({
        uri: client.getUri(config),
        authorization: config.headers.get('Authorization') ?? null,
        memberId: config.headers.get('X-Member-Id') ?? null,
      })
      return respond(config)
    }
    const lastRequest = () => requests.at(-1)
    const result = await getMeetingMinutes(1)
    assert.equal(requests.length, useMock === 'true' ? 0 : 1)
    assert.equal(result.minutes.content.type, 'doc')
    assert.equal(result.transcript.status, 'DONE')
    if (useMock === 'true') {
      // 목업은 HTTP를 보내지 않으므로 토큰 getter와 공통 401 처리기를 거치지 않는다.
      await assert.rejects(getMeetingMinutes(403), { status: 403, code: 'MEETING_ACCESS_DENIED' })
      assert.equal(requests.length, 0)
      assert.equal(unauthorizedCalls, 0)
    }
    if (useMock === 'false') {
      assert.equal(result.viewer.canEdit, false)
      assert.equal(result.minutes.publishedAt, views[6].minutes.publishedAt)
      // /api 접두사는 한 번만 붙고, 토큰은 공통 getter에서 Bearer로 오며 구 회원 헤더는 없다.
      assert.deepEqual(lastRequest(), { uri: '/api/meetings/1/minutes', authorization: `Bearer ${FAKE_TOKEN_A}`, memberId: null })

      // getter를 요청마다 다시 읽으므로 토큰이 바뀌면 다음 요청에 바로 반영된다.
      token = FAKE_TOKEN_B
      await getMeetingMinutes(1)
      assert.equal(lastRequest().authorization, `Bearer ${FAKE_TOKEN_B}`)

      // 토큰이 없거나 공백이거나 getter가 실패하거나 등록되지 않으면(연동 후에는 저장된 토큰도 없으면) Authorization을 보내지 않는다.
      for (const missing of [null, undefined, '', '   ']) {
        token = missing
        await getMeetingMinutes(1)
        assert.deepEqual(lastRequest(), { uri: '/api/meetings/1/minutes', authorization: null, memberId: null })
      }
      sharedApi.setAuthTokenGetter(() => {
        throw new Error('login store is not ready')
      })
      await getMeetingMinutes(1)
      assert.equal(lastRequest().authorization, null)
      sharedApi.setAuthTokenGetter(null)
      await getMeetingMinutes(1)
      assert.equal(lastRequest().authorization, null)
      assert.ok(requests.every((request) => request.memberId === null))
      token = FAKE_TOKEN_A
      sharedApi.setAuthTokenGetter(() => token)

      // 401은 code와 관계없이 로그인 안내다. 공통 처리기 호출 횟수와 저장된 토큰 삭제는 위의 공통 401 처리 계약을 따른다.
      const unauthorizedCases = [
        [failure(401, 'UNAUTHORIZED', ''), 'UNAUTHORIZED', '요청에 실패했습니다', ''],
        [failure(401, 'TOKEN_EXPIRED', ''), 'TOKEN_EXPIRED', '요청에 실패했습니다', ''],
        [failure(401, 'INVALID_TOKEN', ''), 'INVALID_TOKEN', '요청에 실패했습니다', ''],
        [failure(401, 'OTHER_AUTH_ERROR', null), 'OTHER_AUTH_ERROR', '요청에 실패했습니다', null],
        ['<!doctype html><title>401</title>', 'ERR_BAD_REQUEST', 'Request failed with status code 401', null, 'text/html'],
      ]
      for (const [body, code, message, detail, contentType] of unauthorizedCases) {
        respond = (config) => reply(config, 401, body, contentType)
        tokenStorage?.saveAccessToken(FAKE_STORED_TOKEN)
        const before = unauthorizedCalls
        const error = await rejection(getMeetingMinutes(1))
        assert.deepEqual(error, { status: 401, code, message, detail })
        assert.equal(unauthorizedCalls - before, expectedUnauthorizedCalls(code), `401 handler (${SHARED_401_CONTRACT}): ${code}`)
        if (tokenStorage) {
          const storedToken = TOKEN_LOGOUT_CODES.includes(code) ? null : FAKE_STORED_TOKEN
          assert.equal(tokenStorage.getAccessToken(), storedToken, `stored token (${SHARED_401_CONTRACT}): ${code}`)
        }
        assert.deepEqual(getMinutesErrorText(error), LOGIN_TEXT)
        assert.ok(!JSON.stringify(error).includes('fake-token'))
      }
      tokenStorage?.clearAccessToken()

      // 403·404 등은 data.code·data.detail·상태를 보존하고 공통 401 처리기를 부르지 않는다.
      const errorCases = [
        [403, 'MEETING_ACCESS_DENIED', null, { title: '이 회의의 기록을 볼 수 없어요', description: '열람 권한이 없는 회의예요.', retryable: false }],
        [404, 'MEETING_NOT_FOUND', null, { title: '회의를 찾을 수 없어요', description: '삭제되었거나 없는 회의예요.', retryable: false }],
        [400, 'INVALID_INPUT', 'meetingId', { title: '잘못된 요청이에요', description: '주소를 다시 확인해 주세요.', retryable: false }],
        [500, 'INTERNAL_ERROR', null, RETRYABLE_TEXT],
      ]
      const unauthorizedBefore = unauthorizedCalls
      for (const [status, code, detail, text] of errorCases) {
        respond = (config) => reply(config, status, failure(status, code, detail))
        const error = await rejection(getMeetingMinutes(1))
        assert.deepEqual(error, { status, code, message: '요청에 실패했습니다', detail })
        assert.deepEqual(getMinutesErrorText(error), text)
      }
      respond = (config) => {
        throw new axios.AxiosError('Network Error', axios.AxiosError.ERR_NETWORK, config, {})
      }
      const networkError = await rejection(getMeetingMinutes(1))
      assert.deepEqual(networkError, { status: 0, code: 'ERR_NETWORK', message: 'Network Error', detail: null })
      assert.deepEqual(getMinutesErrorText(networkError), RETRYABLE_TEXT)
      respond = (config) => reply(config, 200, { message: 'OK' })
      assert.deepEqual(await rejection(getMeetingMinutes(1)), {
        status: 200, code: 'INVALID_RESPONSE', message: '서버 응답을 읽지 못했습니다', detail: null,
      })
      // 성공 봉투라도 data가 비었거나 회의 정보가 없으면 같은 응답 형식 오류로 바꾼다.
      for (const data of [null, {}]) {
        respond = (config) => reply(config, 200, { status: 200, message: 'OK', data })
        const emptyError = await rejection(getMeetingMinutes(1))
        assert.deepEqual(emptyError, {
          status: 200, code: 'INVALID_RESPONSE', message: '서버 응답을 읽지 못했습니다', detail: null,
        })
        assert.deepEqual(getMinutesErrorText(emptyError), RETRYABLE_TEXT)
      }
      assert.equal(unauthorizedCalls, unauthorizedBefore)

      // 진행 중 취소와 미리 취소한 요청 모두 일반 조회 오류로 포장하지 않고 취소 오류로 끝난다.
      let adapterStarted
      const started = new Promise((resolve) => {
        adapterStarted = resolve
      })
      respond = (config) => new Promise((_, reject) => {
        config.signal.addEventListener('abort', () => reject(new axios.CanceledError(undefined, config)), { once: true })
        adapterStarted()
      })
      const inFlight = new AbortController()
      const pendingRequest = getMeetingMinutes(1, { signal: inFlight.signal })
      await started
      inFlight.abort()
      const canceled = await rejection(pendingRequest)
      assert.ok(axios.isCancel(canceled))
      const early = new AbortController()
      early.abort()
      assert.ok(axios.isCancel(await rejection(getMeetingMinutes(1, { signal: early.signal }))))
      assert.equal(unauthorizedCalls, unauthorizedBefore)

      // HTTP 200이어도 HTML이면 API_RESPONSE_NOT_JSON으로 거절하고, 개발 로그에 토큰을 남기지 않는다.
      respond = (config) => reply(config, 200, '<!doctype html><html></html>', 'text/html; charset=utf-8')
      const logged = []
      const consoleError = console.error
      console.error = (...args) => logged.push(args)
      let htmlError
      try {
        htmlError = await rejection(getMeetingMinutes(1))
      } finally {
        console.error = consoleError
      }
      assert.equal(htmlError.status, 200)
      assert.equal(htmlError.code, 'API_RESPONSE_NOT_JSON')
      assert.equal(htmlError.detail, null)
      assert.ok(htmlError.message.includes('HTML for /api/meetings/1/minutes.'))
      assert.equal(logged.length, 1)
      assert.ok(!JSON.stringify(logged).includes('fake-token'))
      assert.deepEqual(getMinutesErrorText(htmlError), RETRYABLE_TEXT)
      const blobResponse = { status: 200, config: { responseType: 'blob' }, headers: { 'content-type': 'text/html' }, data: { status: 200, data: 'blob' } }
      assert.equal(unwrapApiResponse(blobResponse), 'blob')

      // client를 직접 부르고 toApiError로 바꾸는 사용법도 공통 정규화 뒤 같은 값을 얻는다.
      respond = (config) => reply(config, 401, failure(401, 'TOKEN_EXPIRED', ''))
      const normalized = await rejection(client.get('/meetings/1/minutes'))
      assert.equal(normalized.status, 401)
      assert.deepEqual(toApiError(normalized), { status: 401, code: 'TOKEN_EXPIRED', message: '요청에 실패했습니다', detail: '' })
      const parsedBlobError = toApiError({ ...normalized, response: { status: 401, data: failure(401, 'INVALID_TOKEN', '') } })
      assert.equal(parsedBlobError.code, 'INVALID_TOKEN')
      respond = () => assert.fail('pre-aborted request should not reach the adapter')
      const sharedCancel = await rejection(client.get('/meetings/1/minutes', { signal: early.signal }))
      assert.ok(axios.isCancel(toApiError(sharedCancel)))
    }
    sharedApi.setAuthTokenGetter(null)
    sharedApi.setUnauthorizedHandler(null)
  } finally {
    router?.dispose()
    await server.close()
  }
}
console.log(`PASS: transcript contract, minutes/permissions, meeting info (host·place), errors/cancellation, common routes, mock/API modes, /api prefix, shared Bearer getter, 401 handling (${SHARED_401_CONTRACT}) and HTML guard`)
