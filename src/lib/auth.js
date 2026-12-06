/**
 * 로그인 설정 (.env.local)
 *   NEXT_PUBLIC_GOOGLE_CLIENT_ID  구글 클라우드 콘솔 > OAuth 클라이언트 ID (웹). 백엔드 GOOGLE_CLIENT_ID 와 같은 값.
 *                                 있으면 Google 로그인 버튼 → ID 토큰 → POST /api/auth/google
 *                                 없으면 약관 동의 화면으로 가서 예시 계정으로 화면만 확인한다.
 *   NEXT_PUBLIC_DEV_LOGIN=true    백엔드 DEV_LOGIN=true 일 때 이메일만으로 로그인하는 개발용 칸을 보여준다.
 */
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
export const DEV_LOGIN = process.env.NEXT_PUBLIC_DEV_LOGIN === "true";
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

/** 실제 서버 로그인을 쓰는지 (아니면 예시 계정) */
export const REAL_AUTH = !!GOOGLE_CLIENT_ID || DEV_LOGIN;

/** 로그인 API 없이 화면을 확인하는 예시 계정 */
export const DEMO_SESSION = { name: "홍길동", email: "example@gmail.com", role: "MEMBER", demo: true };

/** 처음 온 사람: 구글 ID 토큰과 프로필을 약관 동의 화면까지 잠깐 들고 간다 (탭을 닫으면 사라짐) */
const PENDING_KEY = "gilchingu:pending-signup";

export function savePendingSignup(pending) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
  } catch {
    // 저장이 막혀 있으면 약관 동의 화면에서 다시 로그인하라고 안내한다
  }
}

export function readPendingSignup() {
  try {
    return JSON.parse(sessionStorage.getItem(PENDING_KEY) || "null");
  } catch {
    return null;
  }
}

export function clearPendingSignup() {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // 무시
  }
}
