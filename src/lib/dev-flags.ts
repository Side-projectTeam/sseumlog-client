/**
 * 로컬 개발에서 로그인 없이 화면을 둘러볼 수 있게 로그인 화면으로 보내지 않는다.
 * `.env.local`에 NEXT_PUBLIC_DISABLE_AUTH_REDIRECT=true를 넣고 `pnpm dev`일 때만 켜진다. 배포 빌드에서는 항상 false.
 */
export const DISABLE_AUTH_REDIRECT =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_DISABLE_AUTH_REDIRECT === "true";
