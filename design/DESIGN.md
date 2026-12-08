---
version: alpha
name: Minty
description: "Minty 회의·AI 회의록 웹의 디자인 토큰 (design/minty.tokens.json에서 변환, light 값)"
colors:
  primary: "#368277"
  text-primary: "#1D1C1D"
  text-secondary: "#616061"
  text-tertiary: "#868686"
  text-disabled: "#B5B5B5"
  text-on-primary: "#FFFFFF"
  text-on-brand: "#FFFFFF"
  bg-surface: "#FFFFFF"
  bg-subtle: "#F1F1F1"
  border-default: "#DDDDDD"
  border-strong: "#868686"
  active-default: "#368277"
  active-selected-bg: "#EBEBEB"
  rail-bg: "#1F4A44"
  rail-icon: "#FFFFFF"
  rail-active-bg: "#2F5F58"
  status-live: "#C2410C"
  status-unread-badge: "#DC2626"
  neutral-0: "#FFFFFF"
  neutral-50: "#F8F8F8"
  neutral-100: "#F1F1F1"
  neutral-200: "#EBEBEB"
  neutral-300: "#DDDDDD"
  neutral-500: "#868686"
  neutral-700: "#616061"
  neutral-900: "#1D1C1D"
  key-mint: "#368277"
  key-deep-mint: "#1F4A44"
  key-orange: "#C2410C"
  key-red: "#DC2626"
  key-blue: "#2563EB"
  event-gray: "#6B7280"
  event-mint: "#368277"
  event-sky: "#0369A1"
  event-purple: "#7C3AED"
  event-pink: "#DB2777"
  event-amber: "#CA8A04"
  github: "#24292F"
  kakao: "#FEE500"
  on-kakao: "#191919"
typography:
  display-56-bold:
    fontFamily: "Noto Sans KR"
    fontSize: 56px
    fontWeight: 700
    lineHeight: 72px
    letterSpacing: 0px
  headline-28-bold:
    fontFamily: "Noto Sans KR"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: 0px
  heading-24-bold:
    fontFamily: "Noto Sans KR"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0px
  title-l-22-semibold:
    fontFamily: "Noto Sans KR"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: 0px
  lead-20-regular:
    fontFamily: "Noto Sans KR"
    fontSize: 20px
    fontWeight: 400
    lineHeight: 30px
    letterSpacing: 0px
  title-m-18-bold:
    fontFamily: "Noto Sans KR"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: 0px
  title-m-18-medium:
    fontFamily: "Noto Sans KR"
    fontSize: 18px
    fontWeight: 500
    lineHeight: 26px
    letterSpacing: 0px
  title-m-18-regular:
    fontFamily: "Noto Sans KR"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  title-s-16-bold:
    fontFamily: "Noto Sans KR"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  title-s-16-semibold:
    fontFamily: "Noto Sans KR"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  title-s-16-medium:
    fontFamily: "Noto Sans KR"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  body-l-15-bold:
    fontFamily: "Noto Sans KR"
    fontSize: 15px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  body-l-15-medium:
    fontFamily: "Noto Sans KR"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  body-l-15-regular:
    fontFamily: "Noto Sans KR"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  label-14-medium:
    fontFamily: "Noto Sans KR"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  body-m-14-bold:
    fontFamily: "Noto Sans KR"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0px
  body-m-14-regular:
    fontFamily: "Noto Sans KR"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  caption-13-medium:
    fontFamily: "Noto Sans KR"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  caption-13-regular:
    fontFamily: "Noto Sans KR"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  small-12-medium:
    fontFamily: "Noto Sans KR"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
  small-12-regular:
    fontFamily: "Noto Sans KR"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
rounded:
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
spacing:
  space-4: 4px
  space-6: 6px
  space-8: 8px
  space-10: 10px
  space-12: 12px
  space-14: 14px
  space-16: 16px
  space-20: 20px
  space-24: 24px
  space-32: 32px
  space-40: 40px
---

# Minty — DESIGN.md

## Overview

Minty는 팀 회의를 예약하고, 회의를 녹음해 AI 회의록을 만드는 웹 서비스다. 이 문서의 토큰은 `design/minty.tokens.json`에서 옮겼다. 그 값은 팀 Figma 파일의 '민-트-최종본' 페이지에서 Figma MCP의 읽기 도구로 읽었다(2026-12-09).

- 색 37개와 글꼴 스타일 21개는 Figma 변수와 글꼴 스타일이다. 화면 프레임 26개, 공통 컴포넌트 영역, 컬러 사용 규칙 프레임에서 쓰인 변수를 모두 모았다.
- 색의 뜻과 쓰는 곳은 Figma의 '컬러 사용 규칙 (2026-12-09 확정)' 프레임을 따른다. 원칙은 "색 하나에 뜻 하나. 같은 색을 다른 뜻으로 쓰지 않는다. 새 색은 먼저 제안 후 추가"다.
- 모서리·간격·그림자는 Figma 변수가 아니다. 화면 코드에서 쓰인 값을 세어 토큰으로 정했다. 세는 방법은 토큰 파일의 `$meta.sources.observed`에 적었다.
- 흰 면(`bg-surface`)과 회색 테두리(`border-default`) 위에 딥 민트 사이드바(`rail-bg`)와 민트 주요 버튼(`active-default`)을 쓴다. 진행 중은 주황, 주의는 레드, AI는 블루다.
- 글꼴은 Noto Sans KR 하나이고, 아이콘은 Material Symbols Rounded 글꼴이다.
- 화면은 1920×1080 데스크톱으로 설계했다.
- 팀이 Figma를 계속 고치고 있다. 이 문서는 2026-12-09 저녁의 상태를 읽었다. 그때 회의록 상세 화면 4개가 지워져 있어서, 회의록 관련 내용은 회의록 상태 배지와 알림뿐이다. 회의록 상세 화면이 다시 생기면 다시 읽어야 한다.
- Figma 안에서 서로 다르게 적힌 곳은 각 절의 "Figma 안에서 어긋난 곳"에 적었다. 이 문서는 컬러 사용 규칙과 컴포넌트의 실제 값을 기준으로 한다.

## Colors

토큰 이름은 `minty.tokens.json`의 이름을 그대로 쓴다. Figma 이름의 `/`와 공백을 `-`로 바꾸고 소문자로 썼다(`Key/Deep Mint` → `key-deep-mint`). YAML에는 **light 값만** 넣었다. **다크 테마는 코드에서 처리한다.**

의미 토큰(글자, 면, 테두리, 사이드바, 상태)을 먼저 쓰고, 키 색과 회색 단계는 의미 토큰에 없는 곳에만 쓴다. 쓰임 끝의 숫자는 화면 프레임 26개 중 그 변수를 쓴 화면 수다.

### 주요 실행과 키 색

키 색 다섯 개의 뜻은 컬러 사용 규칙의 "1. 색의 뜻" 표를 옮겼다. `primary`는 design.md 형식이 요구하는 이름이라 `active-default`와 같은 값으로 둔 별칭이다.

- **primary** (`#368277`, `active-default`의 별칭): design.md 형식이 요구하는 대표 색 이름. Figma에는 없고 active-default(주요 실행, 민트)와 같은 값이다
- **active-default** (`#368277`, Figma `Active/Default`): 주요 버튼 바탕(새 회의 예약, Action Primary의 회의 예약하기·수정 완료)과 필수 입력 표시(*). Figma 화면 26개 중 21개에서 사용
- **key-mint** (`#368277`, Figma `Key/Mint`): 주요 실행. 새 회의 예약, 프로필 저장, 모달 「예」 등 화면당 주요 버튼 1개. 상태 배지·알림에는 쓰지 않는다. Figma 화면 26개 중 6개에서 사용
- **key-deep-mint** (`#1F4A44`, Figma `Key/Deep Mint`): 브랜드·위치. 사이드바, 아바타, 오늘 날짜 원, 선택 카드 테두리, 입력란 포커스 테두리, 선택된 탭, 회의 '예정됨'·회의록 '배포됨' 배지. 버튼·상태에는 쓰지 않는다. Figma 화면 26개 중 26개에서 사용
- **key-orange** (`#C2410C`, Figma `Key/Orange`): 지금 진행 중. 헤더 회의실 입장(회의 있을 때), 진행 중·녹음 중 배지, 회의 시작 알림. 항상 채움(주황 바탕 + 흰 글자)으로만 쓰고 작은 점·숫자에는 쓰지 않는다. Figma 화면 26개 중 6개에서 사용
- **key-red** (`#DC2626`, Figma `Key/Red`): 주의(위험·오류·읽지 않음). 회의 취소·삭제, 입력 오류 테두리·문구, 알림 숫자 배지·읽지 않음 점, 캘린더 일요일. Figma 화면 26개 중 15개에서 사용
- **key-blue** (`#2563EB`, Figma `Key/Blue`): AI 전용. 회의록 'AI 초안' 상태 배지(회의 목록), AI 요약 완료 배지, AI 회의록 알림 아이콘. 링크·일반 정보·진행 중에는 쓰지 않는다. Figma 화면 26개 중 1개에서 사용

### 상태

주황과 레드는 비슷한 계열이라 모양으로도 나눈다. 주황은 항상 채움(버튼·배지)으로만, 작은 점·숫자는 레드만 쓴다.

- **status-live** (`#C2410C`, Figma `Status/Live`): 진행 중 표시 면. 회의가 있을 때 헤더 회의실 입장 버튼. Figma 화면 26개 중 10개에서 사용
- **status-unread-badge** (`#DC2626`, Figma `Status/Unread Badge`): 읽지 않은 알림 숫자 배지. Figma 화면 26개 중 8개에서 사용

### 글자

- **text-primary** (`#1D1C1D`, Figma `Text/Primary`): 기본 글자. 제목, 본문, 입력된 값. Figma 화면 26개 중 19개에서 사용
- **text-secondary** (`#616061`, Figma `Text/Secondary`): 2차 글자. 설명, 정보 라벨, 푸터 링크. Figma 화면 26개 중 26개에서 사용
- **text-tertiary** (`#868686`, Figma `Text/Tertiary`): 3차 글자. placeholder, 날짜·참석자 같은 보조 정보, 비활성 회의실 입장 글자, 푸터 저작권. Figma 화면 26개 중 26개에서 사용
- **text-disabled** (`#B5B5B5`, Figma `Text/Disabled`): 비활성 글자. 빈 회의 예약 폼과 알림을 모두 읽은 화면에서 쓴다. Figma 화면 26개 중 2개에서 사용
- **text-on-primary** (`#FFFFFF`, Figma `Text/On Primary`): 색 있는 면(민트·딥 민트·주황·레드) 위의 글자와 아이콘. Figma 화면 26개 중 21개에서 사용
- **text-on-brand** (`#FFFFFF`, Figma `text/on-brand`): Text/On Primary와 같은 흰색. 소문자 그룹 이름으로 따로 만들어진 변수. Figma 화면 26개 중 7개에서 사용

### 면과 테두리

- **bg-surface** (`#FFFFFF`, Figma `Bg/Surface`): 기본 면. 카드, 헤더, 푸터, 모달, 입력란 바탕. Figma 화면 26개 중 26개에서 사용. 같은 값의 소문자 변수 bg/surface도 화면 21개에서 쓰였다
- **bg-subtle** (`#F1F1F1`, Figma `Bg/Subtle`): 옅은 회색 면. 검색창, 보기 전환 토글, 비활성 회의실 입장 버튼, 모달 정보 상자. Figma 화면 26개 중 18개에서 사용
- **active-selected-bg** (`#EBEBEB`, Figma `Active/Selected Bg`): 선택·강조 면. 참석자 칩 바탕, 캘린더 이전·다음 버튼의 hover 면, 월간 캘린더 카드와 일정 칩 테두리. Figma 화면 26개 중 12개에서 사용
- **border-default** (`#DDDDDD`, Figma `Border/Default`): 기본 테두리 1px. 카드, 입력란, 보조 버튼, 구분선. Figma 화면 26개 중 26개에서 사용
- **border-strong** (`#868686`, Figma `Border/Strong`): 진한 테두리. 캘린더 요일 줄, 홈의 보기 전환 묶음. Figma 화면 26개 중 9개에서 사용

### 사이드바

- **rail-bg** (`#1F4A44`, Figma `Rail/Bg`): 사이드바 바탕. Figma 화면 26개 중 20개에서 사용
- **rail-icon** (`#FFFFFF`, Figma `Rail/Icon`): 사이드바 글자와 아이콘. Figma 화면 26개 중 20개에서 사용
- **rail-active-bg** (`#2F5F58`, Figma `Rail/Active Bg`): 사이드바에서 선택된 메뉴, 아바타, 프로필 영역의 면. Figma 화면 26개 중 20개에서 사용

### 회색 단계

회색은 Neutral 단계 9개다(600·800은 없다). 의미 토큰 대부분이 이 값과 같다(토큰 파일의 `sameValueAs`).

- **neutral-0** (`#FFFFFF`, Figma `Neutral/0`): 흰색. 카드·입력란 바탕, 색 있는 면 위의 흰 글자. Figma 화면 26개 중 26개에서 사용
- **neutral-50** (`#F8F8F8`, Figma `Neutral/50`): 화면 바탕. 로그인·프로필 입력 화면은 이 변수를 쓰고, 다른 화면은 같은 값 #F8F8F8을 변수 없이 적었다. Figma 화면 26개 중 4개에서 사용
- **neutral-100** (`#F1F1F1`, Figma `Neutral/100`): 옅은 회색 면. 회원 정보의 읽기 전용 입력란 바탕, 소속 검색 버튼, 알림 아이콘 면, 지도 자리. Figma 화면 26개 중 10개에서 사용
- **neutral-200** (`#EBEBEB`, Figma `Neutral/200`): Active/Selected Bg와 같은 값. 로그인 카드 테두리. Figma 화면 26개 중 5개에서 사용
- **neutral-300** (`#DDDDDD`, Figma `Neutral/300`): Border/Default와 같은 값. 회원 정보·프로필 입력 화면의 카드·입력란·보조 버튼 테두리. Figma 화면 26개 중 7개에서 사용
- **neutral-500** (`#868686`, Figma `Neutral/500`): Text/Tertiary·Border/Strong과 같은 값. 프로필 입력의 placeholder. Figma 화면 26개 중 3개에서 사용
- **neutral-700** (`#616061`, Figma `Neutral/700`): Text/Secondary와 같은 값. 평소 알림 종 아이콘, 회원 정보·프로필 입력 화면의 보조 글자. Figma 화면 26개 중 18개에서 사용
- **neutral-900** (`#1D1C1D`, Figma `Neutral/900`): Text/Primary와 같은 값. 회의록 '수정됨' 배지의 테두리·글자, 로그인·회원 정보·프로필 입력 화면의 제목·글자. Figma 화면 26개 중 15개에서 사용

### 일정 색

회의를 예약할 때 고르는 색이다. 캘린더 칩 앞 8px 점에만 쓴다. 기본값은 Gray이고, 회의 수정에서 바꾼다.

- **event-gray** (`#6B7280`, Figma `Event/Gray`): 일정 색(기본값). 캘린더 칩 앞 8px 점. Figma 화면 26개 중 17개에서 사용
- **event-mint** (`#368277`, Figma `Event/Mint`): 일정 색. 캘린더 칩 앞 8px 점. Figma 화면 26개 중 11개에서 사용
- **event-sky** (`#0369A1`, Figma `Event/Sky`): 일정 색. 캘린더 칩 앞 8px 점. AI 블루와 겹치던 Blue를 12/09에 Sky로 바꿨다. Figma 화면 26개 중 4개에서 사용
- **event-purple** (`#7C3AED`, Figma `Event/Purple`): 일정 색. 캘린더 칩 앞 8px 점. Figma 화면 26개 중 4개에서 사용
- **event-pink** (`#DB2777`, Figma `Event/Pink`): 일정 색. 캘린더 칩 앞 8px 점. Figma 화면 26개 중 4개에서 사용
- **event-amber** (`#CA8A04`, Figma `Event/Amber`): 일정 색. 캘린더 칩 앞 8px 점. Figma 화면 26개 중 4개에서 사용

### 외부 서비스 색

소셜 로그인 버튼의 브랜드 색이다. Figma 변수가 아니라 로그인 카드에 직접 적혀 있다. 로그인 버튼 밖에서는 쓰지 않는다.

- **github** (`#24292F`): GitHub 로그인 버튼 바탕. 글자는 neutral-0. Figma 변수가 아니라 로그인 카드에 직접 적힌 외부 서비스 브랜드 색
- **kakao** (`#FEE500`): 카카오 로그인 버튼 바탕. Figma 변수가 아니라 로그인 카드에 직접 적힌 외부 서비스 브랜드 색
- **on-kakao** (`#191919`): 카카오 로그인 버튼 글자. Figma 변수가 아니라 로그인 카드에 직접 적힌 외부 서비스 브랜드 색

Figma 안에서 어긋난 곳:

- 공통 컴포넌트 보드의 Header·Button 카드 설명은 회의가 있을 때의 회의실 입장 버튼을 "빨강"으로 적었다. 컴포넌트와 컬러 사용 규칙은 주황(`status-live`)이다.
- Event Color 카드는 아직 Blue `#2563EB` 견본을 보여 준다. 변수와 컬러 사용 규칙은 12/09에 Sky `#0369A1`로 바꿨다.
- Minutes Status 카드 설명은 "수정됨(딥 민트), 배포됨·PDF(검정), 흰 글자"다. 배지 컴포넌트와 컬러 사용 규칙은 흰 바탕에 테두리·글자 색만 다르다(AI 초안 `key-blue`, 수정됨 `neutral-900`, 배포됨 `key-deep-mint`).
- 컬러 사용 규칙의 "1. 색의 뜻" 표는 딥 민트를 버튼·상태에 쓰지 않는다고 적었다. 그런데 같은 규칙의 상태 배지 줄은 회의 '예정됨'과 회의록 '배포됨'에 딥 민트를 쓴다.
- 컬러 사용 규칙의 알림 줄은 "종류는 앞 아이콘으로 구분 (AI만 블루, 나머지 회색)"이다. 그런데 알림 드롭다운의 아이콘 면은 회의 시작이 주황(`key-orange`), AI 회의록 배포가 딥 민트(`key-deep-mint`)다.
- 컬러 사용 규칙은 "파스텔 배경·hover 색 없음"이다. 그런데 옅은 민트 면 두 개가 변수 없이 쓰였다. `#E4F1ED`(회의 예약의 선택된 장소 옵션)와 `#E6F4EF`(회원 정보의 소속 배지)다.
- 프로필 입력 모달의 소속 검색은 팔레트에 없는 색을 쓴다. 포커스 테두리와 강조 글자가 초록 `#154D3D`, 목록 글자가 남색 회색 `#1E293B`다.
- 공통 컴포넌트 보드의 Sidebar 카드 설명은 "메뉴 선택은 회색 영역"이다. 화면의 선택된 메뉴는 `rail-active-bg` `#2F5F58`(딥 민트보다 밝은 초록)다.
- 소문자 변수 `bg/surface`, `text/on-brand`는 다른 변수와 이름 규칙이 다르다. `bg/surface`는 `Bg/Surface`와 CSS 이름이 같고 값도 같아 `bg-surface` 하나로 합쳤다.
- 변수에 연결되지 않고 화면에 직접 적힌 색이 있다. 화면 바탕 `#F8F8F8`, 헤더 아래 테두리 `#DDDDDD`, 일부 제목 글자 `#1D1C1D`, 사이드바 구분선·하위 메뉴의 흰색 투명도, 모달 덮개 `rgba(0,0,0,0.45)`다. 전체 목록은 토큰 파일의 `$meta.outsideTokens.rawColors`에 있다.

## Typography

글꼴은 모두 Noto Sans KR이고 자간은 0이다. 토큰 이름은 Figma 스타일 이름에서 `Minty/`를 빼고 만들었다(`Minty/Body M 14/Regular` → `body-m-14-regular`). 이름의 숫자는 글자 크기다.

| 토큰 | Figma 스타일 | fontSize | lineHeight | fontWeight | 언제 쓰는지 |
| --- | --- | --- | --- | --- | --- |
| `display-56-bold` | Minty/Display 56/Bold | 56px | 72px | 700 | 가장 큰 제목. 컬러 사용 규칙 프레임의 제목. 화면에서 쓰지 않음(문서용 프레임에만 있음) |
| `headline-28-bold` | Minty/Headline 28/Bold | 28px | 36px | 700 | 회원 정보의 페이지 제목(내 프로필 정보), 회의 상세 카드의 회의명. Figma 화면 26개 중 2개에서 사용 |
| `heading-24-bold` | Minty/Heading 24/Bold | 24px | 32px | 700 | 회의 상세 계열 화면(회의 상세, 회의 일정 수정, 회의 취소, 회의 예약 완료)의 제목. Figma 화면 26개 중 5개에서 사용 |
| `title-l-22-semibold` | Minty/Title L 22/SemiBold | 22px | 30px | 700 | 확인 모달 제목, 회원 정보 카드의 구역 제목(기본 정보, 소속 정보). Figma 화면 26개 중 6개에서 사용 |
| `lead-20-regular` | Minty/Lead 20/Regular | 20px | 30px | 400 | 제목 아래 설명 문단(리드). 화면에서 쓰지 않음(문서용 프레임에만 있음) |
| `title-m-18-bold` | Minty/Title M 18/Bold | 18px | 26px | 700 | 입력란 라벨(회의명, 일시, 회의 장소, 참석자 초대), 회원 정보 카드의 이름. Figma 화면 26개 중 12개에서 사용 |
| `title-m-18-medium` | Minty/Title M 18/Medium | 18px | 26px | 500 | 회원 정보의 읽기 전용 라벨(이름, 전화번호, 소속). Figma 화면 26개 중 2개에서 사용 |
| `title-m-18-regular` | Minty/Title M 18/Regular | 18px | 26px | 400 | 컬러 사용 규칙 표의 본문. 화면에서 쓰지 않음(문서용 프레임에만 있음) |
| `title-s-16-bold` | Minty/Title S 16/Bold | 16px | 24px | 700 | 로그인·프로필 입력 화면 위쪽 바의 Minty 글자, 컬러 사용 규칙 표의 머리 행. Figma 화면 26개 중 5개에서 사용 |
| `title-s-16-semibold` | Minty/Title S 16/SemiBold | 16px | 24px | 700 | Title S 16/Bold와 값이 같은 스타일. 화면에서 쓰지 않음(문서용 프레임에만 있음) |
| `title-s-16-medium` | Minty/Title S 16/Medium | 16px | 24px | 500 | 회의 상세의 정보 라벨과 값(일시, 장소, 주최자, 알림), 프로필 입력의 입력란 라벨. Figma 화면 26개 중 3개에서 사용 |
| `body-l-15-bold` | Minty/Body L 15/Bold | 15px | 24px | 700 | 회원 정보·프로필 입력 화면의 버튼 글자(로그아웃, 프로필 수정, 프로필 저장). Figma 화면 26개 중 5개에서 사용 |
| `body-l-15-medium` | Minty/Body L 15/Medium | 15px | 24px | 500 | 사이드바 메뉴(대시보드, 회의, 캘린더), 회의 카드의 시간. Figma 화면 26개 중 21개에서 사용 |
| `body-l-15-regular` | Minty/Body L 15/Regular | 15px | 24px | 400 | 회원 정보·프로필 입력의 입력값. Figma 화면 26개 중 5개에서 사용 |
| `label-14-medium` | Minty/Label 14/Medium | 14px | 20px | 500 | 버튼 글자(새 회의 예약, 회의실 입장, 취소), 사이드바의 사용자 이름. Figma 화면 26개 중 21개에서 사용 |
| `body-m-14-bold` | Minty/Body M 14/Bold | 14px | 20px | 700 | 장소 옵션 제목(내부 회의, 외부 회의), 모달 정보 상자의 회의명, 소셜 로그인 버튼 글자. Figma 화면 26개 중 8개에서 사용 |
| `body-m-14-regular` | Minty/Body M 14/Regular | 14px | 22px | 400 | 기본 본문, 입력 글자와 placeholder, 사이드바 하위 메뉴. Figma 화면 26개 중 12개에서 사용 |
| `caption-13-medium` | Minty/Caption 13/Medium | 13px | 18px | 500 | 회원 정보의 소속 요약, 소속 검색 목록 안내, 알림 날짜 묶음(오늘), 입력 오류 문구. Figma 화면 26개 중 5개에서 사용 |
| `caption-13-regular` | Minty/Caption 13/Regular | 13px | 18px | 400 | 보조 글((선택), 지도 안내, 상세 위치), 프로필 입력의 형식 안내와 오류 문구. Figma 화면 26개 중 8개에서 사용 |
| `small-12-medium` | Minty/Small 12/Medium | 12px | 16px | 500 | 회의록 상태 배지 글자, 알림 숫자, 아바타 이니셜. Figma 화면 26개 중 21개에서 사용 |
| `small-12-regular` | Minty/Small 12/Regular | 12px | 16px | 400 | 푸터, 사이드바의 프로필 설정 같은 작은 글자. Figma 화면 26개 중 21개에서 사용 |

아이콘은 Material Symbols Rounded 글꼴로 넣는다(`menu`, `notifications`, `add`, `close`, `schedule` 등). 크기는 18·20·22·24px을 쓴다. 알림 종만 채운 모양(FILL 1)이다. 카드용 아이콘(Phosphor Bold 8개, 일러스트 6개)은 벡터 컴포넌트다.

Figma 안에서 어긋난 곳:

- `title-l-22-semibold`와 `title-s-16-semibold`는 이름이 SemiBold지만 굵기가 700(Bold)이다. `title-s-16-semibold`는 `title-s-16-bold`와 값이 같다.
- `body-m-14-bold`의 줄 높이는 20px이고 `body-m-14-regular`는 22px이다.
- 글꼴 스타일 없이 크기를 직접 적은 글자가 있다. 화면 제목(회의 일정 및 목록, 캘린더, 회의 예약하기)과 큰 대화상자 제목은 36px Bold, 회의 일정 수정 모달 제목과 캘린더 월 표시는 26px, 캘린더 날짜 숫자와 Action 버튼 글자는 17px Medium, 회의 취소 대화상자 설명은 20px Regular, 로그인 카드 제목은 20px Bold(자간 -0.2px)다. 전체 목록은 토큰 파일의 `$meta.outsideTokens.fontSize`에 있다.
- 크기와 굵기는 스타일과 같은데 줄 높이를 normal로 둔 글자가 많다(예: 회의 카드 제목 22px Bold, 알림 목록 제목 15px Bold에 줄 높이 22px).
- `display-56-bold`, `lead-20-regular`, `title-m-18-regular`, `title-s-16-semibold`는 화면에서 쓰지 않고 문서용 프레임에만 있다.

## Layout

간격은 `spacing` 토큰만 쓴다. 화면 코드에서 20번 이상 쓴 값과 본문 좌우 여백 40px을 토큰으로 정했다.

- **space-4** (`4px`): 참석자 칩 안쪽(왼쪽·위아래), 라벨과 입력 사이. 화면 코드 185곳
- **space-6** (`6px`): 칩 안 아바타와 이름 사이, 작은 버튼의 아이콘과 글자 사이, 보기 전환 토글. 화면 코드 68곳
- **space-8** (`8px`): 사이드바 메뉴 위아래, 메타 정보 사이, 캘린더 일정 칩, 아이콘과 글자 사이. 화면 코드 128곳
- **space-10** (`10px`): 입력 묶음(라벨·입력란) 사이, 하위 메뉴 사이, 배지 좌우. 화면 코드 135곳
- **space-12** (`12px`): 사이드바와 메뉴 좌우, 정보 줄 사이, 버튼 묶음 사이. 화면 코드 123곳
- **space-14** (`14px`): 입력란 좌우, 장소 옵션 위아래, 검색창. 화면 코드 57곳
- **space-16** (`16px`): 버튼 좌우, 푸터 위아래와 링크 사이, 사이드바 위아래. 화면 코드 74곳
- **space-20** (`20px`): 회의실 입장·보조 버튼 좌우, 헤더 버튼 묶음 사이, 하위 메뉴 들여쓰기. 화면 코드 58곳
- **space-24** (`24px`): 카드 안쪽, 본문 구역 사이, Action 버튼 좌우. 화면 코드 59곳
- **space-32** (`32px`): 본문 아래 여백, 헤더·푸터 좌우, 카드 안쪽. 화면 코드 23곳
- **space-40** (`40px`): 본문 좌우 여백(홈, 회의 목록, 회의 상세, 회의 취소, 회원 정보), 회의 상세 정보 줄의 열 사이. 화면 코드 11곳

화면 구성(Figma 프레임 크기):

- 화면은 1920×1080이다. 왼쪽에 사이드바 240px, 오른쪽 1680px에 헤더(높이 64px), 본문, 푸터(높이 47px)를 차례로 둔다.
- 사이드바를 접으면 사이드바가 사라지고 헤더 왼쪽에 메뉴 버튼과 로고가 나온다.
- 본문 좌우 여백은 40px(`space-40`: 홈, 회의 목록, 회의 상세, 회의 취소, 회원 정보)이나 32px(`space-32`: 캘린더, 회의 예약)이다. 회원 정보 본문의 너비는 768px이다.
- 로그인 화면은 사이드바 없이 위쪽 바(높이 64px)와 가운데 카드(너비 384px)로 되어 있다.

Figma 안에서 어긋난 곳:

- 토큰 밖의 간격도 쓰였다. 18px(17곳), 7px(14곳), 28px·2px·5px(각 10곳) 등이다. 전체 목록은 토큰 파일의 `$meta.outsideTokens.spacing`에 있다.
- 본문 좌우 여백이 화면마다 40px과 32px로 다르다. 위 여백도 16·20·28·32px로 화면마다 다르다.

## Elevation & Depth

높낮이는 주로 면 색과 1px 테두리로 나타낸다. 카드, 헤더, 푸터, 입력란은 `bg-surface`에 `border-default` 1px 테두리를 두른다. 그림자는 화면 위에 뜨는 요소와 일부 카드에만 쓴다. 그림자 값은 토큰 파일의 `elevation`에 있다.

- **dialog** (`0px 12px 40px 0px rgba(0, 0, 0, 0.18)`): 큰 대화상자(회의 취소 확인, 회의 일정 수정). 화면 코드 2곳
- **dropdown** (`0px 8px 24px 0px rgba(0, 0, 0, 0.10)`): 알림 드롭다운. 화면 코드 1곳
- **card** (`0px 1px 1px 0px rgba(0, 0, 0, 0.05)`): 회원 정보 화면의 카드. 화면 코드 2곳

모달 뒤 덮개는 검정 45%(`rgba(0,0,0,0.45)`)다.

Figma 안에서 어긋난 곳:

- 회의실 입장 확인 모달은 `dialog`와 다른 그림자(`0px 12px 16px rgba(0,0,0,0.16)`)를 쓴다. 로그인 카드, 프로필 입력 모달, 소속 검색 목록, 보기 전환 토글, 라벨에도 따로 정한 그림자가 있다(토큰 파일의 `$meta.outsideTokens.shadow`).

## Shapes

모서리는 `rounded` 토큰만 쓴다. 버튼과 입력란은 8px(`md`), 카드와 확인 모달은 12px(`lg`), 큰 대화상자와 드롭다운은 16px(`xl`), 배지·칩·아바타는 완전히 둥글게(`full`) 한다. 두 종류 이상의 요소가 쓴 값만 토큰으로 정했다.

- **sm** (`6px`): 캘린더 일정 칩, 회의 예약의 시간 블록, 툴팁. 화면 코드 17곳
- **md** (`8px`): 버튼, 입력란, 사이드바 메뉴, 소셜 로그인 버튼. 화면 코드 147곳
- **lg** (`12px`): 카드, 패널, 확인 모달, 로그인 카드, 프로필 입력 모달. 화면 코드 30곳
- **xl** (`16px`): 큰 대화상자(회의 취소 확인, 회의 일정 수정), 알림 드롭다운, 월간 캘린더 카드. 화면 코드 4곳
- **full** (`9999px`): 배지, 칩, 아바타, 알림 숫자. 화면 코드에는 9999px와 999px가 섞여 있다. 화면 코드 71곳

Figma 안에서 어긋난 곳:

- 완전히 둥근 모서리를 9999px과 999px 두 가지로 적었다. 둘 다 `full`이다.
- 알림 종 버튼은 카드 설명에 "40 × 40 원형"으로 적혀 있지만 컴포넌트는 44×44에 모서리 20px이다.
- 회의실 입장 확인 모달의 예·아니오 버튼은 모서리가 0이다(다른 버튼은 8px).
- 일정 색 견본(17px), 캘린더 이전·다음 버튼(18px)은 토큰 밖 모서리다.

## Components

Figma의 공통 컴포넌트 영역에는 "모든 화면은 이 영역의 컴포넌트를 가져다 씁니다. 수정은 여기서만 해 주세요"라고 적혀 있다. 그 영역의 컴포넌트(Sidebar, Header, Button, 회의록 상태 배지, 알림 종, Text Field, Footer, Event Color)와 화면에서 반복되는 요소를 적었다. 각 항목에는 그 요소가 쓰는 토큰을 적었다.

- **sidebar**: 240×1080. 바탕 `rail-bg`, 글자·아이콘 `rail-icon`. 메뉴(대시보드, 회의, 캘린더)는 `body-l-15-medium`, 안쪽 여백 좌우 12px·위아래 8px, 모서리 `md`. 하위 메뉴(회의 예약하기, 전체 회의 목록)는 20px 들여 쓰고 `body-m-14-regular`에 흰색 80%다. 선택된 메뉴의 면은 `rail-active-bg`, 구분선은 흰색 10%다. 아래쪽 프로필은 아바타 36px(`rail-active-bg`, 이니셜 `small-12-medium`), 이름 `label-14-medium`, '프로필 설정' `small-12-regular`(70%)다.
- **header**: 1680×64. 바탕 `bg-surface`, 아래 테두리 `border-default`. 오른쪽 끝에 회의실 입장 버튼, 구분선(1×24px, `border-default`), 알림 종, 새 회의 예약 버튼을 둔다. 묶음 사이는 20px, 알림 종과 새 회의 예약 사이는 12px이다. 회의 있음/없음과 알림 있음/없음에 따라 4가지 상태가 있다.
- **button-enter-room** (회의실 입장): 높이 44px, 모서리 `md`, 왼쪽 6px·오른쪽 20px 여백, 글자 `label-14-medium`. 회의가 없으면 바탕 `bg-subtle`, 테두리 `border-default`, 글자 `text-tertiary`다. 회의가 있으면 바탕 `status-live`, 글자 `text-on-primary`다. 앞의 28px 비디오 아이콘 상자는 흰 바탕 또는 흰색 22%다.
- **button-notification** (알림 종): 44×44, 바탕 `bg-surface`, 테두리 `border-default`. 아이콘 24px은 평소 `notifications`(`neutral-700`), 읽지 않은 알림이 있으면 `notifications_active`(`neutral-900`)와 숫자 배지다. 숫자 배지는 높이 20px, 바탕 `status-unread-badge`, 2px `bg-surface` 테두리, 글자 `small-12-medium`·`text-on-primary`, 모서리 `full`이다.
- **button-new-meeting** (새 회의 예약): 바탕 `active-default`, 안쪽 여백 좌우 16px·위아래 12px, 모서리 `md`. `add` 아이콘 18px과 글자 `label-14-medium`(`text-on-primary`) 사이는 8px이다.
- **button-action**: 높이 52px, 안쪽 여백 좌우 24px, 모서리 `md`, 글자 17px Medium. 문구는 Label 속성으로 바꾼다. Primary는 바탕 `active-default`·글자 `text-on-primary`, Secondary는 바탕 `bg-surface`·테두리 `border-default`·글자 `text-primary`, Danger는 바탕 `key-red`·흰 글자다.
- **text-field**: 라벨 `title-m-18-bold`(`text-primary`)과 필수 표시 `*`(`active-default`). 입력란은 바탕 `bg-surface`, 안쪽 여백 좌우 14px·위아래 11px, 모서리 `md`, 글자 `body-m-14-regular`. 상태는 기본(테두리 1px `border-default`, placeholder `text-tertiary`), 포커스(테두리 2px `key-deep-mint`), 입력됨(글자 `text-primary`), 오류(테두리 2px `key-red`와 아래 오류 문구) 네 가지다. 오류 문구는 `error` 아이콘 16px과 13px Medium, 색 `key-red`다.
- **text-field-readonly** (회원 정보 보기 화면): 라벨 `title-m-18-medium`, 입력란은 바탕 `neutral-100`, 테두리 없음, 높이 48px, 모서리 `md`, 값 `body-l-15-regular`.
- **badge-meeting-status** (회의 상태): 채운 배지에 흰 글자(`text-on-primary`), 모서리 `full`, 안쪽 여백 좌우 10px·위아래 3px. 예정됨은 `key-deep-mint`, 진행 중·녹음 중은 `key-orange`다. 종료는 컬러 사용 규칙에 "진한 회색"으로만 적혀 있고 화면 예시가 없어 값은 확인이 필요하다.
- **badge-minutes-status** (회의록 상태): 바탕 `bg-surface`, 1px 테두리와 글자가 같은 색, 글자 `small-12-medium`, 안쪽 여백 좌우 10px·위아래 4px, 모서리 `full`. AI 초안은 `key-blue`, 수정됨은 `neutral-900`, 배포됨·PDF는 `key-deep-mint`다. 종료된 회의의 회의록이 AI 초안 → 수정됨 → 배포됨(PDF 다운로드) 순서로 바뀐다.
- **chip-attendee** (참석자): 바탕 `active-selected-bg`, 모서리 `full`, 안쪽 여백 왼쪽 4px·오른쪽 12px·위아래 4px. 아바타 24px(`key-deep-mint`, 흰 이니셜)과 이름 사이는 6px이고, 주최자는 '주최자'를 덧붙인다.
- **event-dot** (일정 색 점): 캘린더 칩 앞 8px 점. `event-*` 여섯 색 중 하나이고 기본값은 `event-gray`다.
- **card**: 바탕 `bg-surface`, 테두리 `border-default` 1px, 모서리 `lg`, 안쪽 여백 24~32px. 회원 정보 화면의 카드에는 `card` 그림자를 더한다.
- **table-meeting** (홈의 회의 목록 보기): 바탕 `bg-surface`, 테두리 `border-default`, 모서리 `lg`. 머리 행은 높이 48px, 바탕 `bg-subtle`, 좌우 20px, 칸 사이 14px이다. 행은 높이 72px에 아래 테두리 `border-default`를 둔다. 열은 상태, 회의명, 일시, 장소, 참석자, 액션이고, 상태 칸에 회의 상태 배지와 회의록 상태 배지를 둔다.
- **date-input** (회의 예약의 날짜·시간): 바탕 `bg-surface`, 테두리 `border-default`, 높이 46px, 모서리 `md`, 왼쪽 12px·오른쪽 10px, 요소 사이 8px. 앞에 `calendar_today`·`schedule` 아이콘, 뒤에 `expand_more` 아이콘을 둔다.
- **modal-form** (프로필 입력 모달): 최대 너비 576px, 바탕 `neutral-0`, 테두리 `neutral-300`, 모서리 `lg`, 안쪽 여백 33px, 요소 사이 24px. 제목은 22px Bold, 구역 제목은 `title-m-18-bold`, 입력란 라벨은 `title-s-16-medium`이다. 입력란은 높이 48px(두 칸짜리는 44px), 테두리 `neutral-300`, 좌우 15px, 모서리 `md`, 값 `body-l-15-regular`다. 저장 버튼은 바탕 `key-mint`, 좌우 20px·위아래 14px, 글자 `body-l-15-bold`다.
- **modal-confirm** (확인 모달, 예: 회의실 입장 확인): 너비 440px, 바탕 `bg-surface`, 모서리 `lg`, 안쪽 여백 위 36px·아래 28px·좌우 32px, 요소 사이 16px. 가운데에 56px 원(`key-mint`)과 흰 아이콘(30px), 제목 `title-l-22-semibold`, 정보 상자(바탕 `bg-subtle`, 회의명 `body-m-14-bold`, 메타 `small-12-regular`·`text-secondary`), 아니오(보조)·예(`key-mint`) 버튼을 반씩 둔다. Figma 설명: "확인 모달 (위험 행동). Icon·Title·Description·Info Title·Info Meta·Primary Label 텍스트를 바꿔서 사용."
- **dialog** (큰 대화상자, 예: 회의 취소 확인): 너비 640px, 바탕 `bg-surface`, 모서리 `xl`, 그림자 `dialog`, 안쪽 여백 위 56px·좌우 48px. 제목 36px Bold, 설명 20px Regular(`text-secondary`), 정보 상자(바탕 `bg-subtle`, 모서리 `lg`, 안쪽 여백 좌우 36px·위아래 40px, 회의명 26px Bold), 닫기(보조)·회의 취소(`key-red`) 버튼(높이 56px)을 둔다.
- **dropdown-notification** (알림 드롭다운): 너비 420px, 바탕 `bg-surface`, 테두리 `border-default`, 모서리 `xl`, 그림자 `dropdown`. 머리(회의 알림, 읽지 않은 수 배지 `key-red`, 모두 읽음), 날짜 묶음(오늘·어제, `caption-13-medium`·`text-secondary`), 항목, 꼬리(모든 알림 보기)로 되어 있다. 읽지 않은 항목은 빨간 점(8px)과 굵은 제목, 읽은 항목은 점 없이 보통 제목이다. 앞의 40px 아이콘 면으로 알림 종류를 나눈다.
- **footer**: 1680×47. 바탕 `bg-surface`, 위 테두리 `border-default`, 안쪽 여백 좌우 32px·위아래 16px, 글자 12px. 저작권은 `text-tertiary`, 링크(이용약관, 개인정보처리방침, 고객센터)는 `text-secondary`이고 사이는 16px이다.
- **tab**: 선택된 탭은 `key-deep-mint` 채움에 흰 글자(현재 위치), 선택 안 된 탭은 흰 바탕에 회색 테두리다(컬러 사용 규칙).
- **calendar**: 한국식으로 일요일만 `key-red`, 토요일은 평일과 같은 색이다. 오늘 날짜는 `key-deep-mint` 원이다.
- **button-social** (로그인): 너비 가득, 안쪽 여백 16px, 모서리 `md`, 아이콘 18px과 14px Bold 글자 사이 10px. GitHub는 바탕 `github`·글자 `neutral-0`, 카카오는 바탕 `kakao`·글자 `on-kakao`다. 로그인 카드는 바탕 `neutral-0`, 테두리 `neutral-200`, 모서리 `lg`다.

Figma 안에서 어긋난 곳:

- 입력란 높이가 화면마다 다르다. Text Field 컴포넌트 설명은 46px, 회원 정보·프로필 입력은 48px(두 칸짜리 44px)이다. 프로필 입력의 입력란은 `border-default` 대신 같은 값의 `neutral-300`을, 오류 문구는 13px Medium 대신 13px Regular를 쓴다.
- Button 카드 설명은 새 회의 예약 버튼 높이를 40으로 적었지만 컴포넌트는 44px이다.
- Action 버튼 컴포넌트는 높이 52px·글자 17px인데, 회의 취소 대화상자는 높이 56px·글자 18px·좌우 32px로 바꿔 썼다.
- Danger 버튼 컴포넌트는 채운 모양뿐인데, 회의 상세의 '회의 취소'는 흰 바탕에 레드 테두리·글자다.
- 헤더 아래 테두리는 변수가 아닌 `#DDDDDD` 0.943px이다.

## Voice & Content

Figma에는 문구 규칙이 따로 없다. 아래는 화면 문구에서 읽은 것이다.

- 입력 안내·오류와 확인은 해요체가 많다("회의명을 입력해 주세요.", "회의명은 필수 입력이에요.", "취소하면 참석자에게 취소 알림이 전송되고, 되돌릴 수 없어요.").
- 알림은 "…회의가 시작되었습니다.", "…예약 초대가 도착했습니다."처럼 합쇼체다.
- 용어: 회의, 회의록, 회의실 입장, 새 회의 예약, 일정 색. 회의록 상태는 AI 초안, 수정됨, 배포됨이다.
- 버튼은 행동을 적는다(새 회의 예약, 회의실 입장, 모두 읽음, 모든 알림 보기, 프로필 저장).
- 시간은 24시간제 `HH:mm`이다.

Figma 안에서 어긋난 곳:

- 확인 질문의 말투가 섞여 있다("회의실에 입장하시겠습니까?", "회의를 취소하시겠어요?"). 프로필 입력 안내도 합쇼체다("소속을 입력하지 않을 시 회의 참석이 어렵습니다.").
- "입력해 주세요"와 "입력해주세요"의 띄어쓰기가 섞여 있다. 전화번호 안내에 "에시)" 오타가 있다.
- 날짜 표기가 여러 가지다(`2026. 12. 10. (목) 14:00 ~ 15:00`, `12월 10일 (목) 14:00 - 15:00`, `2026.12.09 14:00`, `2026년 12월 10일 (목)`).

문구 규칙(말투, 날짜 표기)은 팀이 정해야 한다.

## Do's and Don'ts

- Do: 색, 글자, 간격, 모서리, 그림자는 이 문서의 토큰 이름으로만 쓴다.
- Don't: **토큰에 없는 색, 간격, 모서리 값을 새로 만들지 않는다.** 새 색은 먼저 제안한 뒤 추가한다.
- Do: 색 하나에 뜻 하나만 준다. 같은 색을 다른 뜻으로 쓰지 않는다.
- Do: 주요 버튼(`active-default`)은 화면에 하나만 둔다.
- Do: 지금 진행 중인 것은 `key-orange` 채움(주황 바탕 + 흰 글자)으로만 표시한다. 작은 점과 숫자는 `key-red`만 쓴다.
- Do: AI 관련 표시는 `key-blue`로만 한다. 링크나 일반 정보에는 블루를 쓰지 않는다.
- Do: 회의 상태 배지는 채움, 회의록 상태 배지는 흰 바탕 + 테두리로 모양을 나눈다.
- Do: 모달의 「취소」(닫기)는 회색 테두리 보조 버튼으로 하고, 되돌릴 수 없는 동작(회의 취소·삭제)만 레드로 한다.
- Do: 일정 색은 캘린더 칩 앞 8px 점에만 쓴다.
- Don't: 초록 계열을 상태에 쓰지 않는다(민트는 주요 버튼 전용). 파스텔 배경과 hover 색을 만들지 않는다.
- Don't: 토큰 밖 그림자를 새로 만들지 않는다. 그림자는 `elevation` 토큰(`dialog`, `dropdown`, `card`)으로만 쓰고, 대부분의 카드는 그림자 없이 테두리로 구분한다.
- Don't: Figma 변수 이름(`Key/Mint`)을 코드에 그대로 쓰지 않는다. 토큰 이름(`key-mint`)을 쓴다.
- Don't: 다크 테마 색을 이 문서에서 고르지 않는다. 다크 테마는 코드에서 처리한다.
