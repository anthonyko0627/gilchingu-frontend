import { mockBarriers, mockPlaces, mockRoutes } from "@/lib/mock";
import { SLOPE_LEVELS } from "@/lib/slope";

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
/** 백엔드 없이 화면만 볼 때: .env.local 에 NEXT_PUBLIC_USE_MOCK=true */
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

export class ApiError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

async function request(path, options) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options?.headers || {}) },
    });
  } catch {
    throw new ApiError("NETWORK", "서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(data?.code || "SERVER_ERROR", data?.message || "잠시 후 다시 시도해 주세요.");
  }
  return data;
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** 장소 검색 (카카오 로컬 API, 서버가 대신 호출) */
export async function searchPlaces(query, near) {
  if (USE_MOCK) {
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

/** 이동장벽 목록. 아직 서버 API가 없어서 가짜 데이터를 쓴다 (나중에 GET /api/barriers). */
export async function getBarriers() {
  await wait(200);
  return mockBarriers;
}
