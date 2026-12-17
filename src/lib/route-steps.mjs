/**
 * T맵 안내 조각을 사람이 읽기 좋은 "길 단위" 안내로 묶는다.
 *
 * 서버의 steps 는 T맵 선 조각 그대로라 짧은 길도 수십 개이고, 문구도 ", 21m"·"보행자도로, 12m"·"태평로, 117m" 모양이다.
 * 같은 길은 하나로 합치고, 횡단보도는 개수로 세고, 지하보도·육교·계단처럼 몸으로 느끼는 곳만 따로 남긴다.
 */

const CROSSING = "15";
/** 따로 보여줄 시설 (T맵 facilityType) */
const FACILITIES = { 1: "다리", 2: "터널", 3: "고가도로", 12: "육교", 14: "지하보도", 17: "계단" };
/** 이보다 긴 "다리"는 하천 옆길이 교량으로 잘못 표시된 것으로 보고 보통 길로 다룬다 */
const BRIDGE_MAX_M = 400;
/** 이름 있는 길이 이보다 짧으면 스쳐 지나가는 것으로 보고 앞뒤 길에 합친다 */
const SHORT_ROAD_M = 30;
/** 이름 없는 길이 이보다 짧으면 앞뒤 길에 합친다 */
const SHORT_PATH_M = 80;

/** "태평로, 117m" → "태평로". 길 이름이 아니면(빈 값·보행자도로) null */
export function roadName(description) {
  const name = String(description ?? "").replace(/,?\s*\d+(\.\d+)?\s*k?m\s*$/, "").trim();
  return name && name !== "보행자도로" ? name : null;
}

function toItem(step) {
  const code = String(step.facility ?? "");
  const distanceM = step.distanceM || 0;
  const long = code === "1" && distanceM > BRIDGE_MAX_M;
  const facility = long ? undefined : FACILITIES[code];
  return { kind: facility ? "facility" : "walk", facility: facility ?? null, name: roadName(step.description), distanceM, crossings: code === CROSSING ? 1 : 0 };
}

const join = (a, b, name = a.name) => ({ ...a, name, distanceM: a.distanceM + b.distanceM, crossings: a.crossings + b.crossings });

/** 바로 이어진 같은 길·같은 시설을 합친다 */
function mergeSame(items) {
  const out = [];
  for (const item of items) {
    const last = out.at(-1);
    const same = last && last.kind === item.kind && last.facility === item.facility
      && (last.name === item.name || (item.kind === "facility" && (!last.name || !item.name)));
    if (same) out[out.length - 1] = join(last, item, last.name ?? item.name);
    else out.push(item);
  }
  return out;
}

/** 짧은 조각을 옆 길에 합친다. 시설(계단·지하보도 등)은 짧아도 절대 합치지 않는다. */
function absorbShort(items) {
  let list = items;
  for (;;) {
    const i = list.findIndex((x, n) => {
      if (x.kind !== "walk") return false;
      const prev = list[n - 1]?.kind === "walk" ? list[n - 1] : null;
      const next = list[n + 1]?.kind === "walk" ? list[n + 1] : null;
      if (!prev && !next) return false;
      // 같은 이름의 길 사이에 낀 이름 없는 길은 그 길의 일부
      if (!x.name && prev?.name && prev.name === next?.name) return true;
      return x.distanceM < (x.name ? SHORT_ROAD_M : SHORT_PATH_M);
    });
    if (i < 0) return list;
    const usePrev = list[i - 1]?.kind === "walk";
    const merged = usePrev ? join(list[i - 1], list[i]) : join(list[i + 1], list[i]);
    list = mergeSame([...list.slice(0, usePrev ? i - 1 : i), merged, ...list.slice(usePrev ? i + 1 : i + 2)]);
  }
}

/** [from, to] (경로 전체를 0~1로 본 위치) 안의 가파른 구간: 가장 높은 단계와 그 단계의 거리 */
function steepIn(from, to, sections, total, steepFrom) {
  const byLevel = {};
  let pos = 0;
  for (const s of sections) {
    const start = pos;
    pos += s.distanceM;
    if (s.level < steepFrom) continue;
    const overlap = Math.min(to * total, pos) - Math.max(from * total, start);
    // 경계가 조금 어긋나 옆 길에 살짝 걸친 것은 빼되, 구간의 절반이 걸치면 짧아도 꼭 알린다
    if (overlap > 0 && overlap >= Math.min(10, s.distanceM / 2)) byLevel[s.level] = (byLevel[s.level] || 0) + overlap;
  }
  const level = Math.max(0, ...Object.keys(byLevel).map(Number));
  return level ? { level, distanceM: Math.round(byLevel[level]) } : null;
}

/** [from, to] 안에 주의 구간(평균은 괜찮지만 짧게 재면 조건보다 가파른 곳)이 있는지 */
function cautionIn(from, to, sections, total) {
  let pos = 0;
  return sections.some((s) => {
    const start = pos;
    pos += s.distanceM;
    const overlap = Math.min(to * total, pos) - Math.max(from * total, start);
    return s.caution === true && overlap > 0 && overlap >= Math.min(10, s.distanceM / 2);
  });
}

/** 주의 구간이 몇 곳인지. 바로 이어진 구간은 한 곳으로 센다 */
export function countCautions(sections) {
  return (sections || []).filter((s, i, all) => s.caution === true && all[i - 1]?.caution !== true).length;
}

/** 좌표가 경로의 어디쯤인지 (0~1). 가장 가까운 선분 기준 */
export function positionOnPath(path, lat, lng) {
  const kx = Math.cos((lat * Math.PI) / 180);
  let along = 0;
  let best = { d: Infinity, at: 0 };
  for (let i = 1; i < path.length; i++) {
    const ax = (path[i - 1][1] - lng) * kx;
    const ay = path[i - 1][0] - lat;
    const dx = (path[i][1] - path[i - 1][1]) * kx;
    const dy = path[i][0] - path[i - 1][0];
    const len = Math.hypot(dx, dy);
    const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (len * len))) : 0;
    const d = Math.hypot(ax + t * dx, ay + t * dy);
    if (d < best.d) best = { d, at: along + t * len };
    along += len;
  }
  return along ? best.at / along : 0;
}

/**
 * 경로 → 안내 목록 [{ kind, title, distanceM, crossings, steep: { level, distanceM } | null, caution, barriers, elevators }]
 * caution: 짧은 급경사가 있을 수 있는 길인지
 * barriers: 그 길에 있는 이동장벽 (쓸 수 있는 엘리베이터는 장벽이 아니므로 뺀다)
 * elevators: 그 길 근처에서 쓸 수 있는 엘리베이터
 * steepFrom: 이 단계부터 경사를 표시한다
 * kind: "walk"(길) 또는 "facility"(다리·지하보도·육교·계단…)
 */
export function summarizeSteps(route, steepFrom = 3) {
  const items = absorbShort(mergeSame((route.steps || []).map(toItem)));
  const stepTotal = items.reduce((sum, x) => sum + x.distanceM, 0) || 1;
  const sections = route.sections || [];
  const sectionTotal = sections.reduce((sum, s) => sum + s.distanceM, 0);
  const places = (route.path?.length > 1 ? route.barriers || [] : [])
    .map((b) => ({ ...b, at: positionOnPath(route.path, b.lat, b.lng) }));
  let walked = 0;
  return items.map((x, i) => {
    const from = walked / stepTotal;
    walked += x.distanceM;
    const to = i === items.length - 1 ? Infinity : walked / stepTotal;
    const here = places.filter((b) => b.at >= from && b.at < to);
    const usable = (b) => b.type === "ELEVATOR" && b.available !== false;
    return {
      kind: x.kind,
      facility: x.facility,
      title: x.name ?? x.facility ?? "보행자 길",
      distanceM: x.distanceM,
      crossings: x.crossings,
      steep: steepIn(from, walked / stepTotal, sections, sectionTotal, steepFrom),
      caution: cautionIn(from, walked / stepTotal, sections, sectionTotal),
      barriers: here.filter((b) => !usable(b)),
      elevators: here.filter(usable),
    };
  });
}

/** 단계별로 합친 거리 [{ level, distanceM }] (낮은 단계부터, 없는 단계는 뺀다) */
export function distanceByLevel(sections) {
  const sum = new Map();
  for (const s of sections) sum.set(s.level, (sum.get(s.level) || 0) + s.distanceM);
  return [...sum].map(([level, distanceM]) => ({ level, distanceM })).sort((a, b) => a.level - b.level);
}
