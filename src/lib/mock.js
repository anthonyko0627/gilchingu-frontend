/**
 * 백엔드 없이 화면을 확인할 때 쓰는 가짜 데이터 (안양시 평촌 일대).
 * 실제 서버 응답(RouteSearchResponse)과 같은 모양이다.
 */
/** 장소 검색 결과를 가까운 순으로 정렬하고, 출발지가 없을 때 지도를 보여줄 기준점 (안양시청). 사용자 위치가 아니다. */
export const SEARCH_CENTER = { lat: 37.3943, lng: 126.9568 };

export const mockPlaces = [
  { id: "1", name: "평촌중앙공원", category: "공원", roadAddress: "경기 안양시 동안구 평촌대로 지하 223", lat: 37.3895, lng: 126.9622, distanceM: 700 },
  { id: "2", name: "안양역 1호선", category: "지하철역", roadAddress: "경기 안양시 만안구 만안로 244", lat: 37.4016, lng: 126.9227, distanceM: 3100 },
  { id: "3", name: "안양시청", category: "시청", roadAddress: "경기 안양시 동안구 시민대로 235", lat: 37.3943, lng: 126.9568, distanceM: 600 },
  { id: "4", name: "한림대학교성심병원", category: "종합병원", roadAddress: "경기 안양시 동안구 관평로170번길 22", lat: 37.3916, lng: 126.9624, distanceM: 900 },
  { id: "5", name: "안양중앙시장", category: "전통시장", roadAddress: "경기 안양시 만안구 장내로149번길 25", lat: 37.3986, lng: 126.9215, distanceM: 3300 },
];

function path(from, to, bend) {
  return [
    [from.lat, from.lng],
    [from.lat, bend],
    [to.lat, bend],
    [to.lat, to.lng],
  ];
}

export function mockRoutes({ origin, destination, condition }) {
  const max = condition?.maxSlopeLevel ?? 3;
  const steep = {
    id: "r2", label: "가장 짧은 길", recommended: false, meetsCondition: max >= 4,
    distanceM: 830, durationMin: 11, maxSlopeLevel: 4, stairsCount: 0,
    warnings: max >= 4 ? [] : [`4단계 경사 포함 · 내 조건(${max}단계) 초과`],
    sections: [
      { level: 1, distanceM: 300, estimated: false },
      { level: 2, distanceM: 120, estimated: true },
      { level: 4, distanceM: 210, estimated: false },
      { level: 1, distanceM: 200, estimated: true },
    ],
    path: path(origin, destination, (origin.lng + destination.lng) / 2 - 0.002),
    steps: [
      { description: "시민대로 보도를 따라 직진", distanceM: 300, facility: "11" },
      { description: "오른쪽 골목으로 오르막", distanceM: 330, facility: "11" },
      { description: "도착지 방향으로 직진", distanceM: 200, facility: "11" },
    ],
  };
  const gentle = {
    id: "r1", label: "조건에 맞는 길", recommended: true, meetsCondition: true,
    distanceM: 1300, durationMin: 18, maxSlopeLevel: 2, stairsCount: 0, warnings: [],
    sections: [
      { level: 1, distanceM: 450, estimated: false },
      { level: 2, distanceM: 300, estimated: true },
      { level: 1, distanceM: 550, estimated: false },
    ],
    path: path(origin, destination, Math.max(origin.lng, destination.lng) + 0.004),
    steps: [
      { description: "시민대로 보도를 따라 직진", distanceM: 450, facility: "11" },
      { description: "왼쪽 보도로 완만한 오르막", distanceM: 300, facility: "11" },
      { description: "○○ 지하보도 엘리베이터 이용 (11/28 기준 이용 가능)", distanceM: 40, facility: "14" },
      { description: "평촌중앙공원 방향으로 직진 후 도착", distanceM: 510, facility: "11" },
    ],
  };
  if (max <= 1) {
    return { noMatchingRoute: true, routes: [{ ...steep, warnings: [`4단계 경사 포함 · 내 조건(${max}단계) 초과`], meetsCondition: false }, { ...gentle, label: "다른 길 (조건 초과)", recommended: false, meetsCondition: false, warnings: [`2단계 경사 포함 · 내 조건(${max}단계) 초과`] }] };
  }
  return max >= 4
    ? { noMatchingRoute: false, routes: [{ ...steep, label: "조건에 맞는 길", recommended: true }, { ...gentle, label: "다른 길", recommended: false }] }
    : { noMatchingRoute: false, routes: [gentle, steep] };
}

/** 이동장벽 가짜 데이터 (barrier 테이블과 같은 모양). 서버 API가 생기면 GET /api/barriers 로 바꾼다. */
export const mockBarriers = [
  { id: 1, type: "ELEVATOR", placeName: "평촌역 1번 출구 엘리베이터", lat: 37.3943, lng: 126.9637, detail: "지상 ↔ 대합실", available: true, source: "PUBLIC_DATA", updatedAt: "2026-11-20T09:00:00" },
  { id: 2, type: "ELEVATOR", placeName: "범계역 4번 출구 엘리베이터", lat: 37.3898, lng: 126.9507, detail: "점검 중 (12/08까지)", available: false, source: "REPORT", updatedAt: "2026-12-02T15:10:00" },
  { id: 3, type: "ELEVATOR", placeName: "평촌중앙공원 지하보도 엘리베이터", lat: 37.3901, lng: 126.9615, detail: "지하보도 양쪽 출입구", available: true, source: "PUBLIC_DATA", updatedAt: "2026-11-28T10:00:00" },
  { id: 4, type: "STAIRS", placeName: "안양시청 후문 계단", lat: 37.3949, lng: 126.9575, detail: "계단 14칸, 옆 경사로 없음", available: true, source: "PUBLIC_DATA", updatedAt: "2026-11-20T09:00:00" },
  { id: 5, type: "STAIRS", placeName: "안양역 2번 출구 계단", lat: 37.4012, lng: 126.9232, detail: "계단 32칸, 엘리베이터는 1번 출구", available: true, source: "PUBLIC_DATA", updatedAt: "2026-11-20T09:00:00" },
  { id: 6, type: "CURB", placeName: "관평로170번길 횡단보도", lat: 37.3912, lng: 126.9619, detail: "보도 턱 약 6cm", available: true, source: "REPORT", updatedAt: "2026-12-01T18:30:00" },
  { id: 7, type: "CURB", placeName: "안양중앙시장 남문 앞", lat: 37.3981, lng: 126.9219, detail: "보도 턱 약 8cm, 노점 때문에 보도 폭 좁음", available: true, source: "REPORT", updatedAt: "2026-11-25T11:00:00" },
  { id: 8, type: "CONSTRUCTION", placeName: "시민대로 보도 공사", lat: 37.3935, lng: 126.9545, detail: "보도 한쪽 통행 막힘 (12/15까지)", available: false, source: "PUBLIC_DATA", updatedAt: "2026-12-03T08:00:00" },
];

/** 관리자 화면 예시 제보 (제보 API가 생기기 전 화면 확인용) */
export const SAMPLE_REPORTS = [
  { id: "s27", no: 27, type: "ELEVATOR_BROKEN", placeName: "평촌역 3번 출구", content: "3번 출구 엘리베이터가 점검 중이라 멈춰 있어요.", hasPhoto: true, status: "CHECKING", createdAt: "2026-12-02T10:14:00+09:00", reporter: "gilchingu01" },
  { id: "s26", no: 26, type: "CURB", placeName: "범계 로데오거리 상가 앞", content: "상가 앞 보도 공사로 턱이 생겼어요.", hasPhoto: true, status: "APPLIED", adminMemo: "단차 약 7cm로 확인해서 등록했어요. 단차 피하기를 켜면 이 길을 돌아가요.", createdAt: "2026-12-01T18:02:00+09:00", reporter: "gilchingu07" },
  { id: "s25", no: 25, type: "STEEP", placeName: "평촌중학교 뒷길", content: "학교 뒷길 오르막이 너무 가팔라요.", hasPhoto: false, status: "RECEIVED", createdAt: "2026-11-30T08:41:00+09:00", reporter: "gilchingu12" },
  { id: "s24", no: 24, type: "CONSTRUCTION", placeName: "시민대로 보도", content: "보도블록 교체 공사로 통행이 안 돼요.", hasPhoto: true, status: "RECEIVED", createdAt: "2026-11-29T13:20:00+09:00", reporter: "gilchingu03" },
  { id: "s23", no: 23, type: "ETC", placeName: "안양역 광장", content: "길에 자전거가 많이 세워져 있어요.", hasPhoto: false, status: "REJECTED", adminMemo: "현장을 확인했는데 휠체어가 지나갈 폭(1.2m 이상)이 남아 있어서 장벽으로 등록하지 않았어요.", createdAt: "2026-11-28T19:55:00+09:00", reporter: "gilchingu09" },
  { id: "s22", no: 22, type: "STAIRS", placeName: "평촌중앙공원 북쪽 입구", content: "공원 북쪽 입구에 계단만 있어요.", hasPhoto: true, status: "APPLIED", createdAt: "2026-11-27T11:03:00+09:00", reporter: "gilchingu05" },
];
