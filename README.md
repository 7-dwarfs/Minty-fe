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

## 환경변수 및 Git 관리

- `node_modules/`, 빌드 결과물, 로그, 캐시, 개인 에디터 설정은 Git에서 제외합니다.
- `.env`와 `.env.*` 파일은 Git에서 제외하며, 공유용 `.env.example`은 예외로 추적할 수 있습니다.
- `.vscode/extensions.json`은 팀 공유용으로 추적할 수 있습니다.
- `package-lock.json`은 Git에 포함합니다.

## 커밋 컨벤션

백엔드 협업 규칙의 커밋 규칙을 옮겼습니다. 팀 협의를 위한 초안입니다.


첫 줄은 `type: 헤더` 형식으로 작성합니다. 헤더에는 변경 내용을 명확한 명사형으로 적고, `~다.`처럼 서술형 문장으로 끝내지 않습니다. 필요하면 첫 줄 다음에 빈 줄을 넣고 본문에 변경 이유나 추가 설명을 작성합니다. **마지막 줄에는 `Refs #이슈번호`를 적어 이슈와 연결합니다.**

```text
feat: 회원가입 요청 검증 추가

- 이메일 형식과 닉네임 길이를 Bean Validation으로 검사
- 검증 실패 시 400 응답과 필드별 오류 메시지 반환

Refs #5
```

본문이 필요 없으면 헤더, 빈 줄, `Refs #이슈번호`만 적습니다.

```text
docs: 로컬 실행 방법 추가

Refs #4
```

| type | 사용 예시 |
|---|---|
| `feat` | 기능 추가 또는 개선 |
| `fix` | 오류 수정 |
| `refactor` | 동작 변경 없는 코드 구조 개선 |
| `test` | 테스트 추가 또는 수정(테스트 코드를 의미합니다. 테스트용 코드는 해당되지 않습니다.) |
| `docs` | 문서 추가 또는 수정 |
| `chore` | 빌드 설정, 개발 환경 등 그 밖의 작업(코드 작업 외 대부분 여기 해당할 가능성이 높음) |

- `:` 뒤에만 공백 한 칸을 둡니다.
- 헤더에는 기능 ID와 이슈 번호를 넣지 않습니다. 기능 ID는 PR 제목에 넣고, `main`에는 PR 제목이 남습니다([백엔드 협업 규칙 9절](https://github.com/7-dwarfs/Minty-be/blob/main/docs/CONTRIBUTING.md#9-병합-규칙)).
- 하나의 커밋에는 하나의 변경만 담습니다.
- 본문은 선택입니다. 쓸 때는 `-` 목록으로 무엇을, 왜 바꿨는지 적습니다.
- `Refs #이슈번호`는 빠뜨리지 않습니다. 이슈 화면의 타임라인에 커밋이 자동으로 연결됩니다.
- **에이전트가 작성했다는 기록을 커밋 메시지에 남기지 않습니다.** Claude, Codex 등 AI 에이전트가 커밋하더라도 `Co-Authored-By: Claude …` 같은 트레일러나 `Generated with …` 같은 서명을 넣지 않습니다. 도구가 자동으로 붙인다면 도구 설정에서 끄거나 커밋 전에 지웁니다. 커밋은 작업한 팀원의 이름으로만 남깁니다.
- 비밀값(API 키, DB 비밀번호, 토큰, `.env`)은 커밋하지 않습니다. **이 저장소는 공개 저장소입니다.**

| 잘못된 예 | 문제 | 고친 예 |
|---|---|---|
| `feat: 로그인을 구현했다.` | 서술형 | `feat: 로그인 기능 구현` |
| `로그인 수정` | 타입 누락 | `fix: 로그인 실패 시 오류 메시지 수정` |
| `feat:로그인`, `feat : 로그인` | `:` 앞뒤 공백 | `feat: 로그인 기능 구현` |
| `feat: [F-001-003] 로그인` | 커밋 헤더에 기능 ID | `feat: 로그인 기능 구현` |
| `fix: 수정` | 무엇을 고쳤는지 알 수 없음 | `fix: 회의 생성 시간 검증 오류 수정` |
| 마지막 줄에 `Refs` 없음 | 이슈와 연결되지 않음 | 빈 줄 다음에 `Refs #21` |
| 끝에 `Co-Authored-By: Claude …`, `🤖 Generated with …` | 에이전트 작성 기록 | 그 줄을 지움 |

> `git pull origin main`으로 생기는 `Merge branch 'main' …` 커밋은 기본 메시지 그대로 둡니다.
