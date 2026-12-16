/**
 * 출발지·도착지 고르기 판단 로직. 기기 위치는 쓰지 않는다 (출발지는 검색·저장한 장소로).
 * 의존성 없는 순수 함수라 `node --test src/lib/place-picker.test.mjs` 로 시험한다.
 */

/** 예전(기기 위치를 쓰던 때) 최근 경로의 출발지 이름. 이 기록의 좌표는 다시 쓰지 않는다. */
export const LEGACY_CURRENT_LOCATION = "현재 위치";

/** 검색 칸을 눌렀을 때 저장한 장소 목록을 보일지: 저장 장소가 있고, 입력이 비었거나 고른 장소 이름 그대로일 때 */
export function shouldShowSaved({ query, value, savedCount }) {
  if (!savedCount) return false;
  return !query.trim() || (value != null && query === value.name);
}

/** 출발지와 도착지가 둘 다 정해져야 길을 찾는다 */
export function canSearchRoute(origin, destination) {
  return Boolean(origin && destination);
}

/** 최근 경로를 다시 고를 때의 출발지: 옛 "현재 위치" 기록이면 지금 출발지를 그대로 둔다 */
export function originFromRecent(recentOrigin, currentOrigin) {
  return recentOrigin?.name === LEGACY_CURRENT_LOCATION ? currentOrigin : recentOrigin;
}
