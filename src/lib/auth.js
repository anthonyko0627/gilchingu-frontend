/**
 * 로그인 주소. 백엔드 OAuth가 붙으면 .env.local 에
 *   NEXT_PUBLIC_GOOGLE_LOGIN_URL=http://localhost:8080/oauth2/authorization/google
 * 을 넣는다. 비어 있으면 첫 로그인 화면(약관 동의)으로 가서 예시 계정으로 화면을 확인한다.
 */
export const GOOGLE_LOGIN_URL = process.env.NEXT_PUBLIC_GOOGLE_LOGIN_URL || "/signup";

/** 로그인 API 전 화면 확인용 예시 계정 */
export const DEMO_SESSION = { name: "홍길동", email: "example@gmail.com", role: "MEMBER", demo: true };
