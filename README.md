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
