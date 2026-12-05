"use client";

import { useSyncExternalStore } from "react";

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
      state = {
        ...INITIAL,
        ...saved,
        condition: { ...DEFAULT_CONDITION, ...saved.condition },
        settings: { ...INITIAL.settings, ...saved.settings },
      };
    }
  } catch {
    state = INITIAL;
  }
}

function persist() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // 저장 공간이 막혀 있어도 화면은 계속 동작한다
  }
}

function set(updater) {
  load();
  state = { ...state, ...updater(state) };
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
const placeKey = (p) => p.roadAddress || p.address || `${p.lat},${p.lng}`;

// ---------- 온보딩·이동 조건·설정 ----------

export function completeOnboarding({ mobility, condition }) {
  set(() => ({ onboarded: true, mobility, condition: { ...DEFAULT_CONDITION, ...condition } }));
}

export function skipOnboarding() {
  set(() => ({ onboarded: true }));
}

export function saveCondition(condition) {
  set(() => ({ condition: { ...DEFAULT_CONDITION, ...condition } }));
}

export function updateSettings(patch) {
  set((s) => ({ settings: { ...s.settings, ...patch } }));
}

// ---------- 저장 장소 ----------

/** 같은 주소는 한 번만 저장 (DB uk_saved_place_address) */
export function savePlace(place, alias) {
  let result = "saved";
  set((s) => {
    if (s.savedPlaces.some((p) => placeKey(p) === placeKey(place))) {
      result = "duplicate";
      return {};
    }
    const item = {
      id: newId(),
      alias: (alias || place.name).slice(0, 30),
      name: place.name,
      roadAddress: place.roadAddress || place.address || "",
      lat: place.lat,
      lng: place.lng,
      createdAt: new Date().toISOString(),
    };
    return { savedPlaces: [item, ...s.savedPlaces] };
  });
  return result;
}

export function isPlaceSaved(savedPlaces, place) {
  return !!place && savedPlaces.some((p) => placeKey(p) === placeKey(place));
}

export function renamePlace(id, alias) {
  set((s) => ({ savedPlaces: s.savedPlaces.map((p) => (p.id === id ? { ...p, alias: alias.slice(0, 30) } : p)) }));
}

export function deletePlace(id) {
  set((s) => ({ savedPlaces: s.savedPlaces.filter((p) => p.id !== id) }));
}

// ---------- 저장 경로 ----------

const pick = (p) => ({ name: p.name, roadAddress: p.roadAddress || p.address || "", lat: p.lat, lng: p.lng });

export function saveRoute({ origin, destination, route, name }) {
  set((s) => ({
    savedRoutes: [
      {
        id: newId(),
        name: (name || `${origin.name} → ${destination.name}`).slice(0, 30),
        origin: pick(origin),
        destination: pick(destination),
        maxSlopeLevel: route.maxSlopeLevel,
        distanceM: route.distanceM,
        durationMin: route.durationMin,
        sections: route.sections,
        createdAt: new Date().toISOString(),
      },
      ...s.savedRoutes,
    ],
  }));
}

export function renameRoute(id, name) {
  set((s) => ({ savedRoutes: s.savedRoutes.map((r) => (r.id === id ? { ...r, name: name.slice(0, 30) } : r)) }));
}

export function deleteRoute(id) {
  set((s) => ({ savedRoutes: s.savedRoutes.filter((r) => r.id !== id) }));
}

// ---------- 최근 경로 ----------

/** 같은 출발·도착이면 맨 위로 올리고, 20개까지만 남긴다 */
export function addRecentRoute(origin, destination) {
  set((s) => {
    const same = (r) => placeKey(r.origin) === placeKey(origin) && placeKey(r.destination) === placeKey(destination);
    const item = { id: newId(), origin: pick(origin), destination: pick(destination), searchedAt: new Date().toISOString() };
    return { recentRoutes: [item, ...s.recentRoutes.filter((r) => !same(r))].slice(0, RECENT_MAX) };
  });
}

export function deleteRecentRoute(id) {
  set((s) => ({ recentRoutes: s.recentRoutes.filter((r) => r.id !== id) }));
}

export function clearRecentRoutes() {
  set(() => ({ recentRoutes: [] }));
}

// ---------- 제보 ----------

export function addReport({ type, placeName, lat, lng, content }) {
  set((s) => ({
    reports: [
      { id: newId(), type, placeName, lat, lng, content: content.slice(0, 500), status: "RECEIVED", createdAt: new Date().toISOString() },
      ...s.reports,
    ],
  }));
}
