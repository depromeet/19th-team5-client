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

출입증에서 처음 로비로 입장하면 `/tutorial`에서 면접자와 면접관을 차례로 연습합니다. 연습 화면 상단의 ‘건너뛰기’를 누르거나 같은 탭에서 새로고침하면 완료한 역할을 유지한 채 허브로 돌아갑니다.

허브에서 ‘건너뛰기’를 누르면 확인창이 열립니다. ‘튜토리얼 진행하기’를 선택하면 허브로 돌아갑니다. 회원은 튜토리얼을 완료하거나 건너뛰어 로비로 이동할 때, 또는 로비에 직접 처음 입장할 때 로비 안내가 열립니다.

로비 안내는 이동·상호작용 → 면접방 예약 → 예약한 면접 확인 → 월드챗 순서입니다. ‘다음’으로 넘기고 마지막에 ‘시작하기’를 누르거나, 중간에 ‘건너뛰기’를 누르면 로비를 사용할 수 있습니다. 비회원에게는 안내가 열리지 않습니다. 회원은 면접 튜토리얼 완료·전체 건너뛰기에서 로비로 이동하면 이전 로비 안내 완료 기록과 관계없이 안내가 열립니다. 그 외 일반 로비 입장에서는 브라우저의 계정별 완료 기록이 있으면 다시 열리지 않습니다. 로비에는 튜토리얼 재시작 버튼이 없습니다.

남은 시간, 내 서류, 첫 질문 읽기, 사전 질문 안내에는 ‘다음’ 버튼이 표시됩니다. 대화, 착석, 마이크, 질문 선택·전송, 조기 종료 단계는 강조된 대상을 직접 조작합니다. 두 번째 질문은 코치카드 없이 연습합니다.

대기실에서 면접자가 ‘다음’을 누르면 ‘내 자소서’가 펼쳐지고, 다시 누르면 김대리 연습으로 넘어갑니다. 면접관은 ‘내 사전 질문’ 안내에서 ‘다음’을 누르면 면접장으로 이동합니다. 두 역할 모두 ‘상세보기’로 내용을 확인한 뒤 닫아도 같은 단계로 이어집니다.

- 면접자는 김대리에게 다가가 Space나 대화 버튼으로 30초간 마이크 없이 답변을 연습합니다. 면접장에서는 의자에 다가가 앉거나 1분 뒤 자동으로 착석합니다. 터치 기기에서는 버튼으로 바로 대화하고 착석할 수 있습니다.
- 질문 카드는 3초 뒤 사라집니다. 첫 질문은 ‘다음’을 눌러 바로 마이크 안내로 넘어갈 수도 있습니다. 마이크를 켜면 자동으로 음소거되고 두 번째 질문으로 넘어갑니다. 두 번째는 마이크를 다시 켠 뒤 발화 후 2초간 무음이 이어지거나 직접 마이크를 끄면 끝납니다. 입력은 브라우저 안에서만 감지하며, 기기를 다시 연결하면 새 발화를 기다립니다.
- 면접관은 첫 질문에서 면접자와 질문 카드를 차례로 고르고 마이크를 켜서 전송합니다. 두 번째는 질문 카드를 먼저 고른 뒤 받을 사람을 지정하며 음소거로도 전송할 수 있습니다. 개별 질문은 해당 면접자에게만 보낼 수 있습니다. 공통·개별 질문 탭이나 현재 카드의 질문 문장을 눌러 카드를 선택하고, 상단에서 면접자를 지정한 뒤 질문 문장을 직접 수정해 자유롭게 질문할 수 있습니다. 두 번째 질문은 마이크가 꺼져 있어도 질문을 보낼 수 있습니다. 마이크를 켜고 보냈다면 질문을 읽고 끌 때까지 메모를 작성할 수 있으며, 마이크를 끈 뒤 면접자 답변과 초안 정리 단계로 이어집니다. 편집 내용은 면접자와 카드별로 유지됩니다.
- 두 번째 질문에서 카드를 바꾸면 면접자를 다시 선택합니다. 개별 질문은 상단 안내에 나온 면접자를 선택하세요. 선택한 면접자만 진하게 표시됩니다. 질문 전송 후 마이크가 켜져 있으면 질문 읽기 안내가, 음소거 상태라면 면접자의 답변 안내가 표시됩니다.
- 첫 답변부터 메모를 쓸 수 있고 두 번째 질문부터 메모 탭에서 지난 기록을 보거나 자유 메모를 추가할 수 있습니다. 답변이 끝나면 현재 입력 중인 초안을 먼저 유지하고, 저장하거나 내용을 비운 뒤 다른 면접자나 탭의 초안을 정리합니다. 첫 질문과 두 번째 질문 모두 초안이 남아 있으면 메모 정리 안내를 표시합니다.
- 마지막 답변이 끝나면 마이크 연결이 종료되고 메모 정리 후 ‘조기 종료’ 단계가 표시됩니다. 질문 시트 오른쪽 위 종료 아이콘을 눌러 면접관 연습을 마칩니다.

예약한 면접의 대기실에서는 마이크 테스트를 마치면 면접자는 내 자소서를, 면접관은 사전 질문지를 바로 열 수 있습니다.

`VITE_API_BASE_URL` · `VITE_REALTIME_URL` → [`.env.example`](.env.example)

### 아바타와 마이페이지

가입 후 아바타와 닉네임을 정하면 이력서 안내가 표시됩니다. 경력 구분과 서류 등록은 건너뛸 수 있습니다. 이력서 편집기와 마이페이지의 내 정보에서 경험, 자기소개서, PDF 첨부 입력과 검증을 공유합니다. 입력 제한은 [서버 정책](https://github.com/depromeet/19th-team5-server/blob/develop/docs/policy.md)의 MEM·DOC 항목을 따릅니다.

아바타 선택 화면에 들어가면 로비의 면접자 3D 모델을 불러옵니다. 좌우 드래그나 방향키로 회전하고 Home 키로 정면을 봅니다. 3D를 표시할 수 없을 때만 정면 이미지를 사용합니다. 이력서 작성 중 건너뛰기와 브라우저 뒤로가기는 같은 확인창을 사용합니다. 뒤로가기를 확인하면 이전 화면으로 돌아갑니다. 탭 닫기와 새로고침은 브라우저의 기본 확인창을 사용합니다.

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
