# 디자인 확인 목록 (2026-12-14, 최신 main 기준)

공통 컴포넌트 42개를 최신 main(`632b70a`, #33 Figma 최종본 반영)의 DESIGN.md·tokens.css로 다시 만들며 나온 목록이다. #39 작업이며, 코드에는 같은 내용이 주석으로 있다.

```powershell
git grep -n "토큰 밖 값" -- src/shared/components
git grep -n "확인 필요" -- src/shared/components
```

- **토큰 밖 값, 6절 결정 대기**: DESIGN.md에 값은 있지만 tokens.css에 토큰이 없다. 그 값을 그대로 썼다.
- **확인 필요**: DESIGN.md에 값이 없어 고른 값이다. 정답이 아닐 수 있다.

## 1. 수치

| 항목 | 이전 시험(button-trial, 12-11, main `53c4e76`) | 이번(12-14, main `632b70a`) |
| --- | --- | --- |
| 컴포넌트 폴더 | 39 | 42 |
| 파일 수(.jsx + .module.css) | — | 91 (index.js·README 포함 134) |
| 줄 수(.jsx + .module.css) | — | 3,795 |
| hex 직접 사용 | 0 | 0 |
| 이전 이름(삭제 예정) 별칭 사용 | 해당 없음(별칭이 생기기 전) | 0 (별칭 42개 전부 검사) |
| 토큰 밖 값 | 18곳 | 5곳 (3가지 값) |
| 확인 필요 | 41곳 | 75곳 |
| `npm run lint` · `npm run build` | 통과 | 통과 (확인 페이지 진입점도 따로 빌드해 통과) |

- 색을 `rgb()`로 쓴 곳은 4곳이고, 모두 토큰 밖 값(흰색 8%·22%)이다.
- 확인 필요가 늘어난 이유: 새로 만든 컴포넌트(Dropdown, EmptyState, ChatMessage, CalendarDay, CalendarEvent, Textarea, AiSummaryStatusBadge, NotificationDropdown 등)는 DESIGN.md에 이름·상태만 있고 여백·글자 값이 비어 있다. 또 바뀐 모양(검색창, 보기 전환, 아이콘 버튼)의 빈 값을 하나씩 표시했다. 주석 한 줄에 값이 여러 개 들어간 곳도 있다.

### 이전 시험에서 바뀐 컴포넌트 목록

| 바뀜 | 컴포넌트 | 이유 |
| --- | --- | --- |
| 이름 바꿈 | `SocialLoginButton` → `SocialButton`, `MapZoomControl` → `MapZoom` | 지시한 이름 |
| 새로 만듦 | `AiSummaryStatusBadge`, `Textarea`, `Dropdown`, `NotificationDropdown`, `EmptyState`, `ChatMessage`, `CalendarDay`, `CalendarEvent` | DESIGN.md 새 항목, 지시 목록 |
| 합침 | `SearchResultList`·`PlaceResultList`·(v2의 `AffiliationResultList`) → `Dropdown type` | Patterns의 "드롭다운" 하나로 |
| 안으로 넣음 | `NotificationItem` → `NotificationDropdown` 폴더, `EventDot` → `CalendarEvent` 폴더 | 혼자 쓰지 않는 부품 |
| 만들지 않음 | `DateInput` | "아직 컴포넌트가 아닌 요소"는 Avatar만 만든다 |
| 만들지 않음 | `SelectedPlaceCard`, `InfoList` | 지시 목록에 없다. 기능 폴더 몫으로 카탈로그 5절에 적었다 |
| 없앰 | `EnterRoomButton` sm(표 안 입장) | `Button variant="live" size="sm"`으로 합침(DESIGN.md button-table) |

## 2. 이전 목록과 대조

이전 시험(12-11, main `53c4e76` 기준 39개, 저장소에 올리지 않음)의 확인 목록 항목마다 적었다. **풀림**: #33의 DESIGN.md·토큰으로 값이 정해졌다. **남음**: 아직 정해지지 않았다. **일부**: 일부만 정해졌다.

### 2-1. 이전 토큰 밖 값 (13항목, 18곳) — 풀림 11 · 남음 2

| 이전 값 | 쓰던 곳 | 결과 | 근거·지금 |
| --- | --- | --- | --- |
| 모서리 6px | 표 안 버튼, 입장 sm, 페이지 번호 | 풀림 | 표 안 버튼은 모서리 MD(button-table). 6px는 가이드에서 빠졌다. 페이지 번호 모서리는 값이 없어 MD(확인 필요) |
| 모서리 4px | Checkbox | 풀림 | `--radius-sm` 4px 토큰이 생겼다 |
| 모서리 3px | TableFilterButton | 풀림 | 3px가 빠졌다. 모서리 값이 없어 확인 필요로 바뀜 |
| 모서리 10px | ViewToggle | 풀림 | 10px가 빠졌다. 탭 모양이 바뀌어 확인 필요로 바뀜 |
| 글자 17px Medium | Button LG | 풀림 | `--font-typography-button-l-bold`·`button-l-medium` 16px |
| 글자 13px Bold | CountBadge 빨강 | 풀림 | `--font-typography-caption-l-bold` |
| 간격 7·9px | CountBadge 좌우 | 풀림 | 값이 빠졌다. md 크기 여백이 없어 확인 필요로 바뀜 |
| 간격 3px | MinutesStatusBadge | 풀림 | 아이콘 없이 글자만, 높이 24·좌우 8 |
| 간격 7px | SidebarItem 하위 메뉴 | 풀림 | 하위 메뉴 높이 36px |
| 흰색 8% | Sidebar·IconButton Hover | **남음** | 토큰 없음. 지금도 토큰 밖 값 |
| 흰색 10% | Sidebar 구분선 | 풀림 | `--white-alpha-10` |
| 흰색 70·80% | 프로필 설정, 하위 메뉴 글자 | 풀림 | `--white-alpha-70`·`--white-alpha-80` |
| 흰색 22% | EnterRoomButton 활성 상자 | **남음** | 토큰 없음. 지금도 토큰 밖 값 |

- 알림 종 모서리 20px(이전에 `full`로 바꿔 씀): DESIGN.md에서 값이 빠졌다. 지금도 `full`이며 확인 필요로 남음.
- 새로 생긴 토큰 밖 값: 회의명 밑줄 간격 3px(DESIGN.md table-meeting-list 값).

### 2-2. 이전 확인 필요 (37항목, 41곳) — 풀림 28 · 일부 4 · 남음 5

| 컴포넌트 | 이전 항목 | 결과 | 근거·지금 |
| --- | --- | --- | --- |
| Button | LG·SM 아이콘 18px | 풀림 | 가이드 세부 규격: 32·40px 16, 48px 20 |
| EnterRoomButton | 상자와 글자 사이 8, 상자 모서리 8 | 풀림 | 회의실 입장 버튼 규격 |
| Checkbox | 체크 아이콘 16px | 풀림 | 10×7 체크 그림 |
| AttendeeChip | ✕ 16px | 풀림 | 참여자 칩 ✕ 16 |
| MeetingRow | chevron 18, 열 너비 | 풀림 | 열 416·110·150·170·140·130, > 아이콘 없음 |
| MeetingStatusBadge | 위아래 4 | 풀림 | 높이 24·좌우 8 |
| MinutesStatusBadge | 아이콘 14→16 | 풀림 | 아이콘 없이 글자만 |
| CountBadge | 회색 글자 | 풀림 | Caption/M/Bold |
| Avatar | 크기별 글자 | 일부 | 24px는 13px로 정해짐. 32·36px 글자는 남음 |
| Toggle | 라벨 간격 8 | 풀림 | 사진 표시 토글 8 |
| ViewToggle | 좌우 16, 아이콘 간격 6 | **남음** | 높이·여백·글자 모두 값 없음 |
| EventSwatch | 링 두께·간격 2 | 풀림 | 스와치 링 2·2. 링 색은 새 확인 필요 |
| ConfirmDialog | 제목·설명 사이 8 | 풀림 | 16 |
| Modal | md 여백 32 | 풀림 | 모달 md 32 |
| PageHeader | ← 간격, 설명 글자 | 일부 | 설명은 Body/L/Medium·secondary로 정해짐. ← 간격과 위아래 여백은 남음 |
| Sidebar | 메뉴 사이 4 | 풀림 | 메뉴 사이 4 |
| Logo | 로고·이름 사이, 접힌 로고 크기 | 풀림 | 8, 28px |
| NotificationButton | 숫자 배지 위치 | 풀림 | 위로 2, 오른쪽 끝 맞춤 |
| MapZoomControl | 구분선 여백 | 풀림 | 너비 32·좌우 8 |
| SelectedPlaceCard | 글자 영역 여백 | 풀림 | 위아래 12·좌우 16 (이번엔 기능 폴더 몫이라 만들지 않음) |
| IconButton | Hover 회색 | 풀림 | 공통 규칙 적용 명시 |
| PlaceResultList | Hover·Focus | 풀림 | 공통 규칙 적용 명시 |
| SearchResultList | 머리 줄 모양 | 일부 | 장소 결과와 같은 모양으로 정해짐. 여백·글자는 남음 |
| ToolbarButton | Hover·Pressed 없음 | 풀림 | 툴바 Hover·Pressed 없음 |
| NotificationItem | 읽은 항목 점 자리 | 풀림 | 점 자리만큼 비움 |
| Pagination | 5칸 | 풀림 | 번호 최대 다섯 칸 |
| Avatar | 이니셜 규칙 | 일부 | 성 빼고·36px 두 글자로 정해짐. 외자·외국 이름은 남음 |
| Sidebar | 하위 메뉴 아래 구분선 | 풀림 | 사이드바 구분선 |
| RoleBadge | 참석자/참여자 | 풀림 | 「참여자」 |
| ConfirmDialog | 설명 15/16px | 풀림 | 14px Body/M/Regular |
| Checkbox | 선택 색 | 풀림 | 딥 민트 = 선택(Do's) |
| MapMarker | 핀 색 | 풀림 | 장소 핀은 딥 민트 |
| MinutesStatusBadge | 상태 값 | 풀림 | 회의록 3가지 + AI 요약 4가지로 컴포넌트 분리 |
| Logo | 로고 파일 | **남음** | SVG 자산 없음 |
| EnterRoomButton | 카메라 그림 | **남음** | SVG·PNG 자산 없음 |
| MapMarker | 핀 그림 | **남음** | 자산 없음(CSS로 그림) |
| Footer | 링크 주소 | **남음** | 주소 미정 |

## 3. 지금 남은 확인 필요 (75곳)

묶어서 정하면 빠르다.

- **그림 자산**(Logo, EnterRoomButton 카메라, MapMarker): 파일만 받으면 끝난다.
- **"회색"만 적힌 색**(Toggle 꺼짐, 요약 대기, 회색 숫자 배지, 비활성 입장 상자, 표 필터·기능 아이콘·종·Ghost 기본 색, 표 머리글·장소·일시 글자, 체크박스 테두리, 스와치 링): "기본 회색 글자는 `text-secondary`, 연한 회색 면은 `bg-subtle`" 같은 규칙 하나로 풀린다.
- **여백·글자가 빈 곳**(드롭다운 항목·머리 줄, 사이드바 안쪽, 헤더 버튼 사이, 페이지 번호 사이, 칩 좌우, 새 컴포넌트 5개): "컨트롤 크기 단계(SM·MD·LG)를 따른다" 규칙으로 대부분 풀린다. 지금도 그 값을 썼다.
- **새 컴포넌트의 모양**(CalendarDay·CalendarEvent·EmptyState·ChatMessage): DESIGN.md에 이름·상태만 있다. Figma에서 칸 크기, 일정 줄 색, 말 바탕 모서리를 읽어 와야 한다.
- **이름**(IconButton `muted`·`rail`): Figma 변형 이름과 같은지.

아래는 코드 주석 전체를 컴포넌트별로 뽑은 것이다.

| 컴포넌트 | 주석 |
| --- | --- |
| `AiSummaryStatusBadge` | 대기는 "회색"이라고만 적혀 있다 · 확인 필요 |
| `AiSummaryStatusBadge` | 글자는 화면에서 읽은 문구다. '요약 대기'와 'AI 요약 대기' 중 어느 쪽인지 DESIGN.md에 없다 · 확인 필요. |
| `AttendeeChip` | 높이 36 · Full · 아바타 24 · 글자 13px. 좌우 여백과 사이 간격은 DESIGN.md에 없다 · 확인 필요 |
| `Avatar` | 32·36px의 글자 스타일은 DESIGN.md에 없다 · 확인 필요 |
| `Avatar` | 사이드바 사진 아바타 테두리: White Alpha 60. 두께는 DESIGN.md에 없다 · 확인 필요 |
| `Avatar` | 외자·외국 이름 규칙은 DESIGN.md에 없다 · 확인 필요. |
| `Button` | Ghost의 글자 색은 DESIGN.md에 없다 · 확인 필요 |
| `Button` | 주요(Primary·Danger) 버튼은 Button/L/Bold. Live도 채움 버튼이라 같이 두었다 · 확인 필요 |
| `CalendarDay` | 날짜 숫자: 공통 Hover(회색 면) · Focus(focus-ring). 글자 스타일 · 확인 필요 |
| `CalendarDay` | 이번 달이 아닌 날 · Disabled의 글자 색 · 확인 필요 |
| `CalendarDay` | 칸 크기·날짜 원 크기·칸 테두리는 DESIGN.md에 없다 · 확인 필요 |
| `CalendarEvent` | 예정·진행·종료의 색 구분은 DESIGN.md에 없다. 회의 상태 배지 색을 따랐다 · 확인 필요 |
| `CalendarEvent` | 일정 줄 높이·여백·모서리·글자 스타일은 DESIGN.md에 없다 · 확인 필요 |
| `ChatMessage` | 이름·시각 줄과 말 바탕 사이, 말 바탕 여백·모서리, 이름·시각 글자 스타일 · 확인 필요 |
| `Checkbox` | 상자 18px · 모서리 SM 4px. 선택 안 됨의 테두리 색은 DESIGN.md에 없다 · 확인 필요 |
| `ConfirmDialog` | 설명 글자 색은 DESIGN.md에 없다 · 확인 필요 |
| `ConfirmDialog` | 회의 정보 박스(모달): 흰 면 + 1px 회색 테두리. 모서리·안쪽 여백은 DESIGN.md에 없다 · 확인 필요 |
| `CountBadge` | md의 높이와 좌우 여백은 DESIGN.md에 없다 · 확인 필요 |
| `CountBadge` | 회색 배지의 바탕·글자 색은 DESIGN.md에 없다 · 확인 필요 |
| `Dropdown` | 머리 줄은 장소 검색 결과가 기준이다. 여백·글자 스타일 · 확인 필요 |
| `Dropdown` | 소속 아래 안내: Neutral/100 바탕. 여백·글자 스타일 · 확인 필요 |
| `Dropdown` | 소속 옵션 48(첫 항목 52) · 좌우 16. 모두 같은 높이로 바꾸지 않는다. 글자 스타일 · 확인 필요 |
| `Dropdown` | 장소: 장소명과 주소 사이 2. 항목 여백 · 확인 필요 |
| `Dropdown` | 참여자 항목 여백·간격 · 확인 필요 |
| `Dropdown` | 선택 상태·추가 동작의 모양이 DESIGN.md에 없어 글자로 보여 준다 · 확인 필요 |
| `EmptyState` | 빈 화면은 이름만 있고 규격이 없다. 여백·글자 스타일·Mobile 차이 모두 · 확인 필요 |
| `EnterRoomButton` | 비활성 아이콘 상자 색은 DESIGN.md에 없다 · 확인 필요 |
| `EnterRoomButton` | 좌우 여백과 글자 스타일은 DESIGN.md에 없어 LG 버튼 값을 썼다 · 확인 필요 |
| `EnterRoomButton` | Figma는 카메라 그림(자산)을 쓴다. 자산 파일이 저장소에 없어 아이콘 videocam으로 대신했다 · 확인 필요 |
| `EventSwatch` | Hover 링: 두께 2 · 간격 2. 링 색은 DESIGN.md에 없다 · 확인 필요 |
| `EventSwatch` | 선택 표시 모양은 DESIGN.md에 없어 흰 체크를 넣었다 · 확인 필요 |
| `FilterChip` | 좌우 여백과 선택 안 됨 글자 색은 DESIGN.md에 없다 · 확인 필요 |
| `Footer` | 링크 사이 간격은 DESIGN.md에 없다 · 확인 필요 |
| `Footer` | 아래쪽 푸터(DESIGN.md footer). 링크 주소는 아직 정하지 않았다 · 확인 필요. 정해지면 쓰는 쪽이 links로 넘긴다. |
| `Header` | 알림 드롭다운은 버튼 아래 오른쪽 끝에 맞춘다. 버튼과의 간격은 DESIGN.md에 없다 · 확인 필요 |
| `Header` | 오른쪽 버튼 사이 간격은 데스크톱 값이 DESIGN.md에 없다 · 확인 필요. 모바일은 8 |
| `IconButton` | Ghost·Filled의 색은 DESIGN.md에 없다 · 확인 필요 |
| `IconButton` | Hover는 회색 배경(공통 규칙). Filled·Primary의 Hover는 DESIGN.md에 없어 넣지 않았다 · 확인 필요 |
| `IconButton` | DESIGN.md는 Ghost·Filled·Primary·Outline을 적었다. muted·rail은 모달 닫기·사이드바 메뉴 버튼 자리에 맞춰 둔 이름이라 Figma 변형 이름과 같은지 · 확인 필요 |
| `Logo` | md 로고 크기와 이름 글자는 DESIGN.md에 없다 · 확인 필요 |
| `Logo` | 자산 파일이 아직 저장소에 없어 같은 크기의 임시 상자에 글자 M을 둔다. 파일을 받으면 .mark를 <img>로 바꾼다 · 확인 필요. |
| `MapMarker` | 핀 그림 자산이 저장소에 없어 CSS로 그렸다 · 확인 필요. 장소 핀은 딥 민트 |
| `MapZoom` | 48×48 두 칸 · 흰 면 · 회색 테두리 · Raised 그림자. 모서리는 DESIGN.md에 없다 · 확인 필요 |
| `MeetingRow` | 장소·일시 글자 색은 DESIGN.md에 없다 · 확인 필요 |
| `MeetingRow` | 표 머리글: 회색 면 + Label/M/Bold. 글자 색은 DESIGN.md에 없다 · 확인 필요 |
| `MeetingRow` | 회의명 링크. 글자 굵기는 DESIGN.md에 없다 · 확인 필요 |
| `MinutesStatusBadge` | 카드 속: 흰 바탕 + 테두리. 테두리 색은 DESIGN.md에 없어 글자 색과 같게 두었다 · 확인 필요 |
| `Modal` | 닫기 ✕: 오른쪽 위 회색 24px, 상자·테두리 없음. 위치는 DESIGN.md에 없다 · 확인 필요 |
| `Modal` | 폼·수정 모달 제목 글자는 DESIGN.md에 없어 대화상자 제목(H3)을 썼다 · 확인 필요 |
| `Modal` | 확인: 위 56 · 좌우와 아래 32, Dialog 그림자. 640 크기의 여백은 440과 같다고 보았다 · 확인 필요 |
| `Modal` | 회의 일정 수정: 1040, Modal 그림자. 안쪽 여백은 역할별 모달 Padding 24를 따랐다 · 확인 필요 |
| `NotificationButton` | 모서리는 DESIGN.md에 없다. 예전 20px가 가이드에서 빠져 원(full)으로 두었다 · 확인 필요 |
| `NotificationButton` | 종 색은 DESIGN.md에 없다 · 확인 필요 |
| `NotificationDropdown` | 굵은 제목: 14px Bold 본문 토큰이 없어 Label/M/Bold를 썼다(줄 높이 20) · 확인 필요 |
| `NotificationDropdown` | 머리 줄 모양과 목록 최대 높이는 DESIGN.md에 없다 · 확인 필요 |
| `NotificationDropdown` | 안쪽 여백·점과 글자 사이·줄 사이는 DESIGN.md에 없다 · 확인 필요 |
| `PageHeader` | ← 버튼은 테두리 없이 제목 왼쪽 바깥에 둔다. 제목과의 간격은 DESIGN.md에 없다 · 확인 필요 |
| `PageHeader` | 좌우 32(태블릿 24, 모바일 16) + 최대 너비 + 가운데 정렬. 위아래 여백은 DESIGN.md에 없다 · 확인 필요 |
| `Pagination` | 칸 사이 간격은 DESIGN.md에 없다 · 확인 필요 |
| `Select` | 기능 아이콘 색은 DESIGN.md에 없다 · 확인 필요 |
| `Sidebar` | 240px, Rail/Bg 바탕, 글자·아이콘 Rail/Icon. 안쪽 여백은 DESIGN.md에 없다 · 확인 필요 |
| `Sidebar` | 좌우 여백·모서리·아이콘과 글자 사이는 DESIGN.md에 없다 · 확인 필요 |
| `Sidebar` | 프로필(프로필=이름 기본). 글자 스타일은 DESIGN.md에 없다 · 확인 필요 |
| `Sidebar` | 하위 메뉴 묶음 아래 구분선(White Alpha 10). 구분선 위아래 여백은 DESIGN.md에 없다 · 확인 필요 |
| `Sidebar` | 하위 메뉴: 36px, White Alpha 80 글자. 들여쓰기는 DESIGN.md에 없다 · 확인 필요 |
| `Sidebar` | 메뉴 아이콘 크기는 DESIGN.md에 없다 · 확인 필요 |
| `SocialButton` | 글자 스타일은 DESIGN.md에 없다 · 확인 필요 |
| `TableFilterButton` | 모서리와 기본 색은 DESIGN.md에 없다 · 확인 필요 |
| `TextField` | 글자 수 카운터의 글자 스타일은 DESIGN.md에 없다 · 확인 필요 |
| `TextField` | 라벨 뒤 * 사이 간격은 DESIGN.md에 없다 · 확인 필요 |
| `Textarea` | 위아래 여백은 DESIGN.md에 없다 · 확인 필요 |
| `Toggle` | 꺼짐은 "회색"이라고만 적혀 있다 · 확인 필요 |
| `Toggle` | 라벨 글자 스타일은 DESIGN.md에 없다 · 확인 필요 |
| `Toggle` | 스위치 크기는 DESIGN.md에 없다. 손잡이 위치 22px에 맞춰 44×24로 두었다 · 확인 필요 |
| `ViewToggle` | 탭 사이 간격, 높이, 좌우 여백, 글자 스타일은 DESIGN.md에 없어 MD 버튼 값을 썼다 · 확인 필요 |

## 4. WorkspaceLayout(#29)과 Figma 규격의 차이

`src/app/layouts/WorkspaceLayout.jsx`·`.module.css`는 고치지 않았다. 지금 레이아웃은 공통 컴포넌트를 쓰지 않는 임시 틀이라 아래 차이가 있다. 레이아웃을 공통 `Sidebar`·`Header`·`Footer`로 바꾸는 일은 별도 이슈가 필요하다.

| 부분 | 지금 WorkspaceLayout | Figma·DESIGN.md 규격 | 공통 컴포넌트 |
| --- | --- | --- | --- |
| 토큰 | 이전 이름 별칭 4곳(`--font-title-l-22-semibold`, `--font-title-s-16-semibold` 2곳, `--font-caption-13-regular`) | 새 이름만(`--font-typography-*`) | 별칭 0 |
| 사이드바 로고 | 글자 「Minty」(22px SemiBold) | 메뉴 버튼 + Logo(심볼 + 이름, 사이 8), 접으면 로고만 28px | `Sidebar`, `Logo` |
| 사이드바 메뉴 | 홈·회의·캘린더·프로필 4개 평면 링크, 아이콘 없음 | 상위 메뉴 40px(navigation-menu, 아이콘) + 하위 메뉴 36px(navigation-submenu, 회의 목록·회의 예약), 메뉴 사이 4 | `Sidebar items`의 `children` |
| 메뉴 높이·글자 | 위아래 12 + 16px SemiBold(약 48px) | 40px / 36px | `SidebarItem` |
| 메뉴 Hover | 선택과 같은 `rail-active-bg` | 흰색 8%(토큰 밖 값) | `SidebarItem` |
| 메뉴 Focus | 없음 | `rail-focus-ring` | `SidebarItem` |
| 구분선 | 없음 | 하위 메뉴 묶음 아래 `white-alpha-10` | `Sidebar` |
| 프로필 | 메뉴의 한 항목 「프로필」 | 아래쪽 프로필 버튼(이름 또는 사진 + 「프로필 설정」 `white-alpha-70`) | `Sidebar user`·`showPhoto` |
| 사이드바 접기 | 없음(항상 240px) | 메뉴 버튼으로 접기, 헤더에 메뉴·로고 | `Sidebar onToggle`, `Header sidebarCollapsed` |
| 헤더 높이·면 | 64px, 흰 면, 아래 테두리 | 같음 | `Header` |
| 헤더 좌우 여백 | 24 | 32 | `Header` |
| 헤더 내용 | 왼쪽 글자 「Minty」 | 제목 없음. 오른쪽에 회의실 입장 → 새 회의 예약 → 알림 | `Header` + `EnterRoomButton`·`Button`·`NotificationButton` |
| 헤더 모바일 | 없음 | 높이 56, 메뉴 버튼 48, 로고 없음, 새 회의 예약 → 회의실 입장 → 알림(글자만, 간격 8) | `Header compact` |
| 알림 드롭다운 | 없음 | 420px, 모바일은 헤더 아래 전체 화면 | `Header notificationPanel` + `NotificationDropdown` |
| 본문 여백 | 사방 24 | 좌우 32(태블릿 24·모바일 16) + 최대 너비 1024·1216·1392 가운데 정렬 | `PageHeader width`(본문 틀은 레이아웃 몫) |
| 푸터 높이 | 47px | 49px(위아래 16) | `Footer` |
| 푸터 내용 | 가운데 「Minty」 한 줄 | 저작권(`text-tertiary`) + 이용약관·개인정보처리방침·고객센터(`text-secondary`) | `Footer` |
| 푸터 글자·여백 | 13px(별칭), 좌우 24 | 12px, 좌우 32 | `Footer` |
| 반응형 | 없음(사이드바 고정) | 모바일 헤더, 좁은 화면 사이드바 접기 | `Header compact`, `Sidebar` |

## 5. 이번에 만들지 않은 것

| 항목 | 이유 |
| --- | --- |
| Date Input, Toast, Mobile Title Line 등 | "아직 컴포넌트가 아닌 요소". 이 중 Avatar만 만들었다 |
| Card Header, 정보 줄(InfoList) | DESIGN.md Patterns에 있지만 지시 목록에 없다 |
| 선택한 장소 카드 | 지시 목록에 없다(Domain 지도는 MapMarker·MapZoom만) |
| Button `Secondary + Selected`(히스토리) | 선택 모양이 DESIGN.md에 없다 |
| 회의실 목록(예약 가능 민트·사용 중 회색) | 기본 `<select>`로 글자 색을 못 그린다 |
