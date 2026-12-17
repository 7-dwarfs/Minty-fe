import { useEffect, useState } from 'react'
import { getSharedOverviewMeetings } from '../api/overviewApi.js'
import { OVERVIEW_TABS } from '../services/overview.js'

// 지금 탭이 아닌 두 탭의 회의 수. 탭마다 한 건짜리 쪽(size=1)을 한 번 요청해 totalElements만 읽는다(회의별 요청 없음).
// 지금 탭의 수는 목록 응답의 totalElements를 쓴다(쓰는 쪽).
// 미참석 회의를 고르면 전체·부서 회의 수도 미참석만 센다. 내 회의에는 미참석이 없으므로 늘 전체 수다.
// 검색어가 있으면 세 탭 모두 검색 결과 수다.
// 실패한 탭은 숫자를 비운다. key가 바뀌면(다시 시도) 다시 센다.
// 지금 탭의 목록이 성공한 뒤(ready)에야 센다. 쪽·정렬만 바뀔 때는 다시 세지 않는다.
// 내 회의 기본 조건은 헤더가 이미 요청한 결과(진행 중이면 그 요청)를 나눠 쓴다. 다시 시도(key>0)는 새로 센다.
export default function useOverviewCounts({ tab, absentOnly, keyword = '', key, ready = true }) {
  const [result, setResult] = useState({ request: null, counts: {} })
  const [armed, setArmed] = useState(null)
  const request = JSON.stringify([tab, absentOnly, keyword, key])
  // 목록이 성공한 조건은 이후 쪽·정렬 변경으로 목록이 다시 불러와도 계속 센 것으로 본다(렌더 중 상태 조정).
  // 조건(탭·미참석·검색어·다시 시도)이 바뀌면 이전에 성공한 조건으로 돌아가더라도 새 목록이 성공할 때까지 기다린다.
  if (armed !== request) {
    const next = ready ? request : null
    if (armed !== next) setArmed(next)
  }
  const active = armed === request

  useEffect(() => {
    if (!active) return undefined
    const controller = new AbortController()
    const others = OVERVIEW_TABS.map((option) => option.value).filter((value) => value !== tab)
    const save = (value, total) => {
      if (controller.signal.aborted) return
      setResult((previous) => ({
        request,
        counts: { ...(previous.request === request ? previous.counts : {}), [value]: total },
      }))
    }
    for (const value of others) {
      const query = { tab: value, page: 0, size: 1, absentOnly: absentOnly && value !== 'me', keyword }
      getSharedOverviewMeetings(query, { signal: controller.signal, reuse: key === 0 }).then(
        (pageData) => save(value, pageData.totalElements),
        () => save(value, undefined),
      )
    }
    return () => controller.abort()
  }, [active, request, tab, absentOnly, keyword, key])

  // 조건이 바뀐 직후에는 이전 조건의 수를 보이지 않는다.
  return result.request === request ? result.counts : {}
}
