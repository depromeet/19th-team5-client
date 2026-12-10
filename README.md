# 19th-team5-client

현직자의 질문으로 면접자와 면접관을 오가며 연습하는 메타버스 모의면접 서비스의 프론트엔드입니다.

In API mode, members book a role from the room details and manage their reservations under My Reservations. The lobby reads the same schedule. Cancellation uses the reservation ID and the cutoff returned by the server. Changing a booked role requires an atomic server operation.

Interviewers can open candidate documents and preparation questions from their reservations. Questions are saved per room and interviewee reservation ID after editing.

## 실행 방법

### 요구 사항

- Node.js 26 LTS (`.nvmrc`)
- pnpm 12 이상
- VS Code Biome 익스텐션 설치할 것 (저장 시 자동 포맷)

### 시작하기

```bash
nvm use
pnpm install                # Husky git hook도 함께 연결됩니다
cp .env.example .env.local
pnpm test:e2e:install       # 최초 1회, Playwright 브라우저 설치
pnpm dev                    # http://localhost:5173
```

랜딩과 로그인·회원가입 진입점은 `/`에 있습니다.

회원가입 이력서에서 경력 구분은 미선택으로 시작합니다. 경력을 고르면 작성 현황의 ‘지원 정보’에 체크가 표시됩니다.

Password recovery awaits the ownership-verification contract.

Onboarding requires a nickname, avatar and career level. When the resume is skipped, the confirmation dialog asks for a career level only if one has not already been selected. Resume drafts are stored locally.

### API and realtime connection

Set these values in `.env.local` before running `pnpm dev`:

| Variable            | When to set it                                                                                                                                                                                                         |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL` | Set to the API origin for server-backed login and reservations. The API must accept credentials from the frontend origin. An empty value selects offline mode in development and same-origin API routes in production. |
| `VITE_REALTIME_URL` | Set if the realtime server is hosted separately (for example, `ws://localhost:8081/ws` with local Compose). Otherwise the client uses the current origin's `/ws` endpoint.                                             |
| `VITE_DEMO_ROOM_ID` | **Temporary, local or demo builds only.** Set to one reserved room's numeric ID to enable early waiting-room entry and interviewer start controls. Leave empty for normal scheduling.                                  |

Restart the dev server after changing these values. For a deployed frontend, set them before building and rebuild when they change.

### Test an early interview start

1. Create and publish a room scheduled well after the demo (for example, one month ahead) through the admin API. Have two accounts reserve it, one as interviewer and one as interviewee, more than one hour before its scheduled start.
2. Set the realtime server's `REALTIME_DEMO_INTERVIEW_ID` and the frontend's `VITE_DEMO_ROOM_ID` to the same room ID. With the accounts in separate browser sessions, open My Reservations and enter the waiting room before the normal 15-minute window.
3. Click the start button as the interviewer. Both clients should receive `SEATING`; when the interviewee takes their seat, both should receive `INTERVIEWING`. The interview timer counts from actual seating.
4. End the interview and have everyone leave via My Reservations. Once the room is empty, re-enter to run the demo again. Evaluation and results are unavailable for this early session. See the [server demo setup](https://github.com/depromeet/19th-team5-server/blob/develop/docs/design/infra.md#시연방).

To check the frontend without a live backend, run `pnpm test:e2e e2e/demoRoom.spec.ts`. This Chromium test supplies its own room ID and mocks the reservation API and WebSocket.

### 스크립트

| 명령                    | 설명                                         |
| ----------------------- | -------------------------------------------- |
| `pnpm dev`              | 개발 서버                                    |
| `pnpm build`            | 타입 검사 후 프로덕션 빌드                   |
| `pnpm preview`          | Serve the output of `pnpm build` locally.    |
| `pnpm lint`             | Biome 검사 + 타입 검사                       |
| `pnpm lint:biome`       | Biome 검사만                                 |
| `pnpm lint:fix`         | Biome 자동 수정                              |
| `pnpm typecheck`        | 타입 검사                                    |
| `pnpm test`             | E2E 테스트 (Playwright)                      |
| `pnpm test:e2e`         | Run Playwright, optionally with a spec path. |
| `pnpm test:e2e:install` | Playwright 브라우저 설치 (최초 1회)          |

### Git hook

| 시점                  | 동작                                      |
| --------------------- | ----------------------------------------- |
| 커밋 전               | `pnpm lint`                               |
| 커밋 메시지 작성 후   | 메시지 첫 줄 형식 검사 (`작업유형: 내용`) |
| push 전               | 브랜치 이름 검사, `pnpm build`            |
| 브랜치 전환 · pull 후 | 패키지 변경이 있으면 `pnpm install`       |

## CI

`main` 브랜치로 향하는 PR과 `main` push에서 [Verify](.github/workflows/verify.yml) 워크플로가 실행됩니다.

```
install → lint → typecheck → build → e2e
```

E2E가 실패하면 Playwright 리포트가 Artifact로 업로드됩니다(7일 보관).

## 컨벤션

### 디렉터리

| 경로                             | 내용                                                                                                      |
| -------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `src/components/common/`         | 여러 페이지가 함께 쓰는 공용 UI 컴포넌트                                                                  |
| `src/components/<도메인>/`       | 여러 페이지가 함께 쓰는 도메인 컴포넌트 (`space`, `interview`, `question-sheet`, `reservation`, `review`) |
| `src/pages/<페이지>/components/` | 그 페이지에서만 쓰는 컴포넌트                                                                             |

### 이름

- 컴포넌트와 스타일 파일은 PascalCase로 짓고 같은 이름으로 짝을 맞춥니다. 예: `Button.tsx`, `Button.css.ts`
- 그 밖의 파일은 camelCase로 짓습니다. 예: `useCountdown.ts`, `login.spec.ts`, `kimDaeriProfile.png`
- 폴더는 kebab-case로 짓습니다. 예: `interview-room`, `question-sheet`
- 컴포넌트마다 폴더나 배럴(`index.ts`)을 두지 않고 파일을 직접 import합니다. 예외: `@/styles/token`, `@/assets/icons`
- `pnpm lint`(Biome)가 JS·TS 파일 이름과 배럴을 검사합니다. 예외: `GNB`(약어), `main.tsx`·`router.tsx`·`src/styles/*.css.ts`(camelCase 유지), `*.d.ts`·`lanyard/`(검사 제외)
- `public/models/`의 3D 에셋은 이름 규칙에서 제외합니다.

### 브랜치 · 커밋 · PR

- 작업유형: `chore`, `docs`, `feat`, `fix`, `refactor`, `style`
- 브랜치: `작업유형/#이슈번호` (예: `chore/#49`)
- 커밋 메시지 첫 줄: `작업유형: 내용` (예: `feat: 로비에 예약 카드 추가`). scope(`feat(lobby):`)는 쓰지 않습니다.
- PR: [템플릿](.github/pull_request_template.md)을 따르고, 닫을 이슈를 `Close #이슈번호`로 반드시 적습니다.

## 기술 스택

| 영역          | 사용 기술                   |
| ------------- | --------------------------- |
| 코어          | React 19, TypeScript 6      |
| 빌드          | Vite 8                      |
| 라우팅        | React Router 8              |
| 상태 관리     | TanStack Query, Zustand     |
| HTTP          | Axios                       |
| 스타일링      | vanilla-extract (+ recipes) |
| 아이콘        | SEED Design, SVGR           |
| 폼            | React Hook Form             |
| 3D            | three.js, React Three Fiber |
| 코드 퀄리티   | Biome, Husky                |
| 테스트        | Playwright                  |
| 패키지 매니저 | pnpm 12                     |

## 아이콘 사용법

SEED 아이콘을 이름으로 import해 JSX 태그로 사용합니다.

```tsx
import { IconBellLine } from '@karrotmarket/react-monochrome-icon';

<IconBellLine size={20} role='img' aria-label='알림' />;
```

프로젝트 SVG 아이콘은 `src/assets/icons/`에 camelCase 파일명으로 저장합니다. `index.ts`에서 SVGR의 `?react`로 불러와 `IconIdMini`처럼 PascalCase 이름으로 내보내고, 사용하는 컴포넌트에서는 `@/assets/icons`에서 가져옵니다.

## 디자인 토큰

Figma 「디자인 시스템」(DS/01~03)의 값을 `src/styles/token/`에 `as const` 상수로 정의합니다.
CSS 변수로 등록하지 않으므로 recipe·style과 JS(three.js 등)에서 같은 값을 그대로 씁니다.

| 계층       | 파일                              | 내용                                                                |
| ---------- | --------------------------------- | ------------------------------------------------------------------- |
| Primitive  | `src/styles/token/primitives.ts`  | color, fontFamily, fontSize, fontWeight, lineHeight, space, radius  |
| Foundation | `src/styles/token/foundations.ts` | typography (Figma 텍스트 스타일 13개)                               |
| Component  | `<컴포넌트>.css.ts`               | 컴포넌트 옆에 같은 이름으로 두는 recipe·style (예: `Button.css.ts`) |

```ts
import { style } from '@vanilla-extract/css';
import { color, space, typography } from '@/styles/token';

export const title = style({
  ...typography.h1,
  color: color.neutral[900],
  marginBottom: space[32],
});
```

- 토큰은 primitive → foundation → component 한 방향으로만 소비합니다.
  `src/styles/`는 `src/components/`를 import하지 않습니다.
- 길이 값은 모두 px 문자열, fontWeight는 숫자입니다.
- Semantic 토큰은 디자인 파트와 확정되지 않아 두지 않습니다.
  컴포넌트 고유 값(폭, 그림자, Dim 등)은 각 컴포넌트의 `.css.ts`에 정의합니다.
- Primary 색이 바뀌면 디자인 파트가 전달한 값으로 `primitives.ts`를 교체합니다.

In API mode, the reservation kiosk lists rooms by participation role and Seoul calendar date. Room links open the server room ID directly. Requests send a title, a whole-hour start time in UTC and a reason. The server returns the updated weekly quota.

In API mode, My Page saves avatar and career settings, experience entries, free-text cover letters, and PDF portfolios to the member API. Cover-letter limits are enforced by the server. Download links are requested when a file is opened.
