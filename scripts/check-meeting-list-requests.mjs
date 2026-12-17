// 회의 목록 요청 공유·순서(F-003-001, #105) 검사. 서버·브라우저 없이 가짜 fetcher로 호출 횟수와 시점을 확인한다.
// 실행: node scripts/check-meeting-list-requests.mjs (끝에 PASS가 나오면 통과)
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { pickCurrentResult } from '../src/features/meeting/services/overview.js'
import { REUSE_WINDOW_MS, createOverviewShare } from '../src/features/meeting/api/overviewShare.js'

const root = fileURLToPath(new URL('..', import.meta.url))

// 호출마다 대기 중인 요청을 만들어 test가 끝내는 시점을 정한다.
function harness() {
  const calls = []
  let session = 'session-a'
  const fetcher = (query, { signal }) => new Promise((resolve, reject) => {
    const call = { query, signal, settled: false }
    call.resolve = (value) => { call.settled = true; resolve(value) }
    call.reject = (error) => { call.settled = true; reject(error) }
    signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
    calls.push(call)
  })
  let clock = 0
  const share = createOverviewShare({ fetcher, readSession: () => session, now: () => clock })
  return { calls, share, advance: (ms) => { clock += ms }, setSession: (value) => { session = value } }
}
const page = (total, content = []) => ({ content, totalPages: 1, totalElements: total })
const ME = { tab: 'me', page: 0, size: 1 }
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
const outcome = (promise) => promise.then((value) => ({ value }), (error) => ({ error }))
const tabsOf = (calls) => calls.map((call) => `${call.query.tab}/${call.query.size}`)

const cases = []
const test = (name, fn) => cases.push([name, fn])

// 기본 전체 탭 진입: 목록(all) → 헤더(me) → 목록 성공 후 부서 건수. 정상 요청 3회.
test('헤더가 먼저 끝나면 내 회의 건수는 헤더 결과를 쓰고 부서 건수만 목록 뒤에 요청한다', async () => {
  const { calls, share } = harness()
  const list = share.request({ tab: 'all', page: 0, size: 10 }, { signal: new AbortController().signal })
  const header = new AbortController()
  const headerResult = share.request(ME, { signal: header.signal, retain: true })
  assert.deepEqual(tabsOf(calls), ['all/10', 'me/1'])
  calls[1].resolve(page(2, [{ meetingId: 1 }]))
  assert.equal((await headerResult).totalElements, 2)
  calls[0].resolve(page(9))
  await list
  // 목록 성공 뒤 건수 요청
  const countMe = await share.request({ ...ME, absentOnly: false, keyword: '' }, { signal: new AbortController().signal, reuse: true })
  assert.equal(countMe.totalElements, 2)
  const dept = share.request({ tab: 'department', page: 0, size: 1, absentOnly: false, keyword: '' }, { signal: new AbortController().signal, reuse: true })
  assert.deepEqual(tabsOf(calls), ['all/10', 'me/1', 'department/1'])
  calls[2].resolve(page(4))
  assert.equal((await dept).totalElements, 4)
})

test('헤더가 목록 성공 뒤에 끝나도 진행 중인 요청에 합류해 중복이 없다', async () => {
  const { calls, share } = harness()
  share.request({ tab: 'all', page: 0, size: 10 }, { signal: new AbortController().signal })
  share.request(ME, { signal: new AbortController().signal, retain: true })
  calls[0].resolve(page(9))
  await settle()
  const countMe = share.request({ ...ME, absentOnly: false, keyword: '' }, { signal: new AbortController().signal, reuse: true })
  assert.equal(calls.length, 2)
  calls[1].resolve(page(3))
  assert.equal((await countMe).totalElements, 3)
})

test('보관된 헤더 결과는 한 번만 가져가고, 이후 건수와 다시 시도는 새로 요청한다', async () => {
  const { calls, share } = harness()
  const header = new AbortController()
  const first = share.request(ME, { signal: header.signal, retain: true })
  calls[0].resolve(page(1))
  await first
  await share.request(ME, { signal: new AbortController().signal, reuse: true })
  assert.equal(calls.length, 1)
  share.request(ME, { signal: new AbortController().signal, reuse: true })
  assert.equal(calls.length, 2)
  share.request(ME, { signal: new AbortController().signal }) // reuse 아님(다시 시도)도 합류하거나 새로 요청
  assert.equal(calls.length, 2)
})

test('retain한 쪽이 취소(화면 이동·로그아웃)되면 끝난 결과를 버린다', async () => {
  const { calls, share } = harness()
  const header = new AbortController()
  const first = share.request(ME, { signal: header.signal, retain: true })
  calls[0].resolve(page(1))
  await first
  assert.equal(share.size(), 1)
  header.abort()
  assert.equal(share.size(), 0)
  share.request(ME, { signal: new AbortController().signal, reuse: true })
  assert.equal(calls.length, 2)
})

test('헤더 새로고침(경로 변경)은 보관된 이전 결과를 쓰지 않고 새로 요청한다', async () => {
  const { calls, share } = harness()
  const first = new AbortController()
  const done = share.request(ME, { signal: first.signal, retain: true })
  calls[0].resolve(page(1, [{ meetingId: 1 }]))
  await done
  first.abort()
  const second = share.request(ME, { signal: new AbortController().signal, retain: true })
  assert.equal(calls.length, 2)
  calls[1].resolve(page(5))
  assert.equal((await second).totalElements, 5)
})

test('공유 중 한 쪽이 취소해도 다른 쪽은 결과를 받고, 모두 취소하면 실제 요청을 취소한다', async () => {
  const { calls, share } = harness()
  const a = new AbortController()
  const b = new AbortController()
  const ra = outcome(share.request(ME, { signal: a.signal, retain: true }))
  const rb = outcome(share.request(ME, { signal: b.signal }))
  assert.equal(calls.length, 1)
  b.abort()
  assert.equal(calls[0].signal.aborted, false)
  assert.equal((await rb).error.name, 'AbortError')
  calls[0].resolve(page(7))
  assert.equal((await ra).value.totalElements, 7)

  const c = new AbortController()
  const d = new AbortController()
  const q = { tab: 'department', page: 0, size: 1 }
  const rc = outcome(share.request(q, { signal: c.signal }))
  const rd = outcome(share.request(q, { signal: d.signal }))
  c.abort()
  assert.equal(calls[1].signal.aborted, false)
  d.abort()
  assert.equal(calls[1].signal.aborted, true)
  assert.equal((await rc).error.name, 'AbortError')
  assert.equal((await rd).error.name, 'AbortError')
  // 취소된 요청의 결과는 남지 않고, 다음 요청은 새로 보낸다.
  share.request(q, { signal: new AbortController().signal })
  assert.equal(calls.length, 3)
})

test('이미 취소된 signal은 요청을 보내지 않는다', async () => {
  const { calls, share } = harness()
  const controller = new AbortController()
  controller.abort()
  assert.equal((await outcome(share.request(ME, { signal: controller.signal }))).error.name, 'AbortError')
  assert.equal(calls.length, 0)
})

test('사용자(세션)가 바뀌면 진행 중인 요청도, 보관된 결과도 공유하지 않는다', async () => {
  const { calls, share, setSession } = harness()
  const before = share.request(ME, { signal: new AbortController().signal, retain: true })
  setSession('session-b')
  const after = share.request(ME, { signal: new AbortController().signal, reuse: true })
  assert.equal(calls.length, 2)
  calls[0].resolve(page(1))
  calls[1].resolve(page(2))
  assert.equal((await before).totalElements, 1)
  assert.equal((await after).totalElements, 2)
  setSession('session-c')
  share.request(ME, { signal: new AbortController().signal, reuse: true })
  assert.equal(calls.length, 3)
})

test('검색어·미참석·정렬·쪽·크기·탭이 다르면 결과를 섞지 않고, 공백만 다른 검색어는 같은 요청이다', async () => {
  const { calls, share } = harness()
  const signal = new AbortController().signal
  const base = { tab: 'all', page: 0, size: 1, absentOnly: false, keyword: '' }
  share.request(base, { signal })
  share.request({ ...base, keyword: '  ' }, { signal })
  assert.equal(calls.length, 1)
  share.request({ ...base, keyword: '기획' }, { signal })
  share.request({ ...base, keyword: ' 기획 ' }, { signal })
  share.request({ ...base, absentOnly: true }, { signal })
  share.request({ ...base, page: 1 }, { signal })
  share.request({ ...base, size: 10 }, { signal })
  share.request({ ...base, tab: 'department' }, { signal })
  share.request({ ...base, sort: { sortBy: 'startAt', direction: 'asc' } }, { signal })
  share.request({ ...base, sort: { sortBy: 'startAt', direction: 'desc' } }, { signal })
  assert.equal(calls.length, 8)
})

test('실패한 요청은 공유 중인 쪽 모두에게 실패로 전달되고 보관하지 않으며, 다음 요청은 새로 보낸다', async () => {
  const { calls, share } = harness()
  const a = outcome(share.request(ME, { signal: new AbortController().signal, retain: true }))
  const b = outcome(share.request(ME, { signal: new AbortController().signal }))
  calls[0].reject({ status: 500 })
  assert.equal((await a).error.status, 500)
  assert.equal((await b).error.status, 500)
  assert.equal(share.size(), 0)
  share.request(ME, { signal: new AbortController().signal, reuse: true })
  assert.equal(calls.length, 2)
})

test('StrictMode처럼 요청 직후 취소하고 다시 요청해도 요청은 한 번 취소되고 한 번 보낸다', async () => {
  const { calls, share } = harness()
  const first = new AbortController()
  const r1 = outcome(share.request(ME, { signal: first.signal, retain: true }))
  first.abort()
  const r2 = share.request(ME, { signal: new AbortController().signal, retain: true })
  assert.equal(calls.length, 2)
  assert.equal(calls[0].signal.aborted, true)
  calls[1].resolve(page(1))
  assert.equal((await r1).error.name, 'AbortError')
  assert.equal((await r2).totalElements, 1)
})

test('건수가 진행 중인 헤더 요청에 합류했다면 완료 값은 다음 건수 요청에서 재사용하지 않는다', async () => {
  const { calls, share } = harness()
  share.request(ME, { signal: new AbortController().signal, retain: true })
  const joined = share.request(ME, { signal: new AbortController().signal, reuse: true })
  calls[0].resolve(page(3))
  assert.equal((await joined).totalElements, 3)
  share.request(ME, { signal: new AbortController().signal, reuse: true })
  assert.equal(calls.length, 2)
})

test('오래된 헤더 결과(재사용 시간 초과)는 쓰지 않고 새로 요청한다', async () => {
  const { calls, share, advance } = harness()
  const done = share.request(ME, { signal: new AbortController().signal, retain: true })
  calls[0].resolve(page(3))
  await done
  advance(REUSE_WINDOW_MS + 1)
  share.request(ME, { signal: new AbortController().signal, reuse: true })
  assert.equal(calls.length, 2)
  const fresh = harness()
  const ok = fresh.share.request(ME, { signal: new AbortController().signal, retain: true })
  fresh.calls[0].resolve(page(3))
  await ok
  fresh.advance(REUSE_WINDOW_MS)
  await fresh.share.request(ME, { signal: new AbortController().signal, reuse: true })
  assert.equal(fresh.calls.length, 1)
})

test('A 성공 → B 로딩 → A 복귀: 새 A가 끝나기 전에는 예전 A 결과를 쓰지 않는다', () => {
  const a = { key: 'A', generation: 1, status: 'success', pageData: page(10), error: null }
  assert.equal(pickCurrentResult(a, 'A', 1), a)
  assert.equal(pickCurrentResult(a, 'B', 2).status, 'loading')
  // 복귀: 같은 key여도 세대가 3으로 달라 불러오는 중
  assert.equal(pickCurrentResult(a, 'A', 3).status, 'loading')
  const again = { key: 'A', generation: 3, status: 'success', pageData: page(11), error: null }
  assert.equal(pickCurrentResult(again, 'A', 3), again)
  // 늦게 온 이전 세대의 응답(취소 누락)이 저장돼도 현재 세대가 아니면 쓰지 않는다
  assert.equal(pickCurrentResult(a, 'A', 4).status, 'loading')
})

// 화면 연결(훅·페이지)은 브라우저 없이 코드로 확인한다.
test('헤더·건수 훅은 공유 요청을 쓰고, 건수는 목록 성공 뒤에만 시작하며, 토큰을 키나 로그에 쓰지 않는다', () => {
  const read = (path) => readFileSync(`${root}/${path}`, 'utf8')
  const header = read('src/features/meeting/hooks/useMyLiveMeeting.js')
  const counts = read('src/features/meeting/hooks/useOverviewCounts.js')
  const pageSource = read('src/features/meeting/pages/MeetingListPage.jsx')
  const share = read('src/features/meeting/api/overviewShare.js')
  const api = read('src/features/meeting/api/overviewApi.js')
  assert.match(header, /getSharedOverviewMeetings\(\{ tab: 'me', page: 0, size: 1 \}, \{ signal: controller\.signal, retain: true \}\)/)
  assert.match(counts, /getSharedOverviewMeetings\(query, \{ signal: controller\.signal, reuse: key === 0 \}\)/)
  const meetingsHook = read('src/features/meeting/hooks/useOverviewMeetings.js')
  assert.match(meetingsHook, /pickCurrentResult\(result, key, requestNumber\)/)
  assert.match(meetingsHook, /stalePageData = current\.status === 'loading' && result\?\.status === 'success'/)
  assert.match(counts, /if \(!active\) return undefined/)
  assert.match(counts, /const next = ready \? request : null/)
  assert.match(pageSource, /useOverviewCounts\(\{ tab, absentOnly, keyword, key: attempt, ready: status === 'success' \}\)/)
  assert.doesNotMatch(share, /console\./)
  assert.doesNotMatch(counts + header, /getAccessToken|localStorage/)
  assert.match(api, /readSession: \(\) => \(typeof localStorage === 'undefined' \? null : getAccessToken\(\)\)/)
})

let failed = 0
for (const [name, fn] of cases) {
  try {
    await fn()
    console.log(`ok   ${name}`)
  } catch (error) {
    failed += 1
    console.log(`FAIL ${name}\n${error.stack}`)
  }
}
if (failed) {
  console.log(`FAIL ${failed}/${cases.length}`)
  process.exit(1)
}
console.log(`PASS ${cases.length}`)
