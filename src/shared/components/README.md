# 공통 컴포넌트 카탈로그

> 초안(2026-12-14), 팀 합의 전. #39에서 작성했다.
> 기준: main `632b70a`(#33 Figma 최종본 반영)의 [`design/DESIGN.md`](../../../design/DESIGN.md), `design/minty.tokens.json`, `src/styles/tokens.css`.

화면을 만들 때 쓸 공통 컴포넌트의 목록이다. 이 문서는 **언제, 무엇을, 어떻게 쓰는지**만 적는다. 색·크기·모서리 같은 **모양의 기준**은 DESIGN.md에 있고, 이 문서에 복사하지 않는다. "모양" 칸은 DESIGN.md Components 절의 항목 이름이다.

## 1. 쓰는 규칙

- `InvitationStatusBadge`: 내 초대 상태 `inviteStatus`가 `PENDING`이면 「수락 대기」를 표시한다. 수락·거절·누락 상태에서는 표시하지 않는다. 회의 상태 배지와 별도로 사용한다. #9 사용자 승인으로 기존 중립 배지의 토큰을 재사용했다.

1. UI를 만들기 전에 2절 표에서 상황에 맞는 컴포넌트를 찾는다. 있으면 그대로 쓰고, 같은 역할의 컴포넌트를 기능 폴더에 새로 만들지 않는다.
2. 2절에 없는 UI가 필요하면 5절(기능 전용 컴포넌트)과 DESIGN.md Components 절을 본다. 거기에도 없으면 만들지 말고 사용자에게 알린다. 공통 컴포넌트 추가는 범위 밖 변경이다([CONTRIBUTING 3절](../../../docs/CONTRIBUTING.md)).
3. 공통 컴포넌트의 색·간격·모서리를 `className`이나 `style`로 덮어쓰지 않는다. 필요한 모양이 props에 없으면 사용자에게 알린다.
4. 기능 폴더의 CSS에는 배치(display, flex, grid, gap, width, margin)만 둔다. 간격은 토큰을 쓴다(3절).
5. 공통 컴포넌트는 props로 데이터를 받고 이벤트(`onClick`, `onChange`, `onSelect` …)로 알린다. API 호출, 상태 저장, 라우팅, 기능 폴더 import는 하지 않는다. 쓰는 쪽(기능 폴더·레이아웃)이 맡는다.
6. Figma 변형을 props로 옮길 때: `Type`·`Size`는 `variant`·`size` prop이 된다. Hover·Focus·Pressed는 prop이 아니라 CSS(`:hover`, `:focus-visible`, `:active`)로 처리한다. `Disabled`만 `disabled` prop이다.
7. Figma에 실제로 있는 변형만 만든다. Size·Type·State 조합을 기계적으로 채우지 않는다. 의미가 다른 상태(회의 상태·AI 요약 상태·회의록 상태)는 컴포넌트를 나눈다(DESIGN.md 공통 구조와 상태).
8. 공통 컴포넌트를 추가·변경·삭제하는 PR은 이 문서도 함께 고친다.

## 2. 분류별 컴포넌트

DESIGN.md의 5개 분류(Minty/Assets·Components·Patterns·Domain·Layout)를 따른다. 폴더는 컴포넌트마다 하나이고 import 경로는 `@/shared/components/<이름>`이다. 예: `import Button from '@/shared/components/Button'`.

"상태" 칸은 Figma 변형 중 이 컴포넌트가 보여 주는 것이다. 굵은 글씨 prop이 고르는 상태 말고 Hover·Focus·Pressed는 CSS가 처리한다.

### Assets

| 컴포넌트 | 쓰는 상황 | 주요 props | 상태 | 모양 |
| --- | --- | --- | --- | --- |
| `Icon` | 일반 아이콘 하나(Material Symbols) | `name`, `size` 12·16·20·24·48, `filled` | — | Typography 아이콘 |
| `Logo` | 사이드바·로그인·가입·송출 멈춘 화상회의 | `size` md·sm(28), `tone` onDark·onLight, `withName` | — | `logo` |

- 로고·카메라·지도 핀·도메인 아이콘은 SVG 자산을 쓴다. `Logo`의 어두운 바탕(onDark)은 `src/shared/assets/logo/`의 심볼·이름 SVG를 쓰고, 흰 바탕(onLight)은 자산이 없어 같은 크기의 자리 표시(글자 M)다. 지도 핀은 `src/shared/assets/map-marker.svg`(기본)와 `map-marker-selected.svg`(선택)의 Figma 원본을 쓴다. 카메라·도메인 아이콘은 아직 파일이 없다. 일반 아이콘은 이미지로 내보내지 않고 `Icon`을 쓴다.
- 외부 회의 지도는 `MapMarker variant="cafe"`를 쓴다. `map-marker-cafe.svg`는 사용자 요청에 따라 Figma 「외부 회의」의 지도 이미지에 포함된 빨간 커피잔 핀을 재현했다. 크기는 56×68이며, 네이버 지도 기준점은 핀 끝인 (28, 65)다. 빨간색은 원본 이미지에서 확인한 `#F56652`다.

### Components

| 컴포넌트 | 쓰는 상황 | 주요 props | 상태 | 모양 |
| --- | --- | --- | --- | --- |
| `Button` | 저장·배포·취소·입장 등 글자 버튼, 헤더 「새 회의 예약」, 표 안 버튼 | **`variant`** primary·secondary·danger·live·dangerOutline·ghost, **`size`** sm(32)·md(40)·lg(48), `icon`, `trailingIcon`, `fullWidth`, **`disabled`**, `staticPreview`(누를 수 없는 정적 미리보기, 버튼 대신 글자로 표시) | Hover(채움은 밑줄, 나머지는 회색 면), Focus, Pressed, Disabled | `button-action`, `button-new-meeting`, `button-title-row`, `button-table` |
| `IconButton` | 아이콘만 있는 버튼(뒤로, 닫기, 메뉴) | `icon`, `label`(필수), **`size`** lg(48)·md(40), `iconSize`, **`variant`** ghost·muted·outline·filled·primary·rail, **`disabled`**, `staticPreview`(누를 수 없는 정적 미리보기) | Hover, Focus | `icon-button` |
| `EnterRoomButton` | 헤더 「회의실 입장」 | **`active`**(진행 중 회의 있음), `showIcon`(모바일은 false), `dashboard`(홈 대시보드: 아이콘 상자 없음), `staticPreview`(누를 수 없는 정적 미리보기) | 활성·비활성, Hover, Focus | `button-enter-room` |
| `NotificationButton` | 헤더 알림 종 | `count`(0이면 숫자 없음), `expanded`, `onClick`, `icon`, `filled`, `dashboard`(홈 대시보드 표시) | 알림 없음·있음 | `button-notification` |
| `SocialButton` | GitHub·카카오 로그인 | **`provider`** github·kakao, `logo`(브랜드 자산) | Hover, Focus | `button-social` |
| `TextField` | 한 줄 입력 | `label`, `required`, `hint`, `error`, **`disabled`**, `readOnly`, `maxLength`(글자 수 카운터) + `<input>` props | 기본·포커스·입력됨·오류·비활성·읽기 전용 | `text-field` |
| `Textarea` | 여러 줄 입력 | **`size`** sm(72)·md(112), `label`, `hint`, `error`, `maxLength`(글자 수 카운터, 한도에 닿으면 빨간색) + `<textarea>` props | Placeholder·Filled | `textarea` |
| `Select` | 시작·종료 시간 등 값 고르기 | `label`, `icon`(기능 아이콘 20), `options` [{value, label, disabled}](disabled 항목은 고를 수 없음), `value`, `onChange` | Placeholder(`value`가 `''`이면 Text/Tertiary, 안내 문구는 `options` 맨 앞 `{ value: '', label }`), Focus, Disabled | `select` |
| `SearchField` | 모든 검색칸(목록·장소·참여자·소속) | **`size`** md(40, 목록)·lg(48, 장소·참여자·소속), `onSearch`(돋보기·Enter), `onClear`(넘기면 글자가 있을 때 지우기 버튼), `showLabel`, `required`, `error`, `staticPreview`(입력 없이 표시), `showClear`(정적 미리보기 지우기 아이콘) | 기본·포커스·입력됨·오류 | `search`, `search-combobox` |
| `Toggle` | 켜기·끄기(사진 표시) | `checked`, `onChange(다음 값)`, `label` | 켜짐·꺼짐 | `toggle-photo` |
| `ViewToggle` | 보기 전환 탭 | `options` [{value, label, icon}], `value`, `onChange` | Default·Selected | `toggle-view` |
| `Checkbox` | 필터 체크 | `checked`, `onChange`, `label`, **`disabled`** | 선택 안 됨·선택, Hover, Focus | `checkbox-filter` |
| `FilterChip` | 목록 필터 칩 | **`selected`**, `onClick`, **`variant`** chip(알약형)·tab(홈 대시보드 필터 탭, 40px·모서리 MD), `staticPreview`(누를 수 없는 표시) | 선택·선택 안 됨, Hover, Focus | `chip-filter` |
| `TableFilterButton` | 표 머리글 필터 | **`open`**, `label` | 기본·마우스 올림·열림 | `button-table-filter` |
| `Pagination` | 번호 페이지 | `page`, `totalPages`, `onChange` | 현재 페이지, Hover, Focus | `pagination` |
| `MeetingStatusBadge` | 회의 상태(예정됨·진행 중·녹음 중·종료됨) | **`status`** scheduled·live·recording·ended(회색, 홈 대시보드에서 회의록 상태가 없는 종료 카드), `size` auto·table(100), `appearance` default·home(홈 대시보드 카드 속: 예정됨 딥 민트 채움, 녹음 중 '진행 중 · 녹음 중') | — | `badge-meeting-status` |
| `AiSummaryStatusBadge` | AI 요약 상태(대기·요약 중·완료·실패) | **`status`** waiting·summarizing·done·failed, `size` auto·table | — | `badge-minutes-status` |
| `MinutesStatusBadge` | 회의록 상태(AI 초안·수정됨·배포됨) | **`status`** draft·edited·published, `appearance` outline(카드 속)·subtle(제목 옆 배포됨), `showPdf`(배포됨을 '배포됨 · PDF'로, 기본 false) | — | `badge-minutes-status` |
| `RoleBadge` | 내 역할 | **`role`** host(주최자)·attendee(참여자) | — | `badge-role` |
| `CountBadge` | 숫자 | `count`, `max`, **`tone`** alert(빨강)·neutral(회색), `size` md·header(20) | — | `badge-count` |
| `Avatar` | 이름 원·사진 | `name`, `src`, **`size`** 24·32·36, `tone` default·rail | — | 반복 패턴 Avatar |

- 뒤로가기·모달 닫기는 `<IconButton size="md" iconSize={24} />`(클릭 영역 40, 아이콘 24)다. 모달 닫기는 `variant="muted"`.
- 버튼 안 아이콘 크기는 `Button`이 크기에 맞춰 고른다(SM·MD 16, LG 20).
- DESIGN.md "아직 컴포넌트가 아닌 요소" 중 `Avatar`와 회의 초대용 `Toast`를 공통으로 만들었다. 날짜 입력(Date Input)은 기능 폴더에서 다룬다.

### Patterns

| 컴포넌트 | 쓰는 상황 | 주요 props | 상태 | 모양 |
| --- | --- | --- | --- | --- |
| `Card` | 흰 상자 | `padding` md(24)·sm(16), `interactive`(Hover 그림자), `strongBorder`(홈 대시보드 진행 중 카드용 진한 테두리), `noShadow`(그림자 없음, 홈 대시보드 #50 전용), `as` | — | `card` |
| `Modal` | 폼·수정 모달 | `open`, `onClose`, `title`, **`size`** form(576)·edit(1040), `footer`, `fullScreenOnMobile` | — | `modal 공통`, `modal-form`, `modal-edit` |
| `ConfirmDialog` | 되돌릴 수 없는 동작 확인 | `open`, `onClose`, `onConfirm`, `title`, `description`, **`tone`** danger·primary, `confirmLabel`, `children`(정보 상자, 있으면 640·없으면 440), `variant` default·meeting(취소 모달 Figma 여백·글자), `busy`(버튼 비활성·닫기 차단) | 기본·처리 중 | `modal-confirm`, `dialog-confirm` |
| `Dropdown` | 검색 결과 목록 | **`type`** participant·affiliation·place, `caption`, `items`, `selectedIds`, `onSelect`, `context` page(288)·modal(224), `note` | 항목 Hover, Focus | `dropdown-search`, `dropdown-affiliation-search`, `dropdown-place-search` |
| `NotificationDropdown` | 헤더 알림 목록 | `title`, `items` [{id, title, meta, unread, group}](최신순, `group`이 바뀌는 곳에 날짜 소제목), `unreadCount`(제목 옆 빨간 숫자), `collapsedCount`(접힌 상태 개수, 기본 3. 넘으면 「모든 알림 보기」·「접기」), `onItemClick`, `emptyTitle`, `emptyDescription` | 읽음·읽지 않음, 접힘·펼침, 빈 상태 | `dropdown-notification` |
| `EmptyState` | 빈 화면 | `title`, `description`, `action`(버튼 노드) | Desktop·Mobile(CSS) | Patterns 빈 화면 |
| `Toast` | 회의 초대 안내 | `title`, `description`, `onClose`, `closeLabel`(기본 「알림 닫기」). API·큐·표시 위치는 기능 쪽에서 처리 | 흰색 초대 안내 | `toast-invitation` |
| `ChatMessage` | 화상회의 채팅 메시지 한 개 | `name`, `time`, `dateTime`, `children`(본문) | — | `chat-panel`의 Chat Message |

- `NotificationDropdown`의 한 줄은 같은 폴더의 `NotificationItem`이다(`import { NotificationItem } from '@/shared/components/NotificationDropdown'`).
- `NotificationDropdown`의 선택적 `feedback`에는 제목과 목록 사이에 표시할 기능 쪽 안내를 넘긴다. #9의 재조회 실패 문구·재시도 버튼이 사용하며, 토스트나 공통 오류 알림을 새로 만드는 기능은 아니다.
- 드롭다운을 입력칸 아래(참여자 8px, 소속 4px)·알림 버튼 아래에 두는 위치와 열고 닫기는 쓰는 쪽이 한다.

### Domain

| 컴포넌트 | 쓰는 상황 | 주요 props | 상태 | 모양 |
| --- | --- | --- | --- | --- |
| `MeetingRow`, `MeetingRowHeader` | 회의 목록 표의 행과 머리 행. 회의명 열이 남는 폭을 맡고(최소 160px), 긴 회의명·장소·일시는 한 줄 말줄임표(글자면 `title`로 전체) | `title`, `onTitleClick`, `role`(host·attendee, 없으면 역할 칸에 「—」), `location`, `datetime`, `status`(배지 노드), `action`(버튼 노드) / `filters`(열 이름을 눌러도 그 버튼이 눌림), `sorts`(열별 aria-sort) | Hover, Focus | `table-meeting-list` |
| `ToolbarButton` | 화상회의 주최자 툴바 | `icon`, **`state`** on·off·recording | 켜짐·꺼짐·녹음(Hover·Pressed 없음) | `toolbar-button` |
| `AttendeeChip` | 참여자 칩 | `name`, `isHost`, `onRemove` | — | `chip-attendee` |
| `EventSwatch` | 일정 색 고르기 | **`color`** gray·mint·sky·purple·pink·amber, **`selected`**, `label`, `onClick` | 기본·선택, Hover, Focus | `swatch-event` |
| `CalendarDay` | 캘린더 날짜 한 칸 | **`variant`** mini·month·monthCompact, `day`, **`today`**, **`sunday`**, **`outside`**, **`disabled`**, `label`, `onClick`, `children`(일정), `dashboard`(홈 대시보드 미니 달력: 56px 칸·34px 오늘 원·6px 일정 점 자리), `eventDot`(일정 점 채우기) | Default·Hover·Focus·Disabled·Sunday·Outside Month | `calendar` |
| `CalendarEvent` | 캘린더 칸 안의 일정 | **`variant`** month·compact, **`status`** scheduled·live·ended, `color`, `title`, `time`, `onClick` | 예정·진행·종료 | `calendar`, `event-dot` |
| `MapMarker` | 지도 핀 | **`selected`**, `variant` place·cafe(외부 회의 화면의 빨간 커피잔), `label` | 기본·선택 | `map-marker` |
| `MapZoom` | 지도 확대·축소 | `onZoomIn`, `onZoomOut` | Hover, Focus | `map-zoom` |

- 캘린더의 8px 색 점은 `CalendarEvent` 폴더의 `EventDot`이다(`import { EventDot } from '@/shared/components/CalendarEvent'`).
- 달력 계산, 일정 조회, 지도 SDK 연결과 정보창, 선택한 장소 카드는 기능 폴더가 맡는다(5절).

### Layout

| 컴포넌트 | 쓰는 상황 | 주요 props | 상태 | 모양 |
| --- | --- | --- | --- | --- |
| `Header` | 위쪽 헤더 | `hasLiveMeeting`, `onEnterRoom`, `onNewMeeting`, `notificationCount`, `notificationOpen`, `onNotificationClick`, `notificationPanel`, `sidebarCollapsed`, `onMenuClick`, `compact`(모바일 56), `dashboard`(홈 대시보드: 입장·새 회의 사이 구분선, 버튼 간격 20, 알림 종 notifications_active) | 회의 있음·없음 × 알림 있음·없음 | `header` |
| `Sidebar`, `SidebarItem` | 왼쪽 메뉴 | `items` [{key, label, icon, children}], `activeKey`, `onNavigate`, `user`, `showPhoto`, `onProfileClick`, `onToggle`, `dashboard`(홈 대시보드: 브랜드 아래 구분선·간격 8·하위 메뉴 들여쓰기 32·프로필 여백 8·상위 메뉴 선택 배경 없음) / `label`, `icon`, `active`, `sub`, `dashboard`(하위 메뉴 들여쓰기) | 기본·선택·Hover·Focus, 프로필=이름·사진 | `sidebar` |
| `PageHeader` | 화면 제목 줄 | `title`, `description`, `onBack`, `badges`, `meta`, `actions`, `compact`, `width` md·lg·xl(1024·1216·1392), `inline`(홈 대시보드용: 흰 바·아래 선·최대 너비·안쪽 여백 없음, 설명 글자 Text/Primary) | Desktop·Compact | `title-row` |
| `Footer` | 아래쪽 푸터 | `links` [{label, href}], `copyright` | — | `footer` |

- 레이아웃(`src/app/layouts/WorkspaceLayout`)이 `Sidebar`·`Header`·`Footer`를 조합하고, 회의·알림 데이터를 받아 props로 넘긴다. 지금 WorkspaceLayout(#29)은 이 컴포넌트를 쓰지 않는다. 차이는 [`docs/design-review-components-2026-12-14.md`](../../../docs/design-review-components-2026-12-14.md) 4절에 있다.

## 3. 토큰 쓰는 법

토큰 CSS 변수는 `src/styles/tokens.css`에 있다. `src/main.jsx`가 한 번 불러오므로 컴포넌트에서 다시 import하지 않는다. 값을 바꿀 때는 `design/minty.tokens.json`을 먼저 고친 뒤 이 파일을 맞춘다. 공통 컴포넌트 작업에서는 `design/`과 tokens.css를 고치지 않는다.

| 종류 | CSS 변수 | 쓰는 예 |
| --- | --- | --- |
| 색 | `--<토큰>` (`text-*`, `bg-*`, `border-*`, `active-*`, `rail-*`, `status-*`, `key-*`, `neutral-*`, `event-*`, `white-alpha-*`, `brand-*`) | `color: var(--text-primary)` |
| 글자 | `--font-typography-<역할>` | `font: var(--font-typography-body-m-regular)` |
| 아이콘 글자 | `--font-icon-<크기>` (12·16·20·24·48) | `Icon` 컴포넌트가 쓴다 |
| 간격 | `--space-<숫자>` (2·4·6·8·12·16·20·24·32·40·56) | `gap: var(--space-12)` |
| 컨트롤 크기 | `--control-height-*`, `--control-padding-x-*`, `--control-gap-*` (sm·md·lg) | `height: var(--control-height-lg)` |
| 모서리 | `--radius-sm·md·lg·xl·full` (4·8·12·16·Full) | `border-radius: var(--radius-md)` |
| 그림자 | `--elevation-<토큰>` | `box-shadow: var(--elevation-focus-ring)` |

- **이전 이름(삭제 예정) 별칭을 쓰지 않는다.** tokens.css 아래쪽 묶음(`--font-body-m-14-regular`, `--font-title-*`, `--font-small-*`, `--font-caption-13-regular`, `--font-icon-18`, `--space-10`, `--space-14` 등)은 이전 코드가 깨지지 않게 잠시 둔 이름이다.
- 문서 전용 글자(`--font-docs-*`)는 제품 화면에 쓰지 않는다.
- 색은 의미 토큰(`text-*`, `bg-*`, `border-*`, `active-*`, `rail-*`, `status-*`)을 먼저 쓰고, 키 색(`key-*`)과 회색 단계(`neutral-*`)는 맞는 의미 토큰이 없을 때만 쓴다. hex를 직접 쓰지 않는다.
- Figma 코드의 `var(--radius-8, 8px)`, `var(--spacing-8)` 같은 이름은 그대로 쓰지 않는다. `var(--radius-md)`, `var(--space-8)`로 바꾼다.
- 토큰으로 쓰지 않는 값: 테두리 두께(1px, 2px), DESIGN.md Components에 적힌 고유 크기(헤더 64px, 사이드바 240px, 표 열 너비, 배지 너비 100px 등), DESIGN.md가 예외로 적은 값(토글 손잡이 22px, 로고 타일 모서리).
- 디자인에 토큰에 없는 값이 있으면 가까운 토큰으로 바꾸거나 `design/`에 토큰을 추가하지 않는다. 6절 주석을 달고 사용자에게 알린다.

## 4. 만드는 순서

다른 컴포넌트가 가져다 쓰는 것부터 만든다.

| 단계 | 컴포넌트 | 먼저 있어야 하는 것 |
| --- | --- | --- |
| 1 | `Icon`, `Logo`, `Avatar`, `Card`, 배지 4종, `TextField`, `Textarea`, `Checkbox`, `Toggle`, `FilterChip`, `EmptyState`, `ChatMessage` | 토큰 CSS(#27·#33) |
| 2 | `Button`, `IconButton`, `CountBadge`, `Select`, `SearchField`, `Pagination`, `TableFilterButton`, `ToolbarButton`, `SocialButton`, `ViewToggle`, `EventSwatch`, `CalendarEvent`, `MapMarker`, `MapZoom` | `Icon` |
| 3 | `EnterRoomButton`, `NotificationButton`, `AttendeeChip`, `Dropdown`, `MeetingRow`, `CalendarDay`, `PageHeader`, `Modal` | 1·2단계 |
| 4 | `ConfirmDialog`, `NotificationDropdown`, `Sidebar`, `Header`, `Footer` | 3단계 |

## 5. 기능 전용 컴포넌트 (공통이 아닌 것)

한 기능에서만 쓰는 컴포넌트는 그 기능 폴더에 둔다. 다른 기능에서도 필요해지면 별도 이슈로 이 폴더에 옮기고 2절에 올린다.

| 컴포넌트 | 둘 곳 | 기능 | 모양 |
| --- | --- | --- | --- |
| 로그인 카드 | `src/features/auth/` | F-001-003 로그인 | `login-card` |
| 회의 목록 표 틀·카드 배치(900px 미만) | `src/features/meeting/` | F-003-001 | `table-meeting-list` (행은 공통 `MeetingRow`) |
| 홈 회의 카드·회의록 카드 | `src/features/meeting/` | F-001-004 홈 | `card-home` |
| 화상회의 화면, 채팅 패널 | `src/features/meeting/` | F-003-003·004 | `video-room`, `chat-panel` (툴바 버튼·메시지는 공통) |
| 캘린더 틀·범례 | `src/features/schedule/` | F-002-002 | `calendar` (날짜 칸·일정은 공통) |
| 지도 화면(SDK, 정보창), 선택한 장소 카드 | `src/features/schedule/` | F-002-001 | `card-selected-place` (핀·확대는 공통) |
| 날짜 입력 | `src/features/schedule/` | F-002-001 | 아직 일반 프레임 |
| 회의 정보 줄·정보 카드 | 쓰는 기능 폴더 | F-002·F-004 | 정보 목록 (아직 컴포넌트가 아닌 요소) |
| 회의록 카드·편집·의견·히스토리·상태 화면 | `src/features/minutes/` | F-004 | `minutes-*`, `panel-*`, `selection-toolbar` |

## 6. 토큰 밖 값 · 확인 필요

공통 컴포넌트를 만들다 DESIGN.md만으로 값을 정할 수 없으면 그 줄에 주석을 단다. 추측한 값이 정답처럼 섞이지 않게 하려는 것이다.

| 주석 | 뜻 | 예 |
| --- | --- | --- |
| `토큰 밖 값, 6절 결정 대기` | DESIGN.md에 값은 있지만 토큰이 없다. 그 값을 그대로 썼다 | `/* 흰색 8%(DESIGN.md White Alpha 8% hover) · 토큰 밖 값, 6절 결정 대기 */` |
| `확인 필요` | DESIGN.md에 값이 없어 고른 값이다 | `/* 칸 사이 간격은 DESIGN.md에 없다 · 확인 필요 */` |

목록은 아래 명령으로 뽑는다. 항목별 정리와 이전 시험과의 대조는 [`docs/design-review-components-2026-12-14.md`](../../../docs/design-review-components-2026-12-14.md)에 있다.

```powershell
git grep -n "토큰 밖 값" -- src/shared/components
git grep -n "확인 필요" -- src/shared/components
```

### 토큰 밖 값 (결정 대기)

| 값 | 쓰는 곳 | 정할 것 |
| --- | --- | --- |
| 흰색 8% | `IconButton` rail Hover, `SidebarItem`·`Sidebar` 프로필 Hover | 토큰을 추가할지 |
| 흰색 22% | `EnterRoomButton` 활성 아이콘 상자 | 토큰을 추가할지 |
| 밑줄 간격 3px | `MeetingRow` 회의명 링크 | 간격 단위 밖 값으로 그대로 둘지 |

### 팀이 정할 것

| 항목 | 고민할 점 |
| --- | --- |
| 그림 자산 | 흰 바탕용 로고·카메라·도메인 아이콘 SVG를 받아 `src/shared/assets/`에 둔다. 지금은 자리 표시다(어두운 바탕 로고·지도 핀은 적용됨) |
| 히스토리 버튼 Selected | `Button`에 선택 상태를 둘지, 모양을 정한다 |
| 회의실 선택 목록 | 예약 가능(민트)·사용 중(회색) 글자를 보이려면 기본 `<select>` 대신 직접 만든 목록이 필요하다 |
| 회색 규칙 | DESIGN.md에 "회색"만 적힌 곳(토글 꺼짐, 요약 대기, 회색 숫자 배지 등)을 어떤 토큰으로 쓸지 한 규칙으로 정한다 |
| 여백 규칙 | 목록 항목·머리 줄·칸 사이 여백이 빈 곳을 컨트롤 크기 단계(SM·MD·LG)로 맞출지 정한다 |
