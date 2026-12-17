# [기술 노트] 회의 목록 속도 개선: React 커스텀 훅과 useMemo 활용 (F-003-001)

이 노트는 [FE #118](https://github.com/7-dwarfs/Minty-fe/issues/118)에서 바뀐 회의 목록의 데이터 흐름을 처음 보는 팀원이 빨리 잡도록 쓴 것이다. 화면 모양과 문구는 다루지 않고, "회의를 언제 어떻게 받고, 조건을 바꿀 때 어떻게 계산하는가"만 코드에 근거해 설명한다. 속도는 **요청 횟수와 계산이 일어나는 시점**으로만 설명하고, 측정한 시간은 적지 않는다(측정하지 않았다).

**BE와의 관계.** 조건을 바꿀 때 요청을 없앤 것(이 노트)은 [BE #183](https://github.com/7-dwarfs/Minty-be/issues/183)에 기댄다. 받은 목록만으로 부서 탭과 이름 검색을 계산하려면 회의마다 `inMyDepartment`, `hostName`, `attendeeNames`가 있어야 하고, BE #183이 이 세 값을 목록 응답에 더했다. BE 목록 API는 `size`에 상한을 두지 않아 쪽 크기 200 요청을 그대로 받는다.

## 1. 한눈에 보기

- 목록 화면은 들어올 때 회사의 회의를 **한 번에(200건 단위로)** 받아 메모리에 둔다.
- 탭·쪽·정렬·미참석·검색어를 바꿀 때는 **서버에 요청하지 않고**, 받아 둔 배열에서 `useMemo`로 계산한다. 요청 수는 0회다.
- 이 일을 `useMeetingOverview` 커스텀 훅 하나가 맡고, 화면(`MeetingListPage`)은 `{ status, pageData, counts, error, reload }`만 받아 그린다.
- 헤더의 「회의실 입장」용 요청(`useMyLiveMeeting`)은 이 흐름과 별도다.

## 2. 기존 동작과 불편의 원인

기존에는 "보이는 쪽 하나"를 서버에 묻는 방식이었다. 목록 조건(탭·쪽·정렬·미참석·검색어)이 바뀔 때마다 그 조건의 10건짜리 쪽을 서버에서 새로 받았다.

| 조건을 바꾸면 | 기존 요청 |
|---|---|
| 탭·미참석·검색어 | 목록 1회 + 나머지 두 탭의 건수용 요청 2회(한 건짜리 쪽을 받아 `totalElements`만 읽음, 목록이 성공한 뒤) |
| 쪽·정렬 | 목록 1회 |
| 화면 진입 | 목록 1회 + 건수용 2회(기본 조건이면 내 회의 건수는 헤더 요청을 나눠 써서 새 요청이 1회 줄 수 있음) |

불편의 원인은 세 가지였다.

1. **조건을 바꿀 때마다 서버 왕복이 생긴다.** 쪽을 넘기거나 열 이름을 눌러 정렬하는 단순한 동작도 응답이 올 때까지 기다린다. 그동안은 불러오는 중 상태가 되어, 표가 이전 쪽을 붙잡고 있어야 했다.
2. **탭 건수를 세려고 요청이 따로 든다.** 건수는 "그 조건의 전체 개수"이므로 탭마다 요청해야 알 수 있었다.
3. **요청이 겹치고 엇갈릴 수 있다.** 조건이 빠르게 바뀌면 앞 요청의 응답이 뒤 요청의 결과처럼 보이지 않게 요청 번호·공유·재사용 같은 장치가 더 필요했다.

회사의 회의 수가 화면이 한 번에 보여 줄 수 있는 양(10건)보다 훨씬 많아도, 목록 자체는 "받아서 거르고 정렬하고 자르는" 계산으로 충분한 크기라는 판단이 이 변경의 바탕이다. 그 판단이 맞지 않는 경우는 6절에 적었다.

## 3. 기술 선택과 이유

### 3.1 커스텀 훅 `useMeetingOverview`

요청, 취소, 오류, 계산을 한 곳에 모으고 화면에는 결과만 준다. 화면 컴포넌트는 `useMeetingOverview(listQuery)` 한 줄로 쓰고, 주소(`?tab=`, `?page=` …)를 읽어 조건을 만드는 일과 그리는 일에만 집중한다. 훅이 돌려주는 모양이 바뀌지 않는 한 내부 방식을 바꿔도 화면은 고치지 않는다.

### 3.2 `useEffect`는 "받아 오기"에만 쓴다

서버에서 받아 오는 일은 렌더링 밖의 일(바깥 세계와 맞추는 일)이라 `useEffect`가 맞다. 그런데 이 효과의 의존성은 `[attempt]` 하나다. 조건(탭·쪽·정렬 …)은 의존성에 없으므로 **조건이 바뀌어도 효과는 다시 실행되지 않는다.** `attempt`는 처음 0이고 「다시 시도」(`reload`)를 누를 때만 1씩 올라간다.

### 3.3 조건에서 나오는 값은 `useMemo`로 계산한다

탭·쪽·정렬로 만들어지는 목록은 "받은 배열과 조건에서 언제나 같은 값이 나오는" 파생 값이다. 이런 값을 `useState`에 담고 `useEffect`로 맞추면 한 번 더 렌더링되고 한 프레임 동안 어긋난 값이 보일 수 있다. 렌더링 중에 바로 계산하면 이 문제가 없고, 계산이 무거울 수 있는 부분(거르기·정렬)만 `useMemo`로 감싸 입력이 같으면 이전 결과를 쓴다.

`useMemo`는 **빠르게 하기 위한 캐시**이지 의미를 정하는 장치가 아니다. React가 캐시를 버려도 결과는 같아야 하므로, 계산 함수는 모두 순수 함수로 두었다.

### 3.4 계산은 순수 함수로 `overview.js`에 둔다

`filterMeetings`, `sortMeetings`, `paginateMeetings`, `countTabs`, `loadAllMeetings`는 React를 모르는 순수 함수다. 훅은 이 함수를 `useMemo` 안에서 부를 뿐이다. 화면 없이 입력과 출력만으로 검사할 수 있고, 훅이 하는 일(언제 부르는가)과 함수가 하는 일(무엇을 계산하는가)이 나뉜다.

## 4. 실제 적용 코드와 설명

### 4.1 훅 본문: 한 번 받고 → 세 단계로 계산

```js
// useMeetingOverview.js
export default function useMeetingOverview({ tab, page, sort, absentOnly, keyword = '' }) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState(null)
  const reload = useCallback(() => setAttempt((value) => value + 1), [])

  useEffect(
    () => runOverviewLoad(getAllOverviewMeetings, (outcome) => setResult({ attempt, ...outcome })),
    [attempt],
  )

  const current = result?.attempt === attempt ? result : null
  const meetings = current?.status === 'success' ? current.meetings : null
  // 정렬 객체는 렌더마다 새로 만들어지므로 값(열·방향)으로 비교한다.
  const sortBy = sort?.sortBy ?? null
  const direction = sort?.direction ?? null

  const counts = useMemo(
    () => (meetings ? countTabs(meetings, { absentOnly, keyword }) : {}),
    [meetings, absentOnly, keyword],
  )
  const sorted = useMemo(
    () => (meetings ? sortMeetings(filterMeetings(meetings, { tab, absentOnly, keyword }), sortBy ? { sortBy, direction } : null) : null),
    [meetings, tab, absentOnly, keyword, sortBy, direction],
  )
  const pageData = useMemo(() => (sorted ? paginateMeetings(sorted, page) : null), [sorted, page])

  return { status: current?.status ?? 'loading', pageData, counts, error: current?.error ?? null, reload }
}
```

읽는 순서는 이렇다.

1. **상태 두 개.** `attempt`는 몇 번째 요청인지, `result`는 마지막으로 도착한 결과(`{ attempt, status, meetings, error }`)다.
2. **효과.** `runOverviewLoad`가 요청을 시작하고, 정리 함수(취소)를 그대로 돌려준다. 효과가 다시 실행되거나 화면이 사라지면 React가 이 정리 함수를 불러 요청을 취소한다.
3. **`current`.** `result.attempt`가 지금 `attempt`와 같을 때만 그 결과를 쓴다. 「다시 시도」를 누르면 `attempt`가 먼저 올라가므로 이전 오류나 이전 목록은 새 요청이 끝날 때까지 쓰이지 않고 곧바로 불러오는 중(`'loading'`)이 된다.
4. **`sortBy`, `direction`.** 화면이 넘긴 `sort`는 렌더링마다 새 객체다. 객체를 그대로 의존성에 넣으면 값이 같아도 매번 달라진 것으로 보여 `useMemo`가 쓸모없어진다. 그래서 문자열 두 개로 풀어 의존성에 쓴다.
5. **계산 세 단계.** `counts`, `sorted`, `pageData`가 서로 다른 입력만 보도록 나눴다(4.4절).

### 4.2 받아 오기: 200건 단위, 첫 쪽 뒤에는 4개씩 병렬

```js
// overview.js
export const FETCH_PAGE_SIZE = 200
export const FETCH_CONCURRENCY = 4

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
```

```js
// overviewApi.js
export function getAllOverviewMeetings({ signal } = {}) {
  return loadAllMeetings((page) => getOverviewMeetings({ tab: 'all', page, size: FETCH_PAGE_SIZE }, { signal }), { signal })
}
```

- 처음에는 `tab: 'all'`의 0쪽을 크기 200으로 요청한다. 정렬·검색·미참석 같은 조건은 보내지 않는다(서버 기본 순서).
- 응답의 `totalPages`로 남는 쪽을 안다. 그래서 첫 응답이 와야 다음 요청을 정할 수 있다(첫 쪽은 병렬이 될 수 없다).
- 남는 쪽은 4개씩 묶어 `Promise.all`로 동시에 요청하고, 한 묶음이 모두 끝나면 다음 묶음을 시작한다. 쪽이 아주 많아도 한꺼번에 몰리지 않게 한 것이다.
- 쪽 수는 서버가 알려 주는 `totalPages`를 따르므로, 서버가 쪽 크기를 줄여 응답해도 끝까지 받는다(요청 수만 늘어난다).
- 받는 도중 목록이 바뀌어 같은 `meetingId`가 두 번 오면 먼저 받은 것만 남긴다.
- 어느 한 쪽이라도 실패하면 `Promise.all`이 실패하고 목록 전체가 오류 상태가 된다(일부만 보여 주지 않는다).

요청 수와 순서대로 기다리는 횟수는 쪽 수 `T`(= 회의 수 / 200 올림)로 코드에서 바로 계산된다.

| 회의 수 | 쪽 수 T | 요청 수 | 순서대로 기다리는 횟수 |
|---|---|---|---|
| 200건 이하 | 1 | 1 | 1 |
| 201 ~ 1,000건 | 2 ~ 5 | T | 2 |
| 1,001 ~ 1,800건 | 6 ~ 9 | T | 3 |

순서대로 기다리는 횟수는 `1 + ceil((T - 1) / 4)`이다. 이 표는 코드의 구조에서 센 값이고 소요 시간이 아니다.

### 4.3 요청 시작과 취소: `runOverviewLoad`

```js
// overview.js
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
```

- 시작할 때마다 새 `AbortController`를 만든다. 신호(`signal`)는 Axios 요청과 `loadAllMeetings`의 묶음 사이 확인에 모두 전달된다.
- 돌려주는 `() => controller.abort()`는 `useEffect`의 정리 함수가 된다. 화면을 떠나거나 `attempt`가 바뀌면 진행 중인 요청이 취소되고, 아직 시작하지 않은 묶음은 요청하지 않는다.
- 결과를 전달하기 전에 `aborted`를 확인한다. 취소된 요청의 응답은 성공이든 실패든 상태에 들어가지 않는다.
- 개발 중 `StrictMode`는 효과를 "시작 → 정리 → 시작" 순서로 한 번 더 돌린다. 앞 요청은 정리에서 취소되고 뒤 요청의 결과만 쓰인다. 그래서 개발 중에는 진입 때 요청이 한 번 더 시작될 수 있지만(앞 것은 취소됨) 상태가 꼬이지는 않는다.

### 4.4 `useMemo` 의존성: 입력이 바뀐 계산만 다시 한다

| 값 | 하는 일 | 의존성 | 다시 계산되는 때 |
|---|---|---|---|
| `counts` | 세 탭의 건수(`countTabs`) | `meetings`, `absentOnly`, `keyword` | 받은 목록, 미참석, 검색어가 바뀔 때 |
| `sorted` | 탭·미참석·검색어로 거르고(`filterMeetings`) 정렬(`sortMeetings`) | `meetings`, `tab`, `absentOnly`, `keyword`, `sortBy`, `direction` | 위 입력이 바뀔 때 |
| `pageData` | 10건씩 자르기(`paginateMeetings`) | `sorted`, `page` | 정렬된 목록이나 쪽이 바뀔 때 |

- **쪽을 넘기면** `pageData`만 다시 계산한다. 거르기와 정렬은 다시 하지 않고 이미 정렬된 배열을 잘라 낸다.
- **탭을 바꾸면** `counts`는 다시 계산하지 않는다. 건수는 세 탭을 모두 한 번에 세므로 어느 탭이 선택됐는지와 무관하다.
- **정렬을 바꾸면** `counts`는 그대로이고 `sorted`와 `pageData`만 다시 계산한다.
- `meetings`는 `current.meetings`로, 결과가 바뀌지 않는 한 같은 배열 참조다. 「다시 시도」로 새로 받으면 새 배열이 되어 세 계산이 모두 다시 돈다.
- `sortMeetings`는 받은 배열을 바꾸지 않고 복사해서 정렬한다(`[...meetings].sort`). 원본이 그대로여야 `meetings`를 의존성으로 쓰는 다른 계산이 어긋나지 않는다.

거르는 순서는 탭 → 미참석 → 검색어이고, 받은 순서는 바꾸지 않는다. 검색어는 회의명, 주최자 이름, 수락한 참여자 이름에 부분 일치하며 대소문자를 가리지 않는다. 정렬은 열을 고르면 진행 중 회의를 맨 위에 고정한 뒤 고른 열로 정렬하고, 같은 값은 기본 순서로 정한다. 열을 고르지 않으면 기본 순서(내 진행 중 → 내 예정 → 남의 진행 중 → 남의 예정 → 종료)다. 화면은 이 계산 결과를 그대로 그린다.

### 4.5 헤더는 별도다

헤더의 「회의실 입장」은 `useMyLiveMeeting`이 `tab: 'me'`, `size: 1`로 한 건만 묻는다. 이 훅의 효과는 화면 경로(`pathname`)가 바뀔 때 다시 실행되므로, 목록의 탭·쪽 같은 조건은 주소의 쿼리만 바꿀 뿐 이 요청을 다시 부르지 않는다. 목록 훅과 헤더 훅은 서로의 결과를 나누어 쓰지 않는다.

## 5. 전후 비교

### 5.1 요청 횟수

| 상황 | 기존 | 변경 후 |
|---|---|---|
| 화면 진입(회의 200건 이하) | 목록 1 + 건수 2 = 3회(내 회의 건수가 헤더 요청을 나눠 쓰면 새 요청 2회) | 1회 |
| 화면 진입(회의 201건 이상) | 목록 1 + 건수 2 = 3회(위와 같음) | T회(4.2절 표) |
| 탭·미참석·검색어 변경 | 3회(목록 1 + 건수 2) | **0회** |
| 쪽·정렬 변경 | 1회 | **0회** |
| 「다시 시도」 | 같은 조건을 다시 요청 | 전체를 처음부터 다시 요청(T회) |
| 헤더 「회의실 입장」 | 1회(기본 조건의 내 회의 건수와 나눠 씀) | 별도 1회(나눠 쓰지 않음) |
| 조건 변경 때 화면 | 불러오는 중으로 바뀌며 이전 쪽을 붙잡음 | 불러오는 중 없이 바로 바뀜 |

회의가 많아지면 진입 때의 요청과 기다림은 오히려 늘어난다(T회, 기다리는 횟수 `1 + ceil((T-1)/4)`). 이 변경은 "처음 한 번의 비용을 내고, 이후 조작의 서버 왕복을 없앤다"는 교환이다.

### 5.2 흐름도

```mermaid
flowchart TD
    A["화면 진입 / 다시 시도"] --> B["useEffect: attempt 기준으로 실행"]
    B --> C["runOverviewLoad: 새 AbortController"]
    C --> D["0쪽 요청 (200건)"]
    D --> E{"totalPages 가 1보다 큰가"}
    E -- "아니오" --> G["meetings 배열 확정"]
    E -- "예" --> F["남는 쪽을 4개씩 병렬 요청, 묶음이 끝나면 다음 묶음"]
    F --> G
    G --> H["counts: 세 탭 건수"]
    G --> I["sorted: 거르기 후 정렬"]
    I --> J["pageData: 10건 자르기"]
    K["탭 / 쪽 / 정렬 / 미참석 / 검색어 변경"] -. "요청 없음, 해당 useMemo만 다시 계산" .-> H
    K -.-> I
    K -.-> J
    L["화면 이탈 / 효과 정리"] -. "abort" .-> C
```

## 6. 기대와 한계

### 기대할 수 있는 것

- 한 번 받은 뒤에는 탭 전환, 쪽 넘기기, 정렬, 미참석 보기, 검색이 서버 왕복 없이 바뀐다. 네트워크 상태에 따라 조작이 느려지지 않는다.
- 탭 건수를 따로 요청하지 않는다. 건수와 목록이 같은 배열에서 나오므로 서로 어긋나지 않는다.
- 요청이 하나의 흐름(`attempt`)으로 관리되어, 이전 요청의 응답이 뒤늦게 와도 상태에 반영되지 않는다.
- 렌더링하는 행은 늘 10건이다. 회의가 많아져도 화면에 그리는 비용은 늘지 않고, 늘어나는 것은 거르기·정렬 계산뿐이다.

### 한계와 주의

- **재조회가 없다.** 받은 목록은 화면에 들어온 시점의 스냅샷이다. 화면에 머무는 동안 서버에서 회의 상태(예정 → 진행 중 등)가 바뀌어도 반영되지 않는다. 다시 받는 때는 화면에 다시 들어올 때와 오류 상태에서 「다시 시도」를 누를 때뿐이고, 성공 상태에서 직접 새로 고치는 버튼은 없다. 화면을 떠났다 돌아오면 훅이 새로 만들어져 전체를 다시 받으며, 화면 사이에 남겨 두는 캐시는 없다.
- **대량 데이터.** 회의 수에 상한이 없고, 목록은 모든 쪽이 도착해야 보인다(일부만 먼저 보여 주지 않는다). 회의가 많을수록 진입 때의 기다림이 길어지고 메모리에 두는 양도 늘며, 한 쪽이라도 실패하면 전체가 오류가 된다. 거르기·정렬·건수 계산은 브라우저의 메인 스레드에서 돌고(워커 없음), 검색어를 확정할 때마다(Enter·돋보기) 모든 회의의 제목·이름을 훑는다. 어느 건수부터 불편해지는지는 측정하지 않았으므로 정해진 기준이 없다. 건수가 크게 늘 것으로 보이면 서버 쪽 거르기·정렬로 되돌리거나 섞는 방안을 검토해야 한다.
- **받는 도중의 변화.** 쪽을 나눠 받는 동안 회의가 추가·삭제되면 같은 회의가 두 번 올 수 있고(중복은 제거한다), 반대로 어떤 회의가 건너뛰어질 수도 있다(코드는 누락을 알아내지 못한다). 서버가 쪽을 나누는 방식에 따른 가능성이므로 서버와 함께 확인이 필요하다.
- **정렬 규칙이 서버와 이중으로 있다.** 거르기·정렬·쪽 나누기를 서버 규칙에 맞춰 화면에도 옮겨 두었다. 서버의 기본 순서나 정렬 규칙이 바뀌면 `overview.js`도 함께 고쳐야 하고, 그러지 않으면 서버가 정렬한 결과와 화면이 달라진다. 글자 순서는 `Intl.Collator('en', { sensitivity: 'base' })`로 맞췄지만 서버 데이터베이스의 정렬과 모든 문자에서 같은지는 이 노트에서 검증하지 않았다. 검색도 응답에 들어 있는 주최자·참여자 이름 필드가 있어야 맞는다.
- **헤더와 목록의 요청은 따로다.** 화면에 들어오면 헤더용 한 건짜리 요청과 목록 요청이 각각 나간다. 서로의 결과를 나누어 쓰지 않는다(기존의 요청 공유 장치 `overviewShare.js`는 지웠다).
- **`useMemo`는 정확성의 근거가 아니다.** 의존성을 빠뜨리면 이전 값이 남아 화면이 어긋난다. 의존성을 바꿀 때는 4.4절 표와 같이 "무엇이 입력인가"를 먼저 따져야 한다.

## 7. 직접 확인하는 법

1. 브라우저 개발자 도구의 Network 탭을 열고 `/meetings`에 들어간다. 회의가 200건 이하라면 목록 요청이 크기 200으로 한 번 나간다(개발 중에는 `StrictMode` 때문에 앞 요청이 취소된 항목이 하나 더 보일 수 있다).
2. 탭, 쪽, 정렬, 미참석, 검색을 바꿔 본다. 새 목록 요청이 생기지 않아야 한다.
3. 서버를 끄거나 요청을 막아 오류 화면을 만든 뒤 「다시 시도」를 눌러 처음부터 다시 받는지 본다.

## 8. 용어

| 용어 | 이 기능에서의 뜻 |
|---|---|
| 커스텀 훅 | `use`로 시작하는 함수. 상태와 효과를 묶어 화면에서 재사용하는 단위 |
| `useEffect` | 렌더링 뒤에 바깥 세계(서버 요청 등)와 맞추는 일을 하는 훅 |
| `useMemo` | 의존성이 같으면 이전 계산 결과를 다시 쓰는 캐시 |
| `AbortController` | 진행 중인 요청을 취소하는 신호를 만드는 브라우저 기능 |
| `attempt` | 몇 번째 받기인지 세는 값. 결과가 지금 요청의 것인지 가리는 데 쓴다 |
| `totalPages` | 서버가 알려 주는 전체 쪽 수. 남는 쪽을 몇 번 요청할지 정한다 |
| 파생 값 | 상태에서 계산으로 얻을 수 있는 값. 따로 상태로 두지 않는다 |
| `StrictMode` | 개발 중 효과를 한 번 더 돌려 정리가 잘 되는지 확인하는 React 모드 |

## 9. 참고 자료

- [React useMemo](https://react.dev/reference/react/useMemo)
- [React useEffect](https://react.dev/reference/react/useEffect)
- [React: You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect)
- [React: Reusing Logic with Custom Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks)
- [MDN AbortController](https://developer.mozilla.org/en-US/docs/Web/API/AbortController)
- [MDN Promise.all()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all)
- [MDN Intl.Collator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Collator)
