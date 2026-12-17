import { useEffect, useState } from 'react'
import { getOverviewMeetings } from '../api/overviewApi.js'
import { OVERVIEW_TABS } from '../services/overview.js'

// 지금 탭이 아닌 두 탭의 회의 수. 탭마다 한 건짜리 쪽(size=1)을 한 번 요청해 totalElements만 읽는다(회의별 요청 없음).
// 지금 탭의 수는 목록 응답의 totalElements를 쓴다(쓰는 쪽).
// 미참석 회의를 고르면 전체·부서 회의 수도 미참석만 센다. 내 회의에는 미참석이 없으므로 늘 전체 수다.
// 검색어가 있으면 세 탭 모두 검색 결과 수다.
// 실패한 탭은 숫자를 비운다. key가 바뀌면(다시 시도) 다시 센다.
export default function useOverviewCounts({ tab, absentOnly, keyword = '', key }) {
  const [result, setResult] = useState({ request: null, counts: {} })
  const request = JSON.stringify([tab, absentOnly, keyword, key])

  useEffect(() => {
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
      getOverviewMeetings(query, { signal: controller.signal }).then(
        (pageData) => save(value, pageData.totalElements),
        () => save(value, undefined),
      )
    }
    return () => controller.abort()
  }, [request, tab, absentOnly, keyword])

  // 조건이 바뀐 직후에는 이전 조건의 수를 보이지 않는다.
  return result.request === request ? result.counts : {}
}
