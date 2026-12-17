"use client";

import { useSyncExternalStore } from "react";
import { keepSame } from "@/lib/keep-same.mjs";
import { samePlace, sameTrip } from "@/lib/same-place.mjs";
import { clearTrip } from "@/lib/trip.mjs";

/**
 * 이 기기에 저장하는 사용자 데이터 (localStorage).
 * 백엔드에 로그인·저장·제보 API가 생기면 이 파일의 함수 안쪽만 서버 호출로 바꾸면 된다.
 * 모양은 DB 테이블(saved_place, saved_route, recent_route, move_condition, report, member)과 맞췄다.
 */
const KEY = "gilchingu:v1";
const RECENT_MAX = 20; // 최근 경로는 20개까지만 (명세)

export const DEFAULT_CONDITION = { maxSlopeLevel: 3, avoidStairs: true, avoidCurb: true, preferElevator: true };

const INITIAL = {
  onboarded: false,
  mobility: null, // WHEELCHAIR | STROLLER | SENIOR | ETC
  condition: DEFAULT_CONDITION,
  settings: { fontSize: "NORMAL", notify: true }, // fontSize: NORMAL | LARGE | XLARGE
  savedPlaces: [],
  savedRoutes: [],
  recentRoutes: [],
  reports: [],
  termsAcceptedAt: null, // 첫 로그인 약관 동의 시각
  // 로그인한 계정 { name, email, role: MEMBER | ADMIN, accessToken, expiresAt, demo }.
  // demo=true 는 로그인 API 없이 화면을 확인하는 예시 계정 (accessToken 없음)
  session: null,
  notice: null, // 화면 아래 안내 { message, kind, at } (저장하지 않음)
};

let state = INITIAL;
let loaded = false;
const listeners = new Set();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      // 다른 탭이 저장해서 다시 읽을 때, 안 바뀐 항목까지 새 값이 되면 탭끼리 길 찾기를 끝없이 되풀이한다
      state = keepSame(state, {
        ...INITIAL,
        ...saved,
        condition: { ...DEFAULT_CONDITION, ...saved.condition },
        settings: { ...INITIAL.settings, ...saved.settings },
      });
    }
  } catch {
    state = INITIAL;
  }
}

/** 저장에 성공하면 true. 저장 공간이 막혀 있거나 꽉 차도 화면은 계속 동작한다. */
function persist() {
  try {
    // 안내 문구(notice)는 저장하지 않는다
    const { notice, ...saved } = state;
    window.localStorage.setItem(KEY, JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}

function set(updater) {
  load();
  state = { ...state, ...keepSame(state, updater(state)) };
  persist();
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  const onStorage = (e) => {
    if (e.key !== KEY) return;
    loaded = false;
    load();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  load();
  return state;
}

const getServerSnapshot = () => INITIAL;

/** 컴포넌트에서 저장 데이터 읽기. 서버 렌더링 때는 초기값, 브라우저에서 실제 값으로 바뀐다. */
export function useStore(selector = (s) => s) {
  return selector(useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot));
}

/** 브라우저에서 저장 데이터를 다 읽었는지 (서버 렌더링 중이면 false) */
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// ---------- 서버 연결 ----------
//
// 실제 계정으로 로그인했으면(토큰 있음) 서버에 저장하고, 아니면 이 기기에만 저장한다.
// 화면에는 바로 반영하고(낙관적 갱신), 서버가 실패하면 되돌리고 안내 문구(notice)를 띄운다.

/** 지금 서버에 저장하는지 (예시 계정·로그아웃이면 false) */
export function isServerMode() {
  return !!getAccessToken();
}

const isTempId = (id) => typeof id === "string"; // 서버가 주기 전 이 기기에서 만든 번호

/** 화면 아래에 잠깐 띄우는 안내 (저장 실패 등) */
export function notify(message, kind = "error") {
  set(() => ({ notice: { message, kind, at: Date.now() } }));
}

export function clearNotice() {
  set(() => ({ notice: null }));
}

const failMessage = (e, fallback) => (e?.code === "OFFLINE" ? "인터넷이 끊겨 있어서 서버에 저장하지 못했어요." : e?.message || fallback);

/** 서버를 부르고, 실패하면 rollback 을 돌린 뒤 안내한다 */
async function syncCall(call, { rollback, onSuccess, fallback = "서버에 저장하지 못했어요. 잠시 후 다시 시도해 주세요." } = {}) {
  if (!isServerMode()) return;
  try {
    const res = await call(await api());
    onSuccess?.(res);
    return res;
  } catch (e) {
    rollback?.();
    if (e?.code !== "LOGIN_REQUIRED" && e?.code !== "UNAUTHORIZED") notify(failMessage(e, fallback));
    return undefined;
  }
}

// api.js 도 이 파일을 불러서(토큰), 서로 부르는 순환을 피하려고 쓸 때 불러온다
const api = () => import("@/lib/api");

/** 서버 응답(MeResponse) → 화면 상태 */
function fromMe(me) {
  return {
    mobility: me.mobility,
    condition: { ...DEFAULT_CONDITION, ...me.condition },
    settings: { fontSize: me.settings?.fontSize || "NORMAL", notify: !!me.settings?.notify },
  };
}

/**
 * 로그인한 계정의 데이터를 서버에서 모두 받아 이 기기 상태를 바꾼다.
 * 로그인 직후, 그리고 앱을 열 때마다 한 번 부른다.
 */
export async function syncFromServer() {
  if (!isServerMode()) return;
  try {
    const a = await api();
    const [me, savedPlaces, savedRoutes, recentRoutes, reports] = await Promise.all([
      a.getMe(), a.getSavedPlaces(), a.getSavedRoutes(), a.getRecentRoutes(), a.getMyReports(),
    ]);
    set((s) => ({
      ...fromMe(me),
      session: s.session ? { ...s.session, name: me.name, email: me.email, role: me.role } : s.session,
      // 서버에 이동 방식이 있으면 온보딩은 끝난 것으로 본다
      onboarded: s.onboarded || !!me.mobility,
      savedPlaces,
      // 서버는 경사 구간(sections)을 저장하지 않아서, 이 기기에 있던 값이 있으면 붙여 둔다
      savedRoutes: savedRoutes.map((r) => ({ ...r, sections: s.savedRoutes.find((x) => x.id === r.id)?.sections })),
      recentRoutes,
      reports,
    }));
  } catch (e) {
    if (e?.code !== "LOGIN_REQUIRED" && e?.code !== "UNAUTHORIZED") notify(failMessage(e, "계정 정보를 불러오지 못했어요."));
  }
}

// ---------- 온보딩·이동 조건·설정 ----------

export function completeOnboarding({ mobility, condition }) {
  const next = { ...DEFAULT_CONDITION, ...condition };
  set(() => ({ onboarded: true, mobility, condition: next }));
  syncCall((a) => Promise.all([a.saveConditionApi(next), mobility ? a.updateSettingsApi({ mobility }) : null]));
}

export function skipOnboarding() {
  set(() => ({ onboarded: true }));
}

export function saveCondition(condition) {
  const prev = (load(), state).condition;
  const next = { ...DEFAULT_CONDITION, ...condition };
  set(() => ({ condition: next }));
  syncCall((a) => a.saveConditionApi(next), { rollback: () => set(() => ({ condition: prev })) });
}

/** patch: { fontSize, notify } */
export function updateSettings(patch) {
  const prev = (load(), state).settings;
  set((s) => ({ settings: { ...s.settings, ...patch } }));
  const body = {};
  if ("fontSize" in patch) body.fontSize = patch.fontSize;
  if ("notify" in patch) body.notify = patch.notify;
  if (Object.keys(body).length) {
    syncCall((a) => a.updateSettingsApi(body), { rollback: () => set(() => ({ settings: prev })) });
  }
}

/** 첫 로그인 약관 동의. 선택 약관(알림)은 알림 설정에 그대로 반영한다. */
export function acceptTerms({ notify: notifyOn }) {
  set((s) => ({ termsAcceptedAt: new Date().toISOString(), settings: { ...s.settings, notify: notifyOn } }));
}

// ---------- 저장 장소 ----------

/** 같은 주소는 한 번만 저장 (DB uk_saved_place_address). 반환: "saved" | "duplicate" */
export function savePlace(place, alias) {
  load();
  if (isPlaceSaved(state.savedPlaces, place)) return "duplicate";
  const item = {
    id: newId(),
    alias: (alias || place.name).slice(0, 30),
    name: place.name,
    roadAddress: place.roadAddress || place.address || "",
    lat: place.lat,
    lng: place.lng,
    createdAt: new Date().toISOString(),
  };
  set((s) => ({ savedPlaces: [item, ...s.savedPlaces] }));
  // 서버에는 사용자가 직접 정한 별칭만 보낸다. 카카오 장소명은 서버 DB 에 저장할 수 없어서
  // 서버가 행안부 건물명·도로명주소로 별칭을 정한다.
  syncCall((a) => a.createSavedPlace(place, alias ? alias.slice(0, 30) : undefined), {
    onSuccess: (saved) => set((s) => ({ savedPlaces: s.savedPlaces.map((p) => (p.id === item.id ? saved : p)) })),
    rollback: () => set((s) => ({ savedPlaces: s.savedPlaces.filter((p) => p.id !== item.id) })),
  });
  return "saved";
}

export function isPlaceSaved(savedPlaces, place) {
  return savedPlaces.some((p) => samePlace(p, place));
}

export function renamePlace(id, alias) {
  const prev = (load(), state).savedPlaces;
  set((s) => ({ savedPlaces: s.savedPlaces.map((p) => (p.id === id ? { ...p, alias: alias.slice(0, 30) } : p)) }));
  if (!isTempId(id)) syncCall((a) => a.renameSavedPlace(id, alias.slice(0, 30)), { rollback: () => set(() => ({ savedPlaces: prev })) });
}

export function deletePlace(id) {
  const prev = (load(), state).savedPlaces;
  set((s) => ({ savedPlaces: s.savedPlaces.filter((p) => p.id !== id) }));
  if (!isTempId(id)) syncCall((a) => a.deleteSavedPlace(id), { rollback: () => set(() => ({ savedPlaces: prev })) });
}

// ---------- 저장 경로 ----------

const pick = (p) => ({ name: p.name, roadAddress: p.roadAddress || p.address || "", lat: p.lat, lng: p.lng });

/**
 * 같은 출발지·도착지는 한 번만 저장한다. 저장한 경로는 열 때마다 길을 다시 찾으므로 여러 개 있어도 결과가 같다.
 * 반환: "saved" | "duplicate"
 */
export function saveRoute({ origin, destination, route, name }) {
  load();
  if (isRouteSaved(state.savedRoutes, origin, destination)) return "duplicate";
  const item = {
    id: newId(),
    name: (name || `${origin.name} → ${destination.name}`).slice(0, 30),
    origin: pick(origin),
    destination: pick(destination),
    maxSlopeLevel: route.maxSlopeLevel,
    distanceM: route.distanceM,
    durationMin: route.durationMin,
    sections: route.sections,
    createdAt: new Date().toISOString(),
  };
  set((s) => ({ savedRoutes: [item, ...s.savedRoutes] }));
  // 이름은 사용자가 정했을 때만 보낸다 (기본 이름은 서버가 행안부 건물명·주소로 만든다)
  syncCall((a) => a.createSavedRoute({ name: name ? name.slice(0, 30) : undefined, origin, destination, route }), {
    onSuccess: (saved) =>
      set((s) => ({ savedRoutes: s.savedRoutes.map((r) => (r.id === item.id ? { ...saved, sections: item.sections } : r)) })),
    rollback: () => set((s) => ({ savedRoutes: s.savedRoutes.filter((r) => r.id !== item.id) })),
  });
  return "saved";
}

export function isRouteSaved(savedRoutes, origin, destination) {
  return savedRoutes.some((r) => sameTrip(r, { origin, destination }));
}

export function renameRoute(id, name) {
  const prev = (load(), state).savedRoutes;
  set((s) => ({ savedRoutes: s.savedRoutes.map((r) => (r.id === id ? { ...r, name: name.slice(0, 30) } : r)) }));
  if (!isTempId(id)) syncCall((a) => a.renameSavedRoute(id, name.slice(0, 30)), { rollback: () => set(() => ({ savedRoutes: prev })) });
}

export function deleteRoute(id) {
  const prev = (load(), state).savedRoutes;
  set((s) => ({ savedRoutes: s.savedRoutes.filter((r) => r.id !== id) }));
  if (!isTempId(id)) syncCall((a) => a.deleteSavedRoute(id), { rollback: () => set(() => ({ savedRoutes: prev })) });
}

// ---------- 최근 경로 ----------

/** 같은 출발·도착이면 맨 위로 올리고, 20개까지만 남긴다 */
export function addRecentRoute(origin, destination) {
  set((s) => {
    const same = (r) => sameTrip(r, { origin, destination });
    const item = { id: newId(), origin: pick(origin), destination: pick(destination), searchedAt: new Date().toISOString() };
    return { recentRoutes: [item, ...s.recentRoutes.filter((r) => !same(r))].slice(0, RECENT_MAX) };
  });
  // 서버가 중복·개수를 정리하므로, 저장한 뒤 서버 목록으로 맞춘다 (실패해도 이 기기 목록은 남긴다)
  syncCall(async (a) => {
    await a.createRecentRoute(origin, destination);
    return a.getRecentRoutes();
  }, { onSuccess: (list) => set(() => ({ recentRoutes: list })), fallback: "최근 경로를 서버에 저장하지 못했어요." });
}

export function deleteRecentRoute(id) {
  const prev = (load(), state).recentRoutes;
  set((s) => ({ recentRoutes: s.recentRoutes.filter((r) => r.id !== id) }));
  if (!isTempId(id)) syncCall((a) => a.deleteRecentRouteApi(id), { rollback: () => set(() => ({ recentRoutes: prev })) });
}

export function clearRecentRoutes() {
  const prev = (load(), state).recentRoutes;
  set(() => ({ recentRoutes: [] }));
  syncCall((a) => a.clearRecentRoutesApi(), { rollback: () => set(() => ({ recentRoutes: prev })) });
}

// ---------- 제보 ----------

/**
 * 제보 접수. photo 는 줄인 사진(data URL).
 * - 서버 모드: 서버로 보내고, 서버가 준 제보를 목록 맨 위에 넣는다. 실패하면 오류를 던진다.
 * - 이 기기 모드: 이 기기에 저장. 저장 공간이 모자라면 사진만 빼고 저장한다.
 * 반환: Promise<{ photoSaved, sent }>
 */
export async function addReport({ type, placeName, lat, lng, content, photo }) {
  const body = { type, placeName, lat, lng, content: content.slice(0, 500) };
  if (isServerMode()) {
    const a = await api();
    const saved = await a.createReport({ ...body, photo });
    // 방금 고른 사진은 미리보기용으로 같이 들고 있는다 (서버 사진은 토큰이 있어야 받을 수 있음)
    set((s) => ({ reports: [{ ...saved, photo: photo || null }, ...s.reports] }));
    return { photoSaved: !!saved.hasPhoto, sent: true };
  }
  const report = { id: newId(), ...body, photo: photo || null, status: "RECEIVED", createdAt: new Date().toISOString() };
  set((s) => ({ reports: [report, ...s.reports] }));
  if (photo && !persist()) {
    set((s) => ({ reports: s.reports.map((r) => (r.id === report.id ? { ...r, photo: null } : r)) }));
    return { photoSaved: false, sent: false };
  }
  return { photoSaved: !!photo, sent: false };
}

/**
 * 관리자(이 기기 모드): 제보 처리 상태 바꾸기 (RECEIVED → CHECKING → APPLIED / REJECTED).
 * 서버 모드의 관리자 화면은 api.handleReport 를 바로 부른다.
 * adminMemo 는 제보자에게 보이는 처리 메모 (report.admin_memo). undefined 면 그대로 둔다.
 */
export function updateReportStatus(id, status, adminMemo) {
  set((s) => ({
    reports: s.reports.map((r) =>
      r.id === id
        ? { ...r, status, adminMemo: adminMemo === undefined ? r.adminMemo : adminMemo || null, handledAt: new Date().toISOString() }
        : r,
    ),
  }));
}

// ---------- 로그인 ----------

/** 로그인 완료 */
export function signIn(session) {
  set(() => ({ session }));
}

/** 서버 로그인 응답(AuthResponse) → 세션 → 서버 데이터 받아오기 */
export async function signInWithAuth({ accessToken, expiresIn, member }) {
  signIn({
    name: member.name,
    email: member.email,
    role: member.role,
    accessToken,
    expiresAt: expiresIn ? Date.now() + expiresIn * 1000 : null,
  });
  await syncFromServer();
}

/** 지금 저장 데이터 한 번 읽기 (컴포넌트 밖에서, 예: 서버로 옮길 때) */
export function getStoreState() {
  load();
  return state;
}

/** API 요청에 붙일 토큰. 만료됐으면 null */
export function getAccessToken() {
  load();
  const s = state.session;
  if (!s?.accessToken) return null;
  if (s.expiresAt && s.expiresAt < Date.now()) return null;
  return s.accessToken;
}

/**
 * 로그아웃.
 * - 실제 계정: 이 기기에 받아 둔 계정 데이터(저장·제보·조건)를 지운다 (같은 기기를 다른 사람이 쓸 수 있으므로).
 *   글자 크기와 온보딩 여부만 남긴다.
 * - 예시 계정: 계정 연결만 끊고 이 기기 데이터는 남긴다.
 */
export function signOut() {
  if ((load(), state).session?.accessToken) clearTrip();
  set((s) =>
    s.session?.accessToken
      ? { ...INITIAL, onboarded: s.onboarded, settings: { ...INITIAL.settings, fontSize: s.settings.fontSize } }
      : { session: null },
  );
}

/** 회원 탈퇴: 계정과 이 기기의 저장 데이터를 모두 지운다. 글자 크기만 남긴다 (화면이 갑자기 작아지지 않게). */
export function deleteAccount() {
  clearTrip();
  set((s) => ({ ...INITIAL, settings: { ...INITIAL.settings, fontSize: s.settings.fontSize } }));
}
