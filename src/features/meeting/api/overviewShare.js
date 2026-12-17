// 같은 조건의 회의 목록 요청을 한 번만 보내고, 요청한 쪽이 여럿이어도 각자 결과를 받게 한다(헤더 ↔ 목록 탭 건수).
// - 키: 로그인 세션 + 정리한 조건(탭·쪽·크기·정렬·미참석·검색어). 토큰 값은 키·로그에 쓰지 않고, 바뀌었는지만 비교한다.
// - 진행 중인 요청: 같은 키면 합류한다. 요청한 쪽마다 따로 취소할 수 있고, 모두 취소해야 실제 요청을 취소한다.
// - 끝난 결과: retain(헤더)이 붙잡고 있는 동안만 남기고, 끝난 지 REUSE_WINDOW_MS 안에 reuse로 부른 쪽이 한 번만 가져간다. 그 밖에는 저장하지 않는다.
//   reuse로 이미 합류한 쪽이 있으면 그 요청의 재사용은 소진된 것으로 본다(다음 탭에서 오래된 건수를 쓰지 않는다).
// - 세션(토큰)이 바뀌면 남은 결과와 진행 중 합류를 모두 끊는다. 실패한 결과는 공유·보관하지 않는다.
export const REUSE_WINDOW_MS = 3000

function abortError() {
  return new DOMException('요청이 취소되었습니다', 'AbortError')
}

function keyOf(generation, { tab, page, size, sort = null, absentOnly = false, keyword = '' }) {
  const trimmed = typeof keyword === 'string' ? keyword.trim() : ''
  return JSON.stringify([generation, tab, page, size, sort ? [sort.sortBy, sort.direction] : null, Boolean(absentOnly), trimmed])
}

export function createOverviewShare({ fetcher, readSession, now = () => Date.now() }) {
  const entries = new Map()
  let session
  let generation = 0

  function currentGeneration() {
    const next = readSession()
    if (next !== session) {
      session = next
      generation += 1
      entries.clear()
    }
    return generation
  }

  function drop(entry) {
    if (entries.get(entry.key) === entry) entries.delete(entry.key)
  }

  function start(key, query) {
    const controller = new AbortController()
    const entry = { key, controller, consumers: 0, retainers: 0, state: 'pending', value: undefined, reusable: false, reuseSpent: false, settledAt: 0, promise: null }
    entry.promise = fetcher(query, { signal: controller.signal }).then(
      (value) => {
        if (controller.signal.aborted) return value
        entry.state = 'done'
        entry.value = value
        entry.settledAt = now()
        entry.reusable = entry.retainers > 0 && !entry.reuseSpent
        if (!entry.reusable) drop(entry)
        return value
      },
      (error) => {
        drop(entry)
        throw error
      },
    )
    // 합류한 쪽이 없어도(전부 취소) 처리하지 않은 거부로 남지 않게 한다.
    entry.promise.catch(() => {})
    entries.set(key, entry)
    return entry
  }

  // getOverviewMeetings와 같은 모양. retain: 끝난 결과를 signal이 취소될 때까지 보관(헤더). reuse: 보관된 결과를 한 번 가져간다(건수).
  function request(query, { signal, retain = false, reuse = false } = {}) {
    if (signal?.aborted) return Promise.reject(abortError())
    const key = keyOf(currentGeneration(), query)
    let entry = entries.get(key)
    if (entry?.state === 'done') {
      if (reuse && entry.reusable && now() - entry.settledAt <= REUSE_WINDOW_MS) {
        entry.reusable = false
        return Promise.resolve(entry.value)
      }
      drop(entry)
      entry = undefined
    }
    entry ??= start(key, query)
    const joined = entry
    if (reuse && joined.state === 'pending') joined.reuseSpent = true
    joined.consumers += 1
    if (retain) joined.retainers += 1

    return new Promise((resolve, reject) => {
      let finished = false
      const finish = () => {
        if (finished) return false
        finished = true
        signal?.removeEventListener('abort', onAbort)
        return true
      }
      const releaseRetain = () => {
        if (!retain) return
        joined.retainers -= 1
        if (joined.retainers <= 0 && joined.state === 'done') drop(joined)
      }
      function onAbort() {
        if (!finish()) {
          releaseRetain()
          return
        }
        joined.consumers -= 1
        if (joined.state === 'pending' && joined.consumers <= 0) {
          joined.controller.abort()
          drop(joined)
        }
        releaseRetain()
        reject(abortError())
      }
      // 끝난 뒤에도 retain은 signal 취소까지 이어지므로 리스너를 유지한다.
      signal?.addEventListener('abort', onAbort)
      joined.promise.then(
        (value) => {
          if (finished) return
          finished = true
          joined.consumers -= 1
          if (!retain) signal?.removeEventListener('abort', onAbort)
          resolve(value)
        },
        (error) => {
          if (finished) return
          finished = true
          joined.consumers -= 1
          signal?.removeEventListener('abort', onAbort)
          if (retain) joined.retainers -= 1
          reject(error)
        },
      )
    })
  }

  return { request, size: () => entries.size }
}
