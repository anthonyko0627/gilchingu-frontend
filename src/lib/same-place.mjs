/**
 * 같은 곳인지 판단 (저장 중복 확인).
 * 로그인하면 서버가 주소를 행안부 표기로 바꿔 저장해서("경기 안양시 …" → "경기도 안양시 … (관양동)")
 * 글자 그대로 비교하면 같은 곳을 못 알아본다. 좌표도 출입구로 조금 옮겨진다.
 */

/** 시·도 이름, 괄호 안 동 이름, 띄어쓰기를 뺀 주소 */
export function addressKey(p) {
  return String(p?.roadAddress || p?.address || "")
    .replace(/\([^)]*\)/g, "")
    .replace(/^\s*경기(도)?\s+/, "")
    .replace(/\s+/g, "");
}

const NEAR = 0.0001; // 약 10m (백엔드 Endpoint.samePlace 와 같은 값)

export function samePlace(a, b) {
  if (!a || !b) return false;
  const key = addressKey(a);
  if (key && key === addressKey(b)) return true;
  return Math.abs(a.lat - b.lat) < NEAR && Math.abs(a.lng - b.lng) < NEAR;
}

/** 출발지와 도착지가 모두 같은지 */
export const sameTrip = (a, b) => samePlace(a?.origin, b?.origin) && samePlace(a?.destination, b?.destination);
