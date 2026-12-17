/**
 * 지금 보고 있는 길 찾기 (출발지·도착지·조건·결과). 다른 메뉴에 다녀오거나 새로고침해도 이어서 보여준다.
 * 이 탭에만 남기고(sessionStorage) 탭을 닫으면 사라진다. 주소창에는 넣지 않는다 (장소가 서버 기록에 남지 않게).
 */
const KEY = "gilchingu:trip";
/** 이 시간이 지난 결과는 다시 찾는다 (엘리베이터 고장·공사가 바뀌었을 수 있음) */
export const RESULT_MAX_AGE_MS = 30 * 60 * 1000;

const storage = () => (typeof window === "undefined" ? null : window.sessionStorage);

export function writeTrip(trip) {
  try {
    if (!trip.origin && !trip.destination) storage()?.removeItem(KEY);
    else storage()?.setItem(KEY, JSON.stringify(trip));
  } catch {
    // 저장 공간이 막혀 있으면 이어 보기만 안 될 뿐 길 찾기는 그대로 된다
  }
}

export function clearTrip() {
  try {
    storage()?.removeItem(KEY);
  } catch {
    // 위와 같음
  }
}

export function readTrip() {
  try {
    return JSON.parse(storage()?.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * 저장해 둔 길 찾기에서 무엇을 이어 쓸지 정한다.
 * - 그 사이 마이페이지에서 이동 조건을 바꿨으면 새 조건으로 다시 찾는다 (condition: null)
 * - 결과가 오래됐으면 출발지·도착지만 이어 쓰고 다시 찾는다 (data: null)
 */
export function resumeTrip(trip, storedCondition, now = Date.now()) {
  if (!trip || (!trip.origin && !trip.destination)) return null;
  const keepCondition = !!trip.condition && same(trip.storedCondition, storedCondition);
  const fresh = keepCondition && trip.data?.routes?.length && now - trip.foundAt < RESULT_MAX_AGE_MS;
  return {
    origin: trip.origin ?? null,
    destination: trip.destination ?? null,
    condition: keepCondition ? trip.condition : null,
    data: fresh ? trip.data : null,
    foundAt: fresh ? trip.foundAt : null,
    selectedId: fresh ? trip.selectedId : null,
  };
}
