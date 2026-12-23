# 19th-team5-client

현직자의 질문으로 면접자와 면접관을 오가며 연습하는 메타버스 모의면접 서비스의 프론트엔드입니다.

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
랜딩의 ‘둘러보기’는 로그인 없이 로비로 연결됩니다. ‘서비스 소개’에서는 면접 역할별 안내, 녹음·기록·피드백 예시와 자주 묻는 질문을 확인할 수 있습니다.
랜딩에서 스크롤을 멈추면 진행 방향에 가까이 있는 섹션의 시작점만 화면 상단에 맞춰집니다. 이미 지나친 섹션으로는 돌아가지 않습니다.

회원가입과 비밀번호 찾기에서는 이메일로 받은 6자리 인증번호를 5분 안에 확인합니다. 재전송은 60초 후부터 가능하며, 인증 후 10분 안에 가입 또는 비밀번호 재설정을 완료해야 합니다. 비밀번호는 영문과 숫자를 포함해 8~64자로 입력합니다.

- 회원가입 시 ‘보기’로 개인정보 처리방침을 확인할 수 있습니다. 동의한 버전이 변경되면 새 본문을 확인하고 다시 동의합니다. 가입 후 자동으로 로그인되어 아바타 선택으로 이동합니다.
- ‘비밀번호 찾기’에서 비밀번호를 변경하면 모든 기기에서 로그아웃됩니다. 로그인 후 14일이 지나거나 다른 기기에서 비밀번호가 변경되어 세션 갱신이 거절되면 다시 로그인합니다.
- 개발 모드에서 `VITE_API_BASE_URL`이 비어 있을 때는 모의 계정과 테스트용 인증번호 `123456`을 사용합니다. 서버 연결 시 인증번호 확인과 발송 제한은 서버가 처리합니다.

출입증에서 처음 로비로 입장하면 `/tutorial`에서 면접자와 면접관을 차례로 연습합니다. ‘연습 중단’을 누르면 해당 역할은 미완료로 남고 허브로 돌아갑니다. 연습 중 같은 탭에서 새로고침하면 완료한 역할을 유지한 채 허브로 돌아갑니다.

허브에서 ‘전체 건너뛰기’를 확인하거나 두 역할을 마치고 ‘로비 둘러보기’를 누르면 이동·상호작용, 면접방 예약, 예약한 면접 확인, 월드챗 순서로 로비를 안내합니다. 첫 단계에서는 방향키로 걸어가 키오스크 앞에서 Space를 누르면 예약 안내로 넘어갑니다. 터치 기기에서는 ‘다음’을 누르면 됩니다.

‘건너뛰기’나 마지막 단계의 ‘시작하기’를 누르면 안내가 닫힙니다. 같은 출입증으로 다시 입장하면 바로 로비로 이동합니다. 로비의 ‘튜토리얼 다시 하기’를 누르면 면접자 연습부터 다시 시작할 수 있습니다.

튜토리얼은 연습용 프로필과 예시 서류·질문을 사용합니다. 김대리와의 30초 연습에는 마이크를 사용하지 않으며, 종료 확인창이 열려 있는 동안 타이머가 멈춥니다. 터치 기기에서는 버튼으로 바로 대화하고 착석할 수 있습니다.

- 면접자는 첫 질문을 읽고 ‘다음’을 눌러 마이크 켜기를 연습합니다. 두 번째 질문은 3초 뒤 사라지며 다시 볼 수 있습니다. 마이크 입력은 브라우저 안에서만 감지하며, 발화 후 2초간 무음이 이어지거나 마이크를 끄면 답변이 끝납니다. 기기를 다시 연결하면 새 발화를 기다립니다.
- 면접관은 면접자를 고른 후 질문을 탐색하고 ‘이 질문 선택’을 눌러 수정·전송합니다. 수정한 질문은 면접자와 카드별로 유지됩니다. 면접자를 바꾸면 보낼 질문을 다시 선택합니다. 첫 질문만 마이크 켜기가 필요하며 두 번째는 기기가 끊겨도 ‘음소거로 계속하기’를 선택해 보낼 수 있습니다. 면접자의 답변 중에는 참가자 목록의 마이크가 켜지고 예시 답변은 표시하지 않습니다. 답변 중에도 내 마이크를 끌 수 있고 마지막 답변이 끝나면 마이크 입력이 종료됩니다. 첫 답변부터 질문별 메모를 작성할 수 있습니다. 메모 탭에서는 해당 면접자의 자유 메모를 별도로 추가합니다. ‘면접 종료하기’로 연습을 완료합니다. 나가기 아이콘은 개인 퇴장을 안내하며 연습 중단 여부를 확인합니다.

예약한 면접의 대기실에서는 마이크 테스트를 마치면 면접자는 내 자소서를, 면접관은 사전 질문지를 바로 열 수 있습니다.

`VITE_API_BASE_URL` · `VITE_REALTIME_URL` → [`.env.example`](.env.example)

### 아바타와 마이페이지

가입 후 아바타와 닉네임을 정하면 이력서 안내가 표시됩니다. 경력 구분과 서류 등록은 건너뛸 수 있습니다. 이력서 편집기와 마이페이지의 내 정보에서 경험, 자기소개서, PDF 첨부 입력과 검증을 공유합니다. 입력 제한은 [서버 정책](https://github.com/depromeet/19th-team5-server/blob/develop/docs/policy.md)의 MEM·DOC 항목을 따릅니다.

아바타 선택 화면에 들어가면 로비의 면접자 3D 모델을 불러옵니다. 좌우 드래그나 방향키로 회전하고 Home 키로 정면을 봅니다. 3D를 표시할 수 없을 때만 정면 이미지를 사용합니다. 이력서 작성 중 건너뛰기와 브라우저 뒤로가기는 같은 확인창을 사용합니다. 뒤로가기를 확인하면 이전 화면으로 돌아갑니다. 탭 닫기와 새로고침은 브라우저의 기본 확인창을 사용합니다.

마이페이지 메뉴 아래에서 로그아웃을, 내 정보 하단에서 회원탈퇴를 선택합니다. 확인창을 열면 배경 스크롤이 잠기고, 취소하거나 Esc로 닫으면 원래 위치에서 이어서 볼 수 있습니다. 요청 중에는 버튼이 잠기고 실패하면 같은 창에서 다시 시도할 수 있습니다. 두 작업 모두 성공하면 로그인 화면으로 이동합니다.

탈퇴하기를 누르면 비밀번호 재입력 없이 즉시 탈퇴하고 모든 기기에서 로그아웃됩니다. 개인정보, 서류, 답변 녹음은 삭제되고 남은 면접권은 소멸합니다. 탈퇴한 계정으로는 면접 기록과 받은 피드백을 다시 볼 수 없습니다. 서버는 MEM-14에 따라 기존 예약과 평가 기록을 유지합니다. 같은 이메일로 다시 가입하면 새 계정으로 시작합니다.

자기소개서는 가입과 내 정보 모두 한 칸으로 편집합니다. 삭제를 누르면 별도 확인 없이 내용을 지우고 빈 입력칸을 유지합니다. 서버에서 기존 자기소개서를 여러 건 받으면 선택한 글만 편집합니다.

### 스크립트

| 명령                          | 설명                                |
| ----------------------------- | ----------------------------------- |
| `pnpm dev`                    | 개발 서버                           |
| `pnpm build`                  | 타입 검사 후 프로덕션 빌드          |
| `pnpm lint`                   | Biome 검사 + 타입 검사              |
| `pnpm lint:biome`             | Biome 검사만                        |
| `pnpm lint:fix`               | Biome 자동 수정                     |
| `pnpm typecheck`              | 타입 검사                           |
| `pnpm test` · `pnpm test:e2e` | E2E 테스트 (Playwright)             |
| `pnpm test:e2e:install`       | Playwright 브라우저 설치 (최초 1회) |

### 면접 상세 기록

면접 기록은 기본으로 최근 3개월을 보여줍니다. 조회 기간 메뉴에서 최근 1개월, 3개월, 6개월 또는 전체 기간을 선택할 수 있습니다. 방향키로 이동해 Enter로 선택하거나 Esc로 닫을 수 있습니다.

마이페이지의 면접 상세 기록에서는 면접관별 한 줄 평과 질문을 확인합니다. 면접 상세에서는 선택한 면접관의 키워드만 표시하며, 면접관 정보가 없는 합산 키워드는 표시하지 않습니다. 로컬 개발 모드의 예시 음원은 실제 회원의 녹음이 아닙니다. 서버가 제공하지 않는 질문과 녹음은 회원 화면에 예시로 채우지 않습니다.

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

### 면접 스케줄과 내 질문 보관함

면접 스케줄에서 날짜를 선택하면 예약 상태를 확인할 수 있습니다. 취소는 마감 전에만 가능하며, 면접자로 참여한 일정에서는 면접 기록으로 이동합니다.

내 질문 보관함은 면접방별로 작성한 질문을 보여줍니다. 기본 조회 기간은 최근 3개월이며 1·3·6·12개월 중 선택할 수 있습니다. 기간 메뉴에서 방향키로 이동하고 Enter로 선택하거나 Esc로 닫습니다. 질문 카드는 여러 개를 동시에 펼쳐 질문 의도와 모범 답변 방향을 비교할 수 있습니다.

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

서비스 전용 Glyph는 `@/components/common/Glyph`에서 가져옵니다. `name`으로 도형을 고르고 `color`로 `neutral`·`gradient`·`violet`·`blue`를 지정합니다. 기본 크기는 28px이며 `tile`을 주면 48px 타일 중앙에 표시합니다. 의미를 전달하는 단독 아이콘에는 `aria-label`을 지정합니다.

```tsx
<Glyph name='ticket' color='gradient' tile aria-label='면접권' />;
```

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
- DS v2.0의 기본 배경은 `color.neutral[25]`, 브랜드 바이올렛은 `color.primary[500]`입니다.
  Neutral은 0·25·50과 100~900(100 단위), Primary·Periwinkle·Sky·Danger·Success는 50과 100~800(100 단위)을 사용합니다.
  컴포넌트도 이 팔레트를 직접 사용하며, 이전 `ink`·`violet`·`rose`·`mint` 이름은 각각 `neutral`·`primary`·`danger`·`success`로 대응합니다. 단계 번호는 동일한 색상값에 맞춥니다.
