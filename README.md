# Minty-fe

Minty 프론트엔드 프로젝트입니다.

백엔드 프로젝트 주소: [https://github.com/7-dwarfs/Minty-be](https://github.com/7-dwarfs/Minty-be)

## 개발환경

Node.js와 npm은 아래 버전에서 설치 및 실행을 확인했습니다.

| 구분 | 기술 / 의존성 | 버전 |
| --- | --- | --- |
| 언어 | JavaScript (JSX, ES Modules) | — |
| 실행 환경 | Node.js | 24.21.0 |
| 패키지 매니저 | npm | 11.19.0 |
| UI 라이브러리 | React / React DOM | 19.3.1 |
| 개발 서버 / 빌드 도구 | Vite | 8.4.0 |
| Vite React 플러그인 | @vitejs/plugin-react | 6.3.0 |
| 라우팅 | React Router (`react-router`) | 8.5.3 |
| HTTP 클라이언트 | Axios | 1.21.1 |
| 스타일 | CSS / CSS Modules | — |
| 코드 검사 | ESLint | 10.16.0 |
| ESLint 기본 규칙 | @eslint/js | 10.0.1 |
| React Hooks 검사 | eslint-plugin-react-hooks | 7.1.1 |
| React Refresh 검사 | eslint-plugin-react-refresh | 0.5.8 |
| 전역 변수 정의 | globals | 17.14.0 |
| React 타입 정의 | @types/react | 19.3.3 |
| React DOM 타입 정의 | @types/react-dom | 19.3.0 |

TypeScript는 사용하지 않습니다. `@types/*` 패키지는 개발 도구의 타입 정보 지원을 위해 포함합니다.

직접 의존성 버전은 `package.json`에 고정하며, `package-lock.json`을 함께 관리합니다.

## 설치 및 실행

저장소 루트에서 실행합니다.

```bash
npm ci
npm run dev
```

개발 서버의 기본 주소는 `http://localhost:5173`입니다. 포트가 사용 중이면 터미널에 표시된 주소를 확인합니다.

## 주요 명령

| 명령 | 설명 |
| --- | --- |
| `npm ci` | lock 파일 기준으로 의존성 설치 |
| `npm run dev` | 개발 서버 실행 |
| `npm run lint` | 코드 검사 |
| `npm run build` | 배포용 빌드 (`dist/` 생성) |
| `npm run preview` | 빌드 후 결과 미리보기 |

## 디렉토리 구조 (초안)

> 아래 구조는 현재 저장소에 실제 구현·설계된 상태가 아니며, 팀 협의를 위한 **초안**입니다. 팀원들과 합의한 뒤 확정합니다.

WBS 4개 도메인(`F-001`~`F-004`) 기준으로 코드를 분리하는 `app` + `shared` + `features` 구조 초안입니다.

```text
src/
├── main.jsx                       # React 마운트, 전역 스타일/토큰 import
├── app/                           # 앱 전역 진입점 및 레이아웃 셸
│   ├── App.jsx                    # 최상위 Provider 조립
│   ├── router.jsx                 # 전체 라우트 정의 및 레이아웃 매핑
│   ├── guards/                    # 인증·프로필 단계별 라우트 가드
│   └── layouts/                   # AuthLayout, WorkspaceLayout, MeetingRoomLayout
├── shared/                        # 도메인 무관 공통 자산
│   ├── api/                       # 공통 Axios 인스턴스, 에러 처리
│   ├── components/                # 공통 UI (Button, Input, Card, Badge, Modal, Sidebar 등)
│   ├── styles/                    # 디자인 토큰(CSS 변수), 리셋, 인쇄(PDF) 스타일
│   └── utils/                     # 날짜·시간 포맷, 공통 검증 함수
└── features/                      # WBS 4개 도메인 단위 격리 (필요에 따라 api/ services/ hooks/ components/ pages/ 구성)
    ├── auth/                      # F-001 인증/인가 (회원 가입, 프로필 생성·편집, 로그인·로그아웃·탈퇴)
    ├── schedule/                  # F-002 회의 생성 (회의 예약, 캘린더 연동, 알림)
    ├── meeting/                   # F-003 회의 기록 (회의 목록 표출, 음성 녹음, WebRTC 송출, 실시간 채팅)
    └── minutes/                   # F-004 회의 종료 (회의 내용, AI 회의록, 열람, PDF 추출, 수정)
```

## 환경변수 및 Git 관리

- `node_modules/`, 빌드 결과물, 로그, 캐시, 개인 에디터 설정은 Git에서 제외합니다.
- `.env`와 `.env.*` 파일은 Git에서 제외하며, 공유용 `.env.example`은 예외로 추적할 수 있습니다.
- `.vscode/extensions.json`은 팀 공유용으로 추적할 수 있습니다.
- AI 도구의 개인 설정(`.claude/settings.local.json`)은 Git에서 제외하고, 팀이 함께 쓰는 스킬(`.agents/skills/`, `.claude/skills/`)은 추적합니다.
- `package-lock.json`은 Git에 포함합니다.

## 협업 규칙

이슈·브랜치·커밋·PR·리뷰·병합 규칙은 [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md)에 있습니다. 팀 협의를 위한 초안이며, 백엔드 저장소와 같은 규칙입니다.

- 문서 공부와 조사를 포함한 모든 작업은 이슈를 먼저 등록한 뒤 시작합니다. 기준은 노션의 기능명세서와 WBS입니다.
- 작업은 상위 작업(기능 ID) / 하위 작업(WBS) / 세부 작업(이슈 번호) 3단계입니다. 이슈 제목은 `[기능 ID] 상위 작업 / 하위 작업`이고, 하위 작업을 이슈 여러 개로 나누면 `/ 세부 작업`을 붙입니다.
- AI 에이전트(Codex, Claude Code, Gemini CLI)는 [`AGENTS.md`](AGENTS.md)의 지침과 `.agents/skills/`의 스킬을 따릅니다. 스킬을 고치면 `node scripts/sync-agent-skills.js`로 Claude Code용 복사본을 맞춥니다.
- 작업을 시작할 때마다 최신 `main`을 먼저 pull합니다. `main`에서는 직접 작업하지 않습니다.
- 브랜치는 `타입/이슈번호-기능ID-영문이름`입니다. 예: `feat/5-F-001-001-signup-page`
- 커밋은 `type: 헤더`(명사형) 형식이고, 마지막 줄에 `Refs #이슈번호`를 적습니다. 에이전트가 작성했다는 기록은 남기지 않습니다.
- push 전에 최신 `main`을 받고 `npm run lint`와 `npm run build`를 통과시킵니다.
- PR 제목은 `타입: [기능 ID] 작업 이름`이고, 승인 2명을 받은 뒤 작성자가 Squash and merge 합니다.
