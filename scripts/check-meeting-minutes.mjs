import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { matchRoutes } from 'react-router'
import { getMeetingMinutesMock } from '../src/mocks/meetingMinutesMock.js'
import { getMinutesView } from '../src/pages/MeetingMinutesPage/minutesStatus.js'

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

    const { getMeetingMinutes } = await server.ssrLoadModule('/src/api/meetingMinutesApi.js')
    const { default: client } = await server.ssrLoadModule('/src/api/client.js')
    let requests = 0
    client.defaults.adapter = async (config) => {
      requests += 1
      assert.equal(client.getUri(config), '/api/meetings/1/minutes')
      assert.equal(config.headers.get('X-Member-Id'), '1')
      return {
        status: 200, statusText: 'OK', config,
        headers: { 'content-type': 'application/json' },
        data: { status: 200, message: 'OK', data: views[6] },
      }
    }
    const result = await getMeetingMinutes(1)
    assert.equal(requests, useMock === 'true' ? 0 : 1)
    assert.equal(result.minutes.content.type, 'doc')
    assert.equal(result.transcript.status, 'DONE')
    if (useMock === 'false') {
      assert.equal(result.viewer.canEdit, false)
      assert.equal(result.minutes.publishedAt, views[6].minutes.publishedAt)
    }
  } finally {
    router?.dispose()
    await server.close()
  }
}
console.log('PASS: transcript contract, minutes/permissions, errors/cancellation, common routes, mock/API modes and /api prefix')
