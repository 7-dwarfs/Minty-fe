import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import axios from 'axios'
import { getSchema } from '@tiptap/react'
import { EditorState, TextSelection } from '@tiptap/pm/state'
import { CellSelection, addColumnAfter, addRowAfter, deleteColumn, deleteRow, deleteTable, mergeCells, toggleHeaderCell, toggleHeaderRow } from '@tiptap/pm/tables'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { matchRoutes, MemoryRouter } from 'react-router'
import { getMeetingMinutesMock, minutesPanelMock, saveMinutesContentMock } from '../src/mocks/meetingMinutesMock.js'
import { getMinutesView } from '../src/pages/MeetingMinutesPage/minutesStatus.js'
import MinutesAutosaveController from '../src/pages/MeetingMinutesPage/canvas/MinutesAutosaveController.js'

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

// #19 열람: 전사 계약(BE #86), 화면 상태, 권한, 오류와 취소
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

// #20 편집: 8번 회의는 첫 열람에만 이전 버전을 줘서 저장 충돌을 재현한다.
const conflictView = await getMeetingMinutesMock(8)
assert.deepEqual(conflictView.transcript, views[6].transcript)
assert.equal(getMinutesView(conflictView), 'completed')
assert.equal(conflictView.minutes.content.type, 'doc')
assert.equal(conflictView.viewer.canEdit, true)
assert.equal(conflictView.viewer.canPublish, true)

const edit = (content, suffix) => {
  const next = structuredClone(content)
  next.content[1].content[2].text += suffix
  return next
}
// 실제 시간 대신 예약된 콜백을 직접 실행해 debounce·유휴 타이머를 흉내 낸다.
const timers = []
const saved = []
const histories = []
let saving = 0
let historyRequest = null
const autosave = new MinutesAutosaveController({
  content: conflictView.minutes.content,
  version: conflictView.minutes.version,
  updatedAt: conflictView.minutes.updatedAt,
  save: async (payload) => {
    saving += 1
    assert.equal(saving, 1, '저장 요청은 동시에 하나만 보낸다')
    try {
      return await saveMinutesContentMock(8, payload)
    } finally {
      saving -= 1
    }
  },
  saveEditHistory: () => (historyRequest = minutesPanelMock(8, 'POST', 'revisions')),
  onSaved: (metadata) => saved.push(metadata),
  setTimer: (callback) => {
    timers.push(callback)
    return callback
  },
  clearTimer: (callback) => {
    const index = timers.indexOf(callback)
    if (index >= 0) timers.splice(index, 1)
  },
})
autosave.setOnHistorySaved((result) => histories.push(result))
const runTimers = async () => {
  while (timers.length) {
    await timers.shift()()
    await autosave.pendingCommit
  }
}
autosave.start()
const localEdit = edit(conflictView.minutes.content, ' 충돌 전 수정')
autosave.change(localEdit)
assert.equal(autosave.getSnapshot().status, 'pending')
await runTimers()
assert.equal(autosave.getSnapshot().status, 'conflict')
assert.equal(autosave.getSnapshot().dirty, true)
assert.deepEqual(autosave.content, localEdit, '충돌 뒤에도 편집 내용을 유지한다')
autosave.change(edit(localEdit, ' 추가'))
assert.equal(autosave.getSnapshot().status, 'conflict')
assert.equal(timers.length, 0, '충돌 상태에서는 자동 저장을 다시 예약하지 않는다')
let latestView = null
await autosave.resolve(() => getMeetingMinutesMock(8), (latest) => { latestView = latest })
assert.equal(autosave.getSnapshot().status, 'saved')
assert.equal(latestView.minutes.version, conflictView.minutes.version + 1)
assert.equal(autosave.version, latestView.minutes.version)
// 저장 중 들어온 입력은 앞 요청이 끝난 뒤 새 버전을 기준으로 이어 저장한다.
autosave.change(edit(latestView.minutes.content, ' 최신 기준 수정'))
timers.shift()()
assert.equal(autosave.getSnapshot().status, 'saving')
autosave.change(edit(latestView.minutes.content, ' 저장 중 추가 입력'))
assert.equal(autosave.getSnapshot().status, 'saving')
assert.equal(timers.length, 0)
await autosave.pendingCommit
await runTimers()
assert.equal(autosave.getSnapshot().status, 'saved')
assert.equal(autosave.getSnapshot().dirty, false)
assert.deepEqual(saved.map((item) => item.version), [latestView.minutes.version + 1, latestView.minutes.version + 2])
assert.deepEqual(saved.at(-1).lastEditor, { participantId: 10, name: '홍길동' })
// 저장이 끝나고 유휴 타이머가 돌면 편집 마침 기록을 한 번 남긴다.
assert.ok(historyRequest, '유휴 타이머가 편집 마침 기록을 요청한다')
await historyRequest
await new Promise((resolve) => setImmediate(resolve))
assert.deepEqual(histories.map((item) => item.historySaved), [true])
assert.equal((await minutesPanelMock(8, 'POST', 'revisions')).historySaved, false)
autosave.stop()
const afterSave = await getMeetingMinutesMock(8)
assert.equal(afterSave.minutes.version, saved.at(-1).version)
assert.deepEqual(afterSave.minutes.lastEditor, saved.at(-1).lastEditor)

const settle = () => new Promise((resolve) => setImmediate(resolve))
const fakeTimers = () => {
  const queue = []
  return {
    queue,
    setTimer: (callback) => {
      queue.push(callback)
      return callback
    },
    clearTimer: (callback) => {
      const index = queue.indexOf(callback)
      if (index >= 0) queue.splice(index, 1)
    },
  }
}

// 히스토리를 열 때는 진행 중인 편집 마침 기록과, 기다리는 동안 저장한 수정의 이어 보낸 기록까지 끝난 뒤 목록을 읽는다.
{
  const historyReplies = []
  const timers = fakeTimers()
  const waiting = new MinutesAutosaveController({
    content: conflictView.minutes.content,
    version: 1,
    pendingHistory: true,
    save: async ({ baseVersion }) => ({ version: baseVersion + 1 }),
    saveEditHistory: () => new Promise((resolve) => historyReplies.push(resolve)),
    setTimer: timers.setTimer,
    clearTimer: timers.clearTimer,
  })
  waiting.start()
  waiting.finishEditing()
  assert.equal(historyReplies.length, 1, '편집 마침 기록을 보낸다')
  let listed = false
  const openedWhileSending = waiting.exclusive(async () => {
    await waiting.historyPending()
    listed = true
  })
  await settle()
  assert.equal(listed, false, '진행 중인 기록이 끝나기 전에는 히스토리 목록을 읽지 않는다')
  historyReplies[0]({ historySaved: true })
  await openedWhileSending
  assert.equal(listed, true)

  waiting.change(edit(conflictView.minutes.content, ' 기록 중 수정'))
  await waiting.flush()
  waiting.finishEditing()
  assert.equal(historyReplies.length, 2, '저장한 수정의 편집 마침 기록을 보낸다')
  // 기록 요청이 끝나기 전에 새 수정을 남긴 채 히스토리를 연다. 배타 작업이 그 수정을 먼저 저장한다.
  waiting.change(edit(conflictView.minutes.content, ' 기록 중 두 번째 수정'))
  listed = false
  const openedAfterSave = waiting.exclusive(async () => {
    await waiting.historyPending()
    listed = true
  })
  await settle()
  historyReplies[1]({ historySaved: true })
  await settle()
  assert.equal(historyReplies.length, 3, '기다리는 동안 저장한 수정도 이어서 기록한다')
  assert.equal(listed, false, '이어 보낸 기록이 끝나기 전에는 히스토리 목록을 읽지 않는다')
  historyReplies[2]({ historySaved: true })
  await openedAfterSave
  assert.equal(listed, true)
  waiting.stop()
}

// 배포가 확인되면 응답의 버전과 배포 정보를 바로 반영하고, 그 뒤에는 저장·기록·배타 작업을 하지 않는다.
{
  const writes = []
  const applied = []
  const timers = fakeTimers()
  const publishedDoc = new MinutesAutosaveController({
    content: conflictView.minutes.content,
    version: 5,
    pendingHistory: true,
    save: async ({ baseVersion }) => {
      writes.push('save')
      return { version: baseVersion + 1 }
    },
    saveEditHistory: async () => {
      writes.push('history')
      return { historySaved: true }
    },
    onSaved: (metadata) => applied.push(metadata),
    setTimer: timers.setTimer,
    clearTimer: timers.clearTimer,
  })
  publishedDoc.start()
  const publishResponse = { version: 6, publishedAt: '2026-12-16T10:00:00', publishedBy: { participantId: 10, name: '홍길동' } }
  await publishedDoc.exclusive(async (baseVersion) => {
    assert.equal(baseVersion, 5)
    publishedDoc.markPublished(publishResponse)
  })
  assert.deepEqual(applied, [publishResponse])
  assert.equal(publishedDoc.getSnapshot().version, 6)
  assert.equal(publishedDoc.getSnapshot().locked, false)
  assert.equal(publishedDoc.getSnapshot().dirty, false)
  publishedDoc.change(edit(conflictView.minutes.content, ' 배포 뒤 입력'))
  publishedDoc.finishEditing()
  while (timers.queue.length) await timers.queue.shift()()
  await assert.rejects(publishedDoc.exclusive(async () => assert.fail('배포 뒤에는 배타 작업을 시작하지 않는다')), { code: 'MINUTES_SAVE_REQUIRED' })
  publishedDoc.stop()
  await settle()
  assert.deepEqual(writes, [], '배포 뒤에는 저장·편집 마침 기록을 보내지 않는다')
}

// 저장 오류: 생성 중, 배포 완료, 없는 회의, 권한 없음, 잘못된 요청
const savePayload = (version) => ({ baseVersion: version, content: views[0].minutes.content })
await assert.rejects(saveMinutesContentMock(2, savePayload(1)), { status: 409, code: 'MINUTES_NOT_READY' })
await assert.rejects(saveMinutesContentMock(7, savePayload(4)), { status: 409, code: 'MINUTES_PUBLISHED' })
await assert.rejects(saveMinutesContentMock(404, savePayload(1)), { status: 404, code: 'MEETING_NOT_FOUND' })
await assert.rejects(saveMinutesContentMock(403, savePayload(1)), { status: 403, code: 'MEETING_ACCESS_DENIED' })
await assert.rejects(saveMinutesContentMock(1, { content: views[0].minutes.content }), { status: 400, code: 'INVALID_INPUT' })

// 의견과 히스토리
const comments = await minutesPanelMock(1, 'GET', 'comments')
assert.deepEqual(comments.map((item) => [item.commentId, item.mine, item.replies.length]), [[101, true, 1], [102, false, 0]])
const history = await minutesPanelMock(1, 'GET', 'revisions', {}, { size: 30 })
const versions = history.items.filter((item) => item.kind === 'VERSION')
assert.equal(history.hasMore, false)
assert.deepEqual(versions.map((item) => [item.versionNo, item.revisionNo, item.changeType, item.current]), [
  [4, 4, 'RESTORE', true], [3, 3, 'EDIT', false], [2, 2, 'EDIT', false], [1, 1, 'AI_GENERATED', false],
])
assert.ok(history.items.some((item) => item.kind === 'COMMENT') && history.items.some((item) => item.kind === 'REPLY'))
const page = await minutesPanelMock(1, 'GET', 'revisions', {}, { size: 1, before: 4 })
assert.deepEqual(page.items.filter((item) => item.kind === 'VERSION').map((item) => item.revisionNo), [3])
assert.equal(page.hasMore, true)
const revision = await minutesPanelMock(1, 'GET', 'revisions/3', {}, { compareTo: 1 })
assert.equal(revision.compareTo.revisionNo, 1)
await assert.rejects(minutesPanelMock(1, 'GET', 'revisions/99'), { status: 404, code: 'MINUTES_REVISION_NOT_FOUND' })

// 되돌리기는 RESTORE 기록과 새 버전을 만든다.
const beforeRestore = await getMeetingMinutesMock(1)
const restored = await minutesPanelMock(1, 'POST', 'revisions/3/restore', { baseVersion: beforeRestore.minutes.version })
assert.equal(restored.version, beforeRestore.minutes.version + 1)
assert.equal(restored.revisionNo, 5)
await assert.rejects(minutesPanelMock(1, 'POST', 'revisions/2/restore', { baseVersion: beforeRestore.minutes.version }), { status: 409, code: 'MINUTES_EDIT_CONFLICT' })

// 배포: 오래된 기준 버전은 충돌, 배포 뒤에는 쓰기를 막고 권한을 내린다.
await assert.rejects(minutesPanelMock(8, 'POST', 'publish', { baseVersion: conflictView.minutes.version }), { status: 409, code: 'MINUTES_EDIT_CONFLICT' })
const published = await minutesPanelMock(8, 'POST', 'publish', { baseVersion: afterSave.minutes.version })
assert.equal(published.version, afterSave.minutes.version + 1)
assert.deepEqual(published.publishedBy, { participantId: 10, name: '홍길동' })
await assert.rejects(saveMinutesContentMock(8, savePayload(published.version)), { status: 409, code: 'MINUTES_PUBLISHED' })
await assert.rejects(minutesPanelMock(8, 'POST', 'comments/101/replies', { body: '답글' }), { status: 409, code: 'MINUTES_PUBLISHED' })
const afterPublish = await getMeetingMinutesMock(8)
assert.ok(afterPublish.minutes.publishedAt)
assert.equal(afterPublish.viewer.canEdit, false)
assert.equal(afterPublish.viewer.canPublish, false)

async function withServer(define, check) {
  const server = await createServer({
    envDir: false,
    define: Object.fromEntries(Object.entries(define).map(([key, value]) => [`import.meta.env.${key}`, JSON.stringify(value)])),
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
  try {
    await check(server)
  } finally {
    await server.close()
  }
}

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
      // 제목 아래 첫 줄은 일시 · 호스트 · 참석자, 다음 줄은 장소(회의실 이름, 없으면 직접 입력한 장소)다.
      // 값이 없거나 공백이면 그 항목과 구분자를 빼고, null·undefined를 글자로 그리지 않는다.
      const { formatHostName, formatPlace } = await server.ssrLoadModule('/src/pages/MeetingMinutesPage/formatMinutesView.js')
      assert.equal(formatHostName({ participantId: 10, name: ' 홍길동 ' }), '홍길동')
      for (const host of [null, undefined, {}, { name: null }, { name: '  ' }]) assert.equal(formatHostName(host), '')
      assert.equal(formatPlace({ roomName: '본사 4층 중회의실', location: '외부 카페' }), '본사 4층 중회의실')
      assert.equal(formatPlace({ roomName: null, location: ' 외부 카페 ' }), '외부 카페')
      assert.equal(formatPlace({ roomName: '  ', location: '외부 카페' }), '외부 카페')
      for (const meeting of [{}, { roomName: null, location: null }, { roomName: '', location: '   ' }, null]) assert.equal(formatPlace(meeting), '')

      const { default: MeetingInfo } = await server.ssrLoadModule('/src/pages/MeetingMinutesPage/MeetingInfo.jsx')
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

    const { getMeetingMinutes } = await server.ssrLoadModule('/src/api/meetingMinutesApi.js')
    const { default: client, toApiError, unwrapApiResponse } = await server.ssrLoadModule('/src/api/client.js')
    const sharedApi = await server.ssrLoadModule('/src/shared/api/index.js')
    const { getMinutesErrorText } = await server.ssrLoadModule('/src/pages/MeetingMinutesPage/minutesErrorText.js')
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
    // 다른 참여자의 저장을 확인하는 5초 조회는 실제 API 모드에서만 켜진다.
    const { minutesSyncEnabled } = await server.ssrLoadModule('/src/pages/MeetingMinutesPage/canvas/useMinutesSync.js')
    assert.equal(minutesSyncEnabled, useMock !== 'true')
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

const apiPath = '/api/meetings/1/minutes'
for (const useMock of ['true', 'false']) {
  await withServer({ VITE_USE_MOCK: useMock, VITE_API_BASE_URL: '/api', VITE_DEV_MEMBER_ID: '1' }, async (server) => {
    let router
    try {
      const loaded = await server.ssrLoadModule('/src/app/router.js')
      router = loaded.router
      for (const id of ['1', '8']) {
        const minutesMatches = matchRoutes(router.routes, `/meetings/${id}/minutes`)
        assert.deepEqual(minutesMatches.map(({ route }) => route.element.type.name), [
          'RequireAuth', 'WorkspaceLayout', 'MeetingMinutesPage',
        ])
        assert.equal(minutesMatches.at(-1).params.meetingId, id)
      }
      for (const path of ['/', '/login', '/signup', '/onboarding/profile', '/meetings', '/meetings/new', '/meetings/1', '/meetings/1/room', '/calendar', '/profile']) {
        assert.ok(matchRoutes(router.routes, path)?.length, `route: ${path}`)
      }
      const list = matchRoutes(router.routes, '/meetings').at(-1).route.element
      assert.equal(list.props.children[1]?.type.name ?? null, useMock === 'true' ? 'MinutesExamples' : null)
      if (useMock === 'true') {
        const html = renderToStaticMarkup(createElement(MemoryRouter, null, list.props.children[1]))
        for (const id of [1, 2, 3, 4, 5, 6, 7, 8, 404, 403]) assert.ok(html.includes(`href="/meetings/${id}/minutes"`), `example: ${id}`)
      }

      const { getMeetingMinutes } = await server.ssrLoadModule('/src/api/meetingMinutesApi.js')
      const minutesApi = await server.ssrLoadModule('/src/api/minutesApi.js')
      const { default: client } = await server.ssrLoadModule('/src/api/client.js')
      const requests = []
      const presenceReply = [{ participantId: 7, name: '김철수', version: 3, blockIndex: 0 }]
      const adapter = async (config) => {
        const uri = client.getUri(config)
        const data = typeof config.data === 'string' ? JSON.parse(config.data) : config.data ?? null
        requests.push({ method: config.method.toUpperCase(), uri, data, keepalive: config.fetchAdapterRequested === true && config.fetchOptions?.keepalive === true })
        assert.equal(config.headers.get('X-Member-Id') ?? null, null)
        assert.ok(!uri.includes('/api/api/'), `duplicated /api: ${uri}`)
        if (data?.baseVersion === 409) {
          throw { response: { status: 409, headers: { 'content-type': 'application/json' }, data: { status: 409, message: '충돌', data: { code: 'MINUTES_EDIT_CONFLICT', detail: null } } } }
        }
        if (config.method === 'delete') return { status: 204, statusText: 'No Content', config, headers: {}, data: '' }
        return {
          status: 200, statusText: 'OK', config,
          headers: { 'content-type': 'application/json' },
          data: { status: 200, message: 'OK', data: uri.endsWith('/presence') ? presenceReply : config.method === 'get' && uri === apiPath ? views[6] : { version: 9, revisionNo: 9 } },
        }
      }
      client.defaults.adapter = adapter
      // keepalive 기록 요청은 fetch 어댑터를 지정하므로 전송 직전에 검사용 어댑터로 바꾼다.
      client.interceptors.request.use((config) => {
        if (config.adapter === 'fetch') {
          config.fetchAdapterRequested = true
          config.adapter = adapter
        }
        return config
      })

      const result = await getMeetingMinutes(1)
      assert.equal(result.minutes.content.type, 'doc')
      assert.equal(result.transcript.status, 'DONE')
      if (useMock === 'false') {
        assert.equal(result.viewer.canEdit, false)
        assert.equal(result.minutes.publishedAt, views[6].minutes.publishedAt)
      }

      const doc = views[0].minutes.content
      const anchorId = 'a3333333-3333-4333-8333-333333333333'
      const calls = [
        ['saveMinutesContent', [1, { baseVersion: 3, content: doc }], 'PATCH', apiPath, { baseVersion: 3, content: doc }],
        ['getMinutesComments', [1], 'GET', `${apiPath}/comments`],
        ['createMinutesComment', [1, { baseVersion: 3, content: doc, anchorId, body: '의견' }], 'POST', `${apiPath}/comments`, { baseVersion: 3, content: doc, anchorId, body: '의견' }],
        ['replyMinutesComment', [1, 101, '답글'], 'POST', `${apiPath}/comments/101/replies`, { body: '답글' }],
        ['deleteMinutesComment', [1, 103], 'DELETE', `${apiPath}/comments/103`],
        ['getMinutesRevisions', [1, { before: 4, size: 30 }], 'GET', `${apiPath}/revisions?before=4&size=30`],
        ['getMinutesRevision', [1, 3, 2], 'GET', `${apiPath}/revisions/3?compareTo=2`],
        ['getMinutesRevision', [1, 3, 0], 'GET', `${apiPath}/revisions/3`],
        ['restoreMinutesRevision', [1, 2, 5], 'POST', `${apiPath}/revisions/2/restore`, { baseVersion: 5 }],
        ['saveMinutesEditHistory', [1], 'POST', `${apiPath}/revisions`, null, true],
        ['publishMinutes', [1, 5], 'POST', `${apiPath}/publish`, { baseVersion: 5 }],
      ]
      if (useMock === 'true') {
        assert.equal(requests.length, 0)
        // 목업 모드에서는 HTTP 없이 같은 함수가 목업 저장소를 사용한다.
        assert.equal((await minutesApi.getMinutesComments(1)).length, 2)
        assert.equal((await minutesApi.getMinutesRevisions(1, { size: 30 })).items[0].current, true)
        const mockSaved = await minutesApi.saveMinutesContent(1, { baseVersion: views[0].minutes.version, content: edit(views[0].minutes.content, ' 목업 저장') })
        assert.equal(mockSaved.version, views[0].minutes.version + 1)
        assert.equal(requests.length, 0)
        return
      }
      assert.deepEqual(requests.map(({ method, uri }) => [method, uri]), [['GET', apiPath]])
      requests.length = 0
      for (const [name, args, method, uri, data = null, keepalive = false] of calls) {
        const value = await minutesApi[name](...args)
        assert.deepEqual(requests.shift(), { method, uri, data, keepalive }, name)
        if (method === 'DELETE') assert.equal(value, null, name)
        else assert.equal(value.version, 9, name)
      }
      assert.equal(requests.length, 0)
      const presenceBody = { sessionId: 'abc-123_X', version: 3, blockIndex: 2 }
      const sentConfigs = []
      client.interceptors.request.use((config) => { sentConfigs.push(config); return config })
      assert.deepEqual(await minutesApi.reportMinutesPresence(1, presenceBody), presenceReply)
      assert.deepEqual(requests.shift(), { method: 'POST', uri: `${apiPath}/presence`, data: presenceBody, keepalive: false })
      assert.deepEqual(await minutesApi.reportMinutesPresence(1, { ...presenceBody, blockIndex: null }, { keepalive: true }), presenceReply)
      assert.deepEqual(requests.shift(), { method: 'POST', uri: `${apiPath}/presence`, data: { ...presenceBody, blockIndex: null }, keepalive: true })
      assert.equal(sentConfigs.at(-1).headers.get('X-Member-Id') ?? null, null, '개발용 신원 헤더는 보내지 않는다')
      const { setAuthTokenGetter } = await server.ssrLoadModule('/src/shared/api/index.js')
      setAuthTokenGetter(() => 'jwt-value')
      await minutesApi.reportMinutesPresence(1, presenceBody)
      assert.equal(sentConfigs.at(-1).headers.get('Authorization'), 'Bearer jwt-value')
      setAuthTokenGetter(null)
      requests.length = 0
      const presenceAbort = new AbortController()
      presenceAbort.abort()
      client.defaults.adapter = async (config) => { if (config.signal?.aborted) throw new axios.CanceledError('canceled', config); return adapter(config) }
      await assert.rejects(minutesApi.reportMinutesPresence(1, presenceBody, { signal: presenceAbort.signal }), (error) => axios.isCancel(error))
      client.defaults.adapter = async (config) => ({ status: 200, statusText: 'OK', config, headers: { 'content-type': 'application/json' }, data: { status: 200, message: 'OK', data: { version: 1 } } })
      await assert.rejects(minutesApi.reportMinutesPresence(1, presenceBody), { code: 'INVALID_RESPONSE' })
      client.defaults.adapter = async () => { throw { response: { status: 403, headers: { 'content-type': 'application/json' }, data: { status: 403, message: '권한 없음', data: { code: 'MEETING_ACCESS_DENIED', detail: null } } } } }
      await assert.rejects(minutesApi.reportMinutesPresence(1, presenceBody), { status: 403, code: 'MEETING_ACCESS_DENIED' })
      client.defaults.adapter = adapter
      // 서버 오류 봉투의 data.code를 화면이 쓰는 오류 코드로 바꾼다.
      await assert.rejects(minutesApi.saveMinutesContent(1, { baseVersion: 409, content: doc }), { status: 409, code: 'MINUTES_EDIT_CONFLICT', message: '충돌', detail: null })
      await assert.rejects(minutesApi.publishMinutes(1, 409), { status: 409, code: 'MINUTES_EDIT_CONFLICT' })
    } finally {
      router?.dispose()
    }
  })
}

// 참여자 권한: 참석자는 편집만 하고 배포는 못 한다. 참여자가 아니면 열람·저장 모두 막는다.
await withServer({ VITE_USE_MOCK: 'true', VITE_DEV_MEMBER_ID: '2' }, async (server) => {
  const mock = await server.ssrLoadModule('/src/mocks/meetingMinutesMock.js')
  const view = await mock.getMeetingMinutesMock(1)
  assert.deepEqual([view.viewer.name, view.viewer.canEdit, view.viewer.canPublish], ['김철수', true, false])
  await assert.rejects(mock.minutesPanelMock(1, 'POST', 'publish', { baseVersion: view.minutes.version }), { status: 403, code: 'MINUTES_PUBLISH_FORBIDDEN' })
  const comments = await mock.minutesPanelMock(1, 'GET', 'comments')
  assert.deepEqual(comments.map((item) => item.mine), [false, false])
  await assert.rejects(mock.minutesPanelMock(1, 'DELETE', 'comments/101'), { status: 403, code: 'MINUTES_COMMENT_FORBIDDEN' })
  const result = await mock.saveMinutesContentMock(1, { baseVersion: view.minutes.version, content: edit(view.minutes.content, ' 참석자 수정') })
  assert.deepEqual(result.lastEditor, { participantId: 11, name: '김철수' })
})
await withServer({ VITE_USE_MOCK: 'true', VITE_DEV_MEMBER_ID: '5' }, async (server) => {
  const mock = await server.ssrLoadModule('/src/mocks/meetingMinutesMock.js')
  await assert.rejects(mock.getMeetingMinutesMock(1), { status: 403, code: 'MEETING_ACCESS_DENIED' })
  await assert.rejects(mock.saveMinutesContentMock(1, savePayload(3)), { status: 403, code: 'MEETING_ACCESS_DENIED' })
})

// 편집기 스키마와 문서 보호: 편집 화면과 읽기 전용 화면이 같은 확장으로 문서를 그린다.
await withServer({ VITE_USE_MOCK: 'true' }, async (server) => {
  const { createCanvasExtensions } = await server.ssrLoadModule('/src/pages/MeetingMinutesPage/canvas/canvasExtensions.js')
  const { createDocumentGuardPlugin, replaceDocumentMeta } = await server.ssrLoadModule('/src/pages/MeetingMinutesPage/canvas/documentGuard.js')
  const { currentTableRow } = await server.ssrLoadModule('/src/pages/MeetingMinutesPage/canvas/tableRows.js')
  const { minutesDocument, validMinutesDocument } = await server.ssrLoadModule('/src/mocks/minutesDocumentMock.js')
  const schema = getSchema(createCanvasExtensions())

  // 문서 제목 1~3단계는 페이지 h1·카드 h2 아래인 h3~h5로 그리고 JSON의 level은 data-level로 남긴다.
  // 이 편집기에서 복사한 제목은 data-level로, 밖에서 붙여넣은 h1~h3은 같은 단계로 읽는다. 표 머리 칸의 scope는 고정하지 않는다.
  const headingDom = (level) => schema.nodes.heading.spec.toDOM(schema.nodes.heading.create({ level }, schema.text(`제목 ${level}`)))
  assert.deepEqual([1, 2, 3].map(headingDom), [['h3', { 'data-level': 1 }, 0], ['h4', { 'data-level': 2 }, 0], ['h5', { 'data-level': 3 }, 0]])
  assert.deepEqual(schema.nodes.heading.spec.parseDOM.map(({ tag, attrs }) => [tag, attrs.level]), [
    ['h3[data-level="1"]', 1], ['h4[data-level="2"]', 2], ['h5[data-level="3"]', 3], ['h1', 1], ['h2', 2], ['h3', 3],
  ])
  // 버전 미리보기도 편집기와 같은 h3~h5로 그린다.
  const { default: RevisionPreview } = await server.ssrLoadModule('/src/pages/MeetingMinutesPage/canvas/history/RevisionPreview.jsx')
  const headings = { type: 'doc', content: [1, 2, 3].map((level) => ({ type: 'heading', attrs: { level }, content: [{ type: 'text', text: `제목 ${level}` }] })) }
  const previewHtml = renderToStaticMarkup(createElement(RevisionPreview, { revision: { revisionNo: 1, content: headings } }))
  assert.deepEqual([...previewHtml.matchAll(/<(h\d)[^>]*>(.*?)<\/\1>/g)].map(([, tag, inner]) => [tag, inner.replace(/<[^>]+>/g, '')]),
    [['h3', '제목 1'], ['h4', '제목 2'], ['h5', '제목 3']])
  const [headerTag, headerAttrs] = schema.nodes.tableHeader.spec.toDOM(schema.nodes.tableHeader.createAndFill())
  assert.equal(headerTag, 'th')
  assert.equal(Object.hasOwn(headerAttrs, 'scope'), false)

  // 본문 행 더하기·지우기·순서 바꾸기는 통과하고, 열·머리 행·마지막 본문 행·표 삭제와 칸 병합은 막는다.
  const plugins = [createDocumentGuardPlugin()]
  const tableAt = (doc) => {
    let found = null
    doc.descendants((node, pos) => {
      if (found === null && node.type.name === 'table') found = { node, pos }
      return found === null
    })
    return found
  }
  const rowStart = (doc, row) => {
    const table = tableAt(doc)
    let pos = table.pos + 1
    for (let index = 0; index < row; index += 1) pos += table.node.child(index).nodeSize
    return pos
  }
  const inRow = (state, row) => state.apply(state.tr.setSelection(TextSelection.create(state.doc, rowStart(state.doc, row) + 3)))
  const run = (state, command) => {
    let tr = null
    assert.equal(command(state, (value) => { tr = value }), true)
    return state.applyTransaction(tr).state
  }
  const accepted = (state, command) => {
    const next = run(state, command)
    assert.notEqual(next.doc, state.doc)
    assert.equal(validMinutesDocument(next.doc.toJSON()), true)
    return next
  }
  const rejected = (state, command) => assert.equal(run(state, command), state)
  const rowsOf = (state) => tableAt(state.doc).node.content.content.map((row) => row.textContent)

  const start = EditorState.create({ schema, doc: schema.nodeFromJSON(minutesDocument), plugins })
  assert.equal(currentTableRow(inRow(start, 0)), null)
  assert.deepEqual(currentTableRow(inRow(start, 1)), {
    rowStart: rowStart(start.doc, 1), offset: 3, index: 1, canAdd: true, canDelete: true, canMoveUp: false, canMoveDown: true,
  })
  assert.equal(currentTableRow(inRow(start, 3)).canMoveDown, false)

  const added = accepted(inRow(start, 1), addRowAfter)
  assert.equal(rowsOf(added).length, 5)
  assert.equal(rowsOf(added)[2], '')
  const blankCell = { type: 'tableCell', attrs: { colspan: 1, rowspan: 1, colwidth: null }, content: [{ type: 'paragraph' }] }
  assert.deepEqual(JSON.parse(JSON.stringify(added.doc.toJSON().content.at(-1).content[2])), { type: 'tableRow', content: [blankCell, blankCell, blankCell] })
  assert.equal(rowsOf(accepted(inRow(start, 2), deleteRow)).length, 3)

  const swapped = run(inRow(start, 1), (state, dispatch) => {
    const from = rowStart(state.doc, 1)
    const first = state.doc.nodeAt(from)
    const second = state.doc.nodeAt(from + first.nodeSize)
    dispatch(state.tr.replaceWith(from, from + first.nodeSize + second.nodeSize, [second, first]))
    return true
  })
  assert.deepEqual(rowsOf(swapped).slice(1), [rowsOf(start)[2], rowsOf(start)[1], rowsOf(start)[3]])

  rejected(inRow(start, 1), addColumnAfter)
  rejected(inRow(start, 1), deleteColumn)
  rejected(inRow(start, 0), deleteRow)
  rejected(inRow(start, 0), toggleHeaderRow)
  rejected(inRow(start, 1), toggleHeaderCell)
  rejected(inRow(start, 1), deleteTable)
  const firstCell = rowStart(start.doc, 1) + 1
  const pair = start.apply(start.tr.setSelection(CellSelection.create(start.doc, firstCell, firstCell + start.doc.nodeAt(firstCell).nodeSize)))
  rejected(pair, mergeCells)

  let single = start
  for (let count = 0; count < 2; count += 1) single = accepted(inRow(single, 1), deleteRow)
  assert.equal(currentTableRow(inRow(single, 1)).canDelete, false)
  rejected(inRow(single, 1), deleteRow)

  // 병합 칸이 있는 표는 행 수를 바꾸지 않는다.
  const cell = (type, colspan = 1) => ({ type, attrs: { colspan, rowspan: 1, colwidth: null }, content: [{ type: 'paragraph' }] })
  const merged = EditorState.create({ schema, plugins, doc: schema.nodeFromJSON({ type: 'doc', content: [{ type: 'table', content: [
    { type: 'tableRow', content: [cell('tableHeader'), cell('tableHeader')] },
    { type: 'tableRow', content: [cell('tableCell', 2)] },
    { type: 'tableRow', content: [cell('tableCell'), cell('tableCell')] },
  ] }] }) })
  assert.deepEqual(currentTableRow(inRow(merged, 2)), {
    rowStart: rowStart(merged.doc, 2), offset: 3, index: 2, canAdd: false, canDelete: false, canMoveUp: false, canMoveDown: false,
  })
  rejected(inRow(merged, 2), addRowAfter)
  rejected(inRow(merged, 2), deleteRow)

  // 병합 칸이 있는 표는 같은 칸 구성의 행끼리도 순서를 바꿀 수 없고, 칸 안의 글 편집은 통과한다.
  const textCell = (text) => ({ type: 'tableCell', attrs: { colspan: 2, rowspan: 1, colwidth: null }, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] })
  const twin = EditorState.create({ schema, plugins, doc: schema.nodeFromJSON({ type: 'doc', content: [{ type: 'table', content: [
    { type: 'tableRow', content: [cell('tableHeader'), cell('tableHeader')] },
    { type: 'tableRow', content: [textCell('first')] },
    { type: 'tableRow', content: [textCell('second')] },
  ] }] }) })
  rejected(inRow(twin, 1), (state, dispatch) => {
    const from = rowStart(state.doc, 1)
    const first = state.doc.nodeAt(from)
    const second = state.doc.nodeAt(from + first.nodeSize)
    dispatch(state.tr.replaceWith(from, from + first.nodeSize + second.nodeSize, [second, first]))
    return true
  })
  const edited = accepted(twin, (state, dispatch) => {
    dispatch(state.tr.insertText('X', rowStart(state.doc, 1) + 3))
    return true
  })
  assert.deepEqual(rowsOf(edited), ['', 'Xfirst', 'second'])

  // 여러 칸에 걸친 표시 지우기는 통과하고, 표나 문서 전체를 같은 칸 구성으로 다시 쓰며 행 순서를 바꾸면 거절한다.
  const marked = EditorState.create({ schema, plugins, doc: twin.doc })
  const bodyFrom = rowStart(marked.doc, 1)
  const bodyTo = rowStart(marked.doc, 2) + marked.doc.nodeAt(rowStart(marked.doc, 2)).nodeSize
  const withMarks = marked.apply(marked.tr.addMark(bodyFrom, bodyTo, schema.marks.highlight.create()).addMark(bodyFrom, bodyTo, schema.marks.bold.create()))
  const noHighlight = accepted(withMarks, (state, dispatch) => { dispatch(state.tr.removeMark(bodyFrom, bodyTo, schema.marks.highlight)); return true })
  accepted(noHighlight, (state, dispatch) => { dispatch(state.tr.removeMark(bodyFrom, bodyTo, schema.marks.bold)); return true })
  const reorderedTable = (state) => {
    const table = tableAt(state.doc)
    const rows = table.node.content.content
    return { table, node: table.node.type.create(table.node.attrs, [rows[0], rows[2], rows[1]]) }
  }
  rejected(twin, (state, dispatch) => {
    const { table, node } = reorderedTable(state)
    dispatch(state.tr.replaceWith(table.pos, table.pos + table.node.nodeSize, node))
    return true
  })
  const reorderDocument = (state, dispatch, meta) => {
    const { node } = reorderedTable(state)
    const tr = state.tr.replaceWith(0, state.doc.content.size, [node])
    if (meta) tr.setMeta(replaceDocumentMeta, true)
    dispatch(tr)
    return true
  }
  rejected(twin, (state, dispatch) => reorderDocument(state, dispatch, false))
  assert.deepEqual(rowsOf(accepted(twin, (state, dispatch) => reorderDocument(state, dispatch, true))), ['', 'second', 'first'])
})

console.log(`PASS: transcript contract, minutes/permissions, meeting info (host·place), errors/cancellation, common routes, mock/API modes, /api prefix, shared Bearer getter, 401 handling (${SHARED_401_CONTRACT}) and HTML guard`)
console.log('PASS: transcript contract, minutes/permissions, errors/cancellation, common routes and examples, mock/API modes and /api prefix (#19)')
console.log('PASS: autosave conflict keeps local edits, history waits for in-flight edit records, publish applies metadata and stops writes, save/history/restore/comments/publish mock cases, viewer permissions, headings render as h3-h5 in the editor and version preview, table body rows add/delete/move while columns/header/merge stay blocked, every minutesApi path uses /api once, minutes sync polling only in API mode (#20)')
