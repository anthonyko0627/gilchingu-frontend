import { mockPlaces, mockRoutes } from "@/lib/mock";
import { SLOPE_LEVELS } from "@/lib/slope";
import { isOffline } from "@/lib/network";
import { getAccessToken, signOut } from "@/lib/store";

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
/** 백엔드 없이 화면만 볼 때: .env.local 에 NEXT_PUBLIC_USE_MOCK=true */
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

export class ApiError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const OFFLINE_MESSAGE = "인터넷이 끊겨 있어요. 연결되면 자동으로 다시 찾아요.";

/** 인터넷이 끊겨 있으면 서버에 보내지 않고 바로 알린다 (가짜 데이터 모드에서도 같은 화면이 보이게) */
function checkOnline() {
  if (isOffline()) throw new ApiError("OFFLINE", OFFLINE_MESSAGE);
}

async function request(path, options, retried = false) {
  checkOnline();
  let res;
  // 사진처럼 FormData 를 보낼 때는 브라우저가 Content-Type(multipart 경계값 포함)을 정하게 둔다
  const isForm = typeof FormData !== "undefined" && options?.body instanceof FormData;
  const token = getAccessToken();
  try {
    res = await fetch(`${BASE}${path}`, {
      ...options,
      headers: {
        ...(isForm ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options?.headers || {}),
      },
    });
  } catch {
    throw new ApiError("NETWORK", "서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.");
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    if (token) {
      signOut(); // 토큰이 만료됐거나 잘못됨 (서버를 다시 켠 경우 등) → 다시 로그인하게 한다
      // 누구나 볼 수 있는 API(장벽 목록·경로 검색 등)는 토큰 없이 한 번 더 시도한다
      if (!retried) return request(path, options, true);
    }
    throw new ApiError(data?.code || "UNAUTHORIZED", data?.message || "로그인이 필요해요.");
  }
  if (res.status === 403) throw new ApiError("FORBIDDEN", data?.message || "볼 수 있는 권한이 없어요.");
  if (!res.ok) {
    throw new ApiError(data?.code || "SERVER_ERROR", data?.message || "잠시 후 다시 시도해 주세요.");
  }
  return data;
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** 장소 검색 (카카오 로컬 API, 서버가 대신 호출) */
export async function searchPlaces(query, near) {
  if (USE_MOCK) {
    checkOnline();
    await wait(250);
    return mockPlaces.filter((p) => p.name.includes(query.trim()) || p.roadAddress.includes(query.trim()));
  }
  const params = new URLSearchParams({ query });
  if (near) {
    params.set("lat", near.lat);
    params.set("lng", near.lng);
  }
  return request(`/api/places/search?${params}`);
}

/** 조건에 맞는 경로 검색 */
export async function searchRoutes(body) {
  if (USE_MOCK) {
    checkOnline();
    await wait(600);
    return mockRoutes(body);
  }
  return request("/api/routes", { method: "POST", body: JSON.stringify(body) });
}

const pct = (v) => String(Number(v));

/**
 * 경사 5단계 기준표. 서버 값({ level, name, minPercent, maxPercent, color, description })을
 * 화면에서 쓰는 모양(SLOPE_LEVELS)에 맞춰 합친다. 서버에 못 붙으면 기본값을 쓴다.
 */
export async function getSlopeLevels() {
  if (USE_MOCK) return SLOPE_LEVELS;
  try {
    const rows = await request("/api/slope-levels");
    return SLOPE_LEVELS.map((base) => {
      const row = rows.find((r) => r.level === base.level);
      if (!row) return base;
      const range = row.maxPercent == null ? `${pct(row.minPercent)}% 이상` : `${pct(row.minPercent)} ~ ${pct(row.maxPercent)}%`;
      return { ...base, name: row.name || base.name, range, description: row.description || base.description };
    });
  } catch {
    return SLOPE_LEVELS;
  }
}

/**
 * 이동장벽 목록 (GET /api/barriers). 가짜 데이터 모드에서도 예시 데이터 대신 실제 데이터를 쓴다:
 * 운영 서버의 목록을 Next 개발 서버가 대신 받아 온다 (next.config.mjs 의 /real-api, 브라우저 CORS를 피하려고).
 */
export async function getBarriers() {
  if (USE_MOCK) {
    if (isOffline()) throw new ApiError("OFFLINE", OFFLINE_MESSAGE);
    let res;
    try {
      res = await fetch("/real-api/barriers");
    } catch {
      throw new ApiError("NETWORK", "서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.");
    }
    if (!res.ok) throw new ApiError("HTTP", `이동장벽 정보를 불러오지 못했어요 (${res.status})`);
    const body = await res.json();
    return body?.data ?? body;
  }
  return request("/api/barriers");
}

/*
 * ------------------------------------------------------------------
 * 아래는 백엔드(gilchingu-backend)에 이미 있는 API를 부르는 함수예요. 주소·모양은 docs/api-contract.md 참고.
 * 지금 화면은 lib/store.js(이 기기 저장)를 쓰고, 연결할 때 store.js 의 각 함수 안에서 이 함수를 부르면 돼요.
 * 로그인 뒤에는 요청마다 Authorization: Bearer <accessToken> 이 자동으로 붙어요.
 * ------------------------------------------------------------------
 */

const json = (body) => JSON.stringify(body);
/** 화면의 장소 모양 → 백엔드 EndpointDto { name, roadAddress, lat, lng } */
export const toEndpoint = (p) => ({ name: p.name, roadAddress: p.roadAddress || p.address || "", lat: p.lat, lng: p.lng });

// ----- 로그인 -----
/**
 * 구글 로그인 (Google 로그인 버튼이 준 ID 토큰).
 * 응답 { signupRequired, accessToken, expiresIn, member, profile } — signupRequired 면 약관 동의 후 agreeTerms=true 로 다시 보낸다.
 */
/** notify: 가입할 때 고른 알림 수신 동의 (처음 가입하는 요청에만 쓰인다) */
export const loginWithGoogle = (idToken, agreeTerms = false, notify) =>
  request("/api/auth/google", { method: "POST", body: json({ idToken, agreeTerms, notify }) });
/** 개발용 로그인 (백엔드 DEV_LOGIN=true 일 때만) */
export const devLogin = (email, name) => request("/api/auth/dev-login", { method: "POST", body: json({ email, name }) });

// ----- 내 정보·설정·이동 조건 -----
export const getMe = () => request("/api/me");
/** 회원 탈퇴 (204). 저장 데이터·사진이 지워지고, 반영된 제보는 제보자 정보만 지운 채 남는다 */
export const deleteMe = () => request("/api/me", { method: "DELETE" });
/** 보낸 값만 바뀐다: { fontSize, notify, mobility } */
export const updateSettingsApi = (patch) => request("/api/me/settings", { method: "PATCH", body: json(patch) });
export const getConditionApi = () => request("/api/me/condition");
export const saveConditionApi = (c) => request("/api/me/condition", { method: "PUT", body: json(c) });
/** 첫 로그인 뒤 이 기기 데이터를 계정으로 옮기기 */
export const importDeviceData = (state) =>
  request("/api/me/import", {
    method: "POST",
    body: json({
      condition: state.condition,
      mobility: state.mobility,
      settings: { fontSize: state.settings.fontSize, notify: state.settings.notify },
      // 별칭이 장소명과 같으면 자동으로 붙은 것이라 보내지 않는다 (카카오 장소명은 서버에 저장 불가)
      savedPlaces: state.savedPlaces.map((p) => ({ alias: p.alias && p.alias !== p.name ? p.alias : undefined, name: p.name, roadAddress: p.roadAddress, address: p.address, lat: p.lat, lng: p.lng })),
      savedRoutes: state.savedRoutes.map((r) => ({
        name: r.name && r.name !== `${r.origin.name} → ${r.destination.name}`.slice(0, 30) ? r.name : undefined,
        origin: toEndpoint(r.origin), destination: toEndpoint(r.destination),
        maxSlopeLevel: r.maxSlopeLevel, distanceM: r.distanceM, durationMin: r.durationMin,
      })),
      recentRoutes: state.recentRoutes.map((r) => ({ origin: toEndpoint(r.origin), destination: toEndpoint(r.destination) })),
    }),
  });

// ----- 저장 장소 -----
export const getSavedPlaces = () => request("/api/me/places");
export const createSavedPlace = (place, alias) =>
  request("/api/me/places", { method: "POST", body: json({ alias, name: place.name, roadAddress: place.roadAddress, address: place.address, lat: place.lat, lng: place.lng }) });
export const renameSavedPlace = (id, alias) => request(`/api/me/places/${id}`, { method: "PATCH", body: json({ alias }) });
export const deleteSavedPlace = (id) => request(`/api/me/places/${id}`, { method: "DELETE" });

// ----- 저장 경로 -----
export const getSavedRoutes = () => request("/api/me/routes");
export const createSavedRoute = ({ name, origin, destination, route }) =>
  request("/api/me/routes", {
    method: "POST",
    body: json({ name, origin: toEndpoint(origin), destination: toEndpoint(destination), maxSlopeLevel: route.maxSlopeLevel, distanceM: route.distanceM, durationMin: route.durationMin }),
  });
export const renameSavedRoute = (id, name) => request(`/api/me/routes/${id}`, { method: "PATCH", body: json({ name }) });
export const deleteSavedRoute = (id) => request(`/api/me/routes/${id}`, { method: "DELETE" });

// ----- 최근 경로 -----
export const getRecentRoutes = () => request("/api/me/recent-routes");
export const createRecentRoute = (origin, destination) =>
  request("/api/me/recent-routes", { method: "POST", body: json({ origin: toEndpoint(origin), destination: toEndpoint(destination) }) });
export const deleteRecentRouteApi = (id) => request(`/api/me/recent-routes/${id}`, { method: "DELETE" });
export const clearRecentRoutesApi = () => request("/api/me/recent-routes", { method: "DELETE" });

// ----- 제보 -----
/** 제보 보내기. 사진이 있으면 multipart (report = JSON, photo = 이미지), 없으면 JSON */
export async function createReport({ type, placeName, lat, lng, content, photo }) {
  const report = { type, placeName, lat, lng, content };
  if (!photo) return request("/api/reports", { method: "POST", body: json(report) });
  const form = new FormData();
  form.append("report", new Blob([json(report)], { type: "application/json" }));
  form.append("photo", photo instanceof Blob ? photo : await (await fetch(photo)).blob(), "photo.jpg");
  return request("/api/reports", { method: "POST", body: form });
}
export const getMyReports = () => request("/api/me/reports");
/**
 * 제보 사진. 로그인 토큰이 있어야 받을 수 있어서 <img src> 에 주소를 바로 못 넣는다.
 * 받아서 화면용 주소(blob URL)로 돌려준다. 다 쓰면 URL.revokeObjectURL 로 지운다.
 */
export async function getReportPhotoUrl(id) {
  checkOnline();
  const token = getAccessToken();
  const res = await fetch(`${BASE}/api/reports/${id}/photo`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new ApiError("PHOTO_NOT_FOUND", "사진을 불러오지 못했어요.");
  return URL.createObjectURL(await res.blob());
}

// ----- 관리자 -----
/** 응답 한 건: { report: {…내 제보와 같은 모양}, memberId, reporterName, reporterEmail, handlerId, handlerName, barrierId, verifiedSlopeId } */
export const getAdminReports = (status) => request(`/api/admin/reports${status && status !== "ALL" ? `?status=${status}` : ""}`);
/**
 * 제보 처리: { status, memo, barrier?: { type, placeName, detail, available }, slopePercent? }
 * APPLIED 일 때 경사(STEEP) 제보는 slopePercent(현장에서 잰 경사도 %) 필수, 그 밖은 이동장벽으로 등록된다.
 */
export const handleReport = (id, body) => request(`/api/admin/reports/${id}`, { method: "PATCH", body: json(body) });
/**
 * OpenStreetMap 계단·엘리베이터·턱 다시 가져오기 (관리자). 예전 OSM 데이터는 지우고 안양시 경계 안만 새로 넣는다.
 * 응답: { stairs, elevators, curbs, deletedBefore }. OSM 서버가 느려서 30초~1분 걸린다.
 */
export const importOsmBarriers = () => request("/api/admin/barriers/import-osm", { method: "POST" });
