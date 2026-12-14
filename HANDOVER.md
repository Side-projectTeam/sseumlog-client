# 씀 LOG 프론트엔드 인수인계

> 작성일: 2026-12-14 · 기준 커밋: `729ae0c` (develop)

## 1. 한눈에 보기

| 항목   | 내용                                                                          |
| ------ | ----------------------------------------------------------------------------- |
| 서비스 | 씀 LOG: 소비 기록·예산·감정 리포트 PWA (모바일 우선, `lg` 이상은 웹 레이아웃) |
| 저장소 | `Side-projectTeam/sseumlog-client`                                            |
| 스택   | Next.js 16.4 (App Router) · React 19.3 · TypeScript · Tailwind v4             |
| 데이터 | TanStack Query · axios · zustand · react-hook-form + zod                      |
| 배포   | Vercel (develop push 시 미리보기 배포)                                        |
| 백엔드 | 별도 저장소의 Spring 서버, 개발 서버 `https://dev-api.sseumlog.com`           |
| 패키지 | **pnpm만 사용** (`preinstall`에서 강제), Node 22 이상                         |

## 2. 로컬 실행

```bash
pnpm install
cp .env.example .env.local   # API_URL 확인
pnpm dev
```

| 환경 변수           | 설명                                                                  |
| ------------------- | --------------------------------------------------------------------- |
| `API_URL`           | 백엔드 주소. 없으면 `/api` 프록시와 카카오 로그인이 동작하지 않음     |
| `NEXT_PUBLIC_GA_ID` | GA4 측정 ID. Vercel **Production에만** 설정 (미리보기·로컬은 비워 둠) |

커밋 전 확인: `pnpm lint && pnpm format:check && pnpm type-check && pnpm build` (CI와 같은 순서)

> ⚠️ 이 Next.js 버전은 예전 API와 다른 부분이 있습니다. 코드를 고치기 전에 `node_modules/next/dist/docs/`의 해당 문서를 먼저 확인하세요 (`AGENTS.md` 참고). `cacheComponents`, `partialPrefetching`, `experimental.useOffline`을 켜 두었습니다.

## 3. 브랜치 · CI · 배포

- **develop**: 작업 브랜치. 최근에는 feature 브랜치 없이 develop에 바로 커밋·push 했습니다.
- **main**: PR로만 반영. **현재 main은 develop보다 34커밋 뒤처져 있습니다.** 마무리 시점에 develop → main PR이 필요합니다.
- **CI** (`.github/workflows/ci.yml`): main·develop push/PR마다 lint → format check → type-check → build, 결과를 Discord로 알림 (`DISCORD_WEBHOOK_URL` 시크릿 없으면 알림만 건너뜀).
- **Vercel**: 프로젝트가 연결되어 있고 develop push가 미리보기 배포로 이어집니다. Production 브랜치·도메인 설정은 Vercel 대시보드에서 확인하세요 (이 문서에서는 확인하지 않음).

## 4. 폴더 구조

```
src/
├── app/
│   ├── (auth)/          로그인, 회원가입, 이메일 찾기, 비밀번호 찾기
│   ├── (main)/          로그인 후 화면 (AuthGuard 적용)
│   │   ├── page.tsx       홈 (예산 카드, 카테고리 선반 = "소비방")
│   │   ├── spending/      소비 목록 / budget(예산 설정) / report(감정 리포트)
│   │   └── my/            마이, 회원정보 수정, 비밀번호 변경, 이메일 연결, 탈퇴, 정책
│   ├── auth/kakao/      카카오 로그인 시작(route.ts)·콜백
│   ├── manifest.ts      PWA 매니페스트
│   └── not-found.tsx
├── components/          공용 UI (bottom-sheet, toast, button), 내비게이션, PWA, 아이콘
├── features/<도메인>/    api.ts(요청) · queries.ts(TanStack 훅) · schemas.ts(zod) · types.ts · store.ts
│                        auth, budget, home, record, report, spending, user
├── hooks/               use-animated-close, use-countdown, use-current-month, use-hydrated
└── lib/
    ├── api/client.ts    axios 인스턴스, 토큰 갱신, 에러 문구 처리 ← 가장 중요
    ├── api/enums.ts     서버 enum ↔ 화면 값 매핑
    ├── compress-image.ts 업로드 전 사진을 1MB 아래로 압축
    └── service-worker.js
```

화면 전용 컴포넌트는 각 라우트의 `_components/`에 둡니다.

## 5. 핵심 동작

### API 호출

- 브라우저는 같은 origin의 `/api/*`로 요청하고, `next.config.ts`의 `rewrites`가 `API_URL`로 넘깁니다. **백엔드에 CORS 설정이 없어서** 이렇게 했습니다.
- 응답 형식은 `{ success, code, message, data }` (`ApiResponse<T>`).
- 에러 문구는 `getApiErrorMessage()`로만 보여줍니다. 서버 메시지가 한글이고 80자 이하일 때만 그대로 쓰고, 그 외(영문·에러 코드·5xx)는 기본 안내 문구로 바꿉니다.
- 쿼리 실패는 `query-client.ts`에서 토스트로 자동 표시합니다. 화면에서 직접 에러를 보여줄 쿼리는 `meta: { errorToast: false }`로 끕니다.

### 인증

- 서버가 토큰을 응답 body로만 주기 때문에 access/refresh 토큰을 **localStorage**(`sseumlog-auth`)에 저장합니다 (`features/auth/store.ts`).
- 로그인 여부는 브라우저에서만 판단합니다. `AuthGuard`가 hydration 후 세션이 없으면 `/login`으로 보냅니다.
- `client.ts` 응답 인터셉터: 토큰을 보낸 요청이 401(·403)이면 refresh 1회(동시 요청이 있어도 한 번만) 후 재요청, 실패하면 로그아웃 → `/login`.
  - `INVALID_REAUTH_PASSWORD`(현재 비밀번호 틀림)는 401이어도 로그아웃하지 않습니다.

### 카카오 로그인

1. `/auth/kakao` → 백엔드 `/oauth2/authorization/kakao`로 **바로** 리다이렉트 (백엔드가 세션 쿠키로 state를 확인해서 프록시를 거치면 안 됨).
2. 백엔드가 `/auth/kakao/callback`으로 돌려보내며 쿼리로 구분합니다.
   - `code` → `/api/auth/kakao/exchange`로 토큰 교환
   - `signupToken` → 처음 가입: 필수 약관 동의 후 가입 완료
   - `reauthKey` → 회원정보 수정 전 카카오 재인증
   - 아무것도 없으면 `message`를 에러로 표시

### 사진 업로드

소비 기록 등록·수정과 프로필 사진은 multipart로 보냅니다. 기록은 `request`(JSON 파트) + `file`(새로 고른 사진만). 보내기 전에 `compress-image.ts`로 1MB 아래로 줄입니다.

### PWA

`manifest.ts` + 최소한의 서비스 워커(설치·활성화만, 캐싱 없음). 모바일 브라우저로 들어오면 홈 화면 설치 안내 시트, 오프라인이면 배너를 보여줍니다.

## 6. 연결된 API

| 도메인      | 엔드포인트                                                                                                                                                                                                                        |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 인증        | `POST /api/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/kakao/exchange`, `/auth/kakao/signup/complete`                                                                                                                    |
| 이메일 인증 | `POST /api/email-auth/send`, `/email-auth/verify`                                                                                                                                                                                 |
| 회원        | `POST /api/users/signup`, `/users/find-email`, `/users/password/reset`                                                                                                                                                            |
| 내 정보     | `GET·PUT·DELETE /api/users/me`, `PUT /users/me/profile-image`, `/users/me/password`, `/users/me/email-link`, `POST /users/me/kakao-link`, `/users/me/reauth/password`, `/users/me/reauth/kakao(/complete)`, `/users/me/feedbacks` |
| 홈          | `GET /api/home/monthly-summary/{year}/{month}`                                                                                                                                                                                    |
| 예산        | `GET·PUT /api/monthly-budgets/{year}/{month}/plan`                                                                                                                                                                                |
| 소비 기록   | `GET·POST /api/expenses`, `GET·PUT·DELETE /api/expenses/{id}`                                                                                                                                                                     |
| 리포트      | `GET /api/expenses/analytics/{year}/{month}`                                                                                                                                                                                      |

## 7. 남은 일 · 임시 처리

### 서버 쪽 확인이 필요한 것

| 내용                                                                                                                           | 위치                           |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------ |
| 토큰 만료·누락에 서버가 401 대신 403을 줘서 **403도 refresh 대상으로 처리 중**. 서버가 401로 바뀌면 403 처리 삭제              | `src/lib/api/client.ts`        |
| 소비 기록의 `unplanned`(계획 외 소비) 필드를 서버가 아직 안 줄 수 있어 optional 처리. 서버 반영 후 필수로 바꾸고 필드명 맞추기 | `src/features/record/api.ts`   |
| **좋아요는 서버 API가 없어 이 기기 localStorage(`sseumlog-likes`)에만 저장.** 다른 기기·재로그인 시 유지 안 됨                 | `src/features/record/likes.ts` |

> 위 서버 동작은 코드 주석에 적힌 작업 당시 상황입니다. 이어받을 때 실제 서버 응답으로 다시 확인하세요.

### 디자인 에셋 · 시안 대기

- 시안 캡처에서 잘라낸 **임시 이미지** 교체: 로그인·인증 화면 이미지, 404 이미지, 홈 프로필 이미지, 소비방 캐릭터, 빈칸 배경 그림
- 카테고리 아이콘 없음: 패션, 뷰티/미용, 기타 (지금은 이름 텍스트로 대체) — `src/features/home/categories.ts`
- 시안 없이 임시로 만든 UI: 소비 기록 삭제 확인 창, 피드백 시트, 마이 화면의 로그아웃 버튼

`grep -rn "TODO" src`로 전체 목록을 볼 수 있습니다.

### 그 외

- develop → main PR 머지 (34커밋 차이)
- 원격에 남은 `feat/*`, `fix/*` 브랜치는 모두 develop에 반영된 것들이라 정리해도 됩니다 (삭제 전 한 번 더 확인)
- 서비스 워커는 캐싱이 없습니다. 오프라인 지원이 필요하면 Serwist 도입 검토

## 8. 작업할 때 알아두면 좋은 것

- 서비스명 표기는 **"씀 LOG"** 로 통일했습니다 (쓸로그 → 픽 LOG → 씀로그 → 씀 LOG 순으로 바뀜).
- 개인정보처리방침·이용약관 본문은 노션 문서 내용을 옮긴 것입니다 (`src/components/auth/terms-body.tsx`, `src/features/auth/terms.ts`). 노션이 바뀌면 같이 수정해야 합니다.
- 카테고리 예산은 퍼센트로만 입력하고 금액은 자동 계산됩니다.
- 시트·다이얼로그 닫힘 애니메이션은 `use-animated-close` 훅을 씁니다. 새 시트도 `components/ui/bottom-sheet.tsx`를 재사용하세요.
- 서버 enum과 화면 값은 `lib/api/enums.ts`에서 매핑합니다. 서버 enum이 바뀌면 여기만 고치면 됩니다.
