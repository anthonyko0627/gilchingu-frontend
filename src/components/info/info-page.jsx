"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CircleCheck, CircleX, Info, MapPin, Megaphone, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, inputClass } from "@/components/ui/field";
import BarrierMap, { BarrierLegend } from "@/components/info/barrier-map";
import { getBarriers, getSlopeLevels, searchPlaces } from "@/lib/api";
import { BARRIER_TYPES, SOURCE_LABEL, barrierDetail, isFacility } from "@/lib/barrier";
import { SLOPE_LEVELS } from "@/lib/slope";
import { useStore } from "@/lib/store";
import { cn, formatDate, formatDistance } from "@/lib/utils";

/** 처음에 보여주는 개수와, 더 보기를 누를 때마다 늘리는 개수 */
const INITIAL = 5;
const STEP = 5;

/** 장소도 지도 범위도 없을 때 거리를 재는 기준 (지원 지역 가운데, 안양시청) */
const AREA_CENTER = { name: "안양시청", lat: 37.3943, lng: 126.9568 };

/** 두 지점 사이 거리(m). 동네 안 거리라 평면으로 계산해도 충분하다. */
function distanceM(a, b) {
  const dy = (a.lat - b.lat) * 111320;
  const dx = (a.lng - b.lng) * 111320 * Math.cos((a.lat * Math.PI) / 180);
  return Math.hypot(dx, dy);
}

const inBounds = (b, r) => b.lat >= r.south && b.lat <= r.north && b.lng >= r.west && b.lng <= r.east;

/** 길을 막는 것과 도와주는 것을 나눠서 보여준다 */
const GROUPS = [
  { key: "BARRIER", label: "이동장벽", description: "지나가기 어렵거나 막힌 곳이에요. 고장 난 엘리베이터도 여기에 나와요." },
  { key: "FACILITY", label: "편의시설", description: "계단 대신 쓸 수 있는 엘리베이터예요." },
];

/** 이동장벽 거르기. 편의시설은 지금 엘리베이터뿐이라 거르기가 없다 */
const FILTERS = [
  { key: "ALL", label: "전체" },
  ...["STAIRS", "CURB", "CONSTRUCTION"].map((k) => ({ key: k, label: BARRIER_TYPES[k].label })),
  { key: "ELEVATOR", label: "고장 난 엘리베이터" },
];

export default function InfoPage() {
  const [levels, setLevels] = useState(SLOPE_LEVELS);
  const [barriers, setBarriers] = useState(null);
  const [group, setGroup] = useState("BARRIER");
  const [filter, setFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [visible, setVisible] = useState(INITIAL);
  const [place, setPlace] = useState(null); // 고른 장소: 지도를 그 근처로 옮기고, 그곳에서 가까운 순
  const [view, setView] = useState(null); // 카카오 지도에 지금 보이는 범위 { center, bounds, byUser }
  const [fromPlace, setFromPlace] = useState(false); // 고른 장소에서 거리를 잴지 (사용자가 지도를 직접 움직이면 지도 가운데로)
  const onViewChange = useCallback((v) => {
    setView(v);
    if (v.byUser) setFromPlace(false);
  }, []);
  const myLevel = useStore((s) => s.condition.maxSlopeLevel);
  const onboarded = useStore((s) => s.onboarded);

  useEffect(() => {
    let alive = true;
    getSlopeLevels().then((v) => alive && setLevels(v));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    getBarriers()
      .then((v) => {
        if (!alive) return;
        setBarriers(v);
        setLoadError("");
      })
      .catch((e) => {
        if (!alive) return;
        setBarriers([]);
        setLoadError(e?.code === "OFFLINE" ? "인터넷이 끊겨 있어요. 연결되면 다시 시도해 주세요." : "이동장벽·편의시설 정보를 불러오지 못했어요.");
      });
    return () => {
      alive = false;
    };
  }, [attempt]);

  // 지도에는 고른 종류 전체를 표시하고, 목록에는 지도에 보이는 범위 안의 곳만 기준점에서 가까운 순으로 보여준다
  const groups = useMemo(() => {
    const all = barriers || [];
    return { BARRIER: all.filter((b) => !isFacility(b)), FACILITY: all.filter(isFacility) };
  }, [barriers]);
  const { label: groupLabel, description: groupDescription } = GROUPS.find((g) => g.key === group);
  const filtered = useMemo(() => groups[group].filter((b) => filter === "ALL" || b.type === filter), [groups, group, filter]);
  const origin = (fromPlace && place) || view?.center || place || AREA_CENTER;
  const shown = (view ? filtered.filter((b) => inBounds(b, view.bounds)) : filtered)
    .map((b) => ({ ...b, distanceM: distanceM(origin, b) }))
    .sort((a, b) => a.distanceM - b.distanceM);
  const listed = shown.slice(0, visible);
  const originLabel = origin === place ? `${place.name} 근처` : view ? "지도 가운데" : AREA_CENTER.name;

  // 거르기·장소·지도 범위가 바뀌면 목록을 처음 개수로 되돌린다
  useEffect(() => {
    setVisible(INITIAL);
  }, [group, filter, place, view]);

  // 더 보기: 새로 나온 첫 항목으로 포커스를 옮겨 이어서 볼 수 있게 한다. 접기: 더 보기 버튼으로 포커스.
  const focusIndex = useRef(null);
  const moreRef = useRef(null);
  function showMore() {
    focusIndex.current = listed.length;
    setVisible((v) => v + STEP);
  }
  function collapse() {
    focusIndex.current = "more";
    setVisible(INITIAL);
  }
  useEffect(() => {
    if (focusIndex.current == null) return;
    if (focusIndex.current === "more") moreRef.current?.focus();
    else document.querySelector(`#barrier-${listed[focusIndex.current]?.id} button`)?.focus();
    focusIndex.current = null;
  });

  // 지도에서 표시를 누르면 목록의 그 항목으로 스크롤한다 (아직 안 펼친 항목이면 거기까지 펼친다)
  const scrollTarget = useRef(null);
  const shownRef = useRef(shown);
  shownRef.current = shown;
  const selectFromMap = useCallback((id) => {
    setSelectedId(id);
    const index = shownRef.current.findIndex((b) => b.id === id);
    if (index >= 0) setVisible((v) => Math.max(v, index + 1));
    scrollTarget.current = id;
  }, []);
  useEffect(() => {
    if (scrollTarget.current == null) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`barrier-${scrollTarget.current}`)?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
    scrollTarget.current = null;
  });

  return (
    <main className="mx-auto flex w-full max-w-[75rem] flex-1 flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">경사·장벽 정보</h1>
        <p className="text-[0.9375rem] text-zinc-600">길친구가 경로를 고를 때 쓰는 경사 기준과, 안양시의 이동장벽(계단·단차·공사)과 편의시설(엘리베이터) 정보예요.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr] lg:items-start">
        <Card aria-labelledby="slope-title">
          <h2 id="slope-title" className="text-lg font-bold">경사 5단계 기준</h2>
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">경사 단계별 이름, 경사도, 설명</caption>
            <thead>
              <tr className="border-b border-zinc-200 text-[0.8125rem] text-zinc-500">
                <th scope="col" className="py-2 pr-2 font-medium">단계</th>
                <th scope="col" className="py-2 pr-2 font-medium">경사도</th>
                <th scope="col" className="py-2 font-medium">설명</th>
              </tr>
            </thead>
            <tbody>
              {levels.map((s) => {
                const mine = onboarded && s.level === myLevel;
                return (
                  <tr key={s.level} className={cn("border-b border-zinc-100 last:border-0", mine && "bg-brand-soft/60")}>
                    <th scope="row" className="py-3 pr-2 align-top font-normal">
                      <span className="flex items-center gap-2">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-md text-sm font-bold" style={{ background: s.color, color: s.text }}>
                          {s.level}
                        </span>
                        <span className="font-semibold whitespace-nowrap">{s.name}</span>
                      </span>
                    </th>
                    <td className="py-3 pr-2 align-top text-[0.9375rem] whitespace-nowrap tabular-nums">{s.range}</td>
                    <td className="py-3 align-top text-[0.9375rem] text-zinc-700">
                      {s.description}
                      {mine && <Badge variant="brand" className="ml-1.5">내 기준</Badge>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="flex gap-2 rounded-lg bg-zinc-100 p-3 text-[0.8125rem] text-zinc-600">
            <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              경사도(%)는 100m를 갈 때 몇 m 올라가는지예요. 고도 데이터로 앞뒤 90m를 평균 낸 <b>추정값</b>이라 짧은 경사로나 보도 턱은 놓칠 수 있어요. 짧게 쟀을 때 내 기준보다 가파른 곳은 길 찾기에서 “짧은 급경사”로 알려드려요.
              {" "}<Link href="/my" className="font-semibold text-brand-ink underline underline-offset-2">내 기준 바꾸기</Link>
            </span>
          </p>
        </Card>

        <Card aria-labelledby="barrier-title">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="barrier-title" className="text-lg font-bold">이동장벽·편의시설</h2>
            <Link
              href="/my/report"
              className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 px-3 text-sm font-semibold hover:bg-zinc-50"
            >
              <Megaphone size={16} aria-hidden="true" />
              틀린 정보 제보
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 p-1" role="group" aria-label="이동장벽·편의시설 고르기">
            {GROUPS.map((g) => (
              <button
                key={g.key}
                type="button"
                aria-pressed={group === g.key}
                onClick={() => { setGroup(g.key); setFilter("ALL"); setSelectedId(null); }}
                className={cn(
                  "flex min-h-11 flex-wrap items-center justify-center gap-x-1.5 rounded-lg px-2 text-[0.9375rem] font-semibold transition-colors",
                  group === g.key ? "bg-white text-brand-ink shadow-xs" : "text-zinc-600 hover:text-zinc-900",
                )}
              >
                {g.label}
                {barriers !== null && !loadError && <span className="text-sm font-medium tabular-nums">{groups[g.key].length}곳</span>}
              </button>
            ))}
          </div>
          <p className="text-[0.875rem] text-zinc-600">{groupDescription}</p>
          {group === "BARRIER" && (
            <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5" role="group" aria-label="이동장벽 종류로 거르기">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  aria-pressed={filter === f.key}
                  onClick={() => { setFilter(f.key); setSelectedId(null); }}
                  className={cn(
                    "inline-flex h-10 shrink-0 items-center rounded-full border px-3.5 text-sm font-semibold transition-colors",
                    filter === f.key ? "border-brand bg-brand-soft text-brand-ink" : "border-zinc-200 text-zinc-600 hover:bg-zinc-50",
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          <NearPlace value={place} onChange={(p) => { setPlace(p); setFromPlace(!!p); setSelectedId(null); }} />
          {/* 거르기·검색 결과 개수만 스크린리더에 알린다 (목록 전체를 다시 읽지 않게) */}
          <p role="status" className="sr-only">
            {barriers === null || loadError ? "" : `${view ? "지도에 보이는 " : ""}${groupLabel} ${shown.length}곳`}
          </p>

          <div className="flex flex-col gap-2">
            <div className="relative aspect-[20/9] overflow-hidden rounded-xl border border-zinc-200 bg-[#ebe8f1]">
              {barriers !== null && filtered.length > 0 && (
                <BarrierMap label={groupLabel} barriers={listed} area={filtered} selectedId={selectedId} onSelect={selectFromMap} focus={place} nearCount={INITIAL} onViewChange={onViewChange} />
              )}
            </div>
            <BarrierLegend types={group === "FACILITY" ? ["ELEVATOR"] : ["STAIRS", "CURB", "CONSTRUCTION", "ELEVATOR"]} blocked={group === "BARRIER"} />
          </div>

          {barriers === null ? (
            <div className="flex flex-col gap-2" role="status" aria-label="불러오는 중">
              {[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-zinc-100" />)}
            </div>
          ) : loadError ? (
            <div role="alert" className="flex flex-col items-center gap-3 py-6 text-center">
              <p className="text-[0.9375rem] text-zinc-600">{loadError}</p>
              <Button variant="outline" onClick={() => { setBarriers(null); setAttempt((n) => n + 1); }}>다시 시도</Button>
            </div>
          ) : filtered.length === 0 ? (
            <p className="py-6 text-center text-[0.9375rem] text-zinc-500">이 종류의 정보가 아직 없어요.</p>
          ) : shown.length === 0 ? (
            <p className="py-6 text-center text-[0.9375rem] text-zinc-500">
              지도에 보이는 곳에는 정보가 없어요. 지도를 움직이거나 축소해 보세요.
            </p>
          ) : (
            <>
              <p className="text-[0.8125rem] text-zinc-500">
                {view ? "지도에 보이는 " : "전체 "}
                {shown.length > INITIAL ? `${shown.length}곳 중 ${listed.length}곳` : `${shown.length}곳`} · {originLabel}에서 가까운 순
                {view && <span className="block">지도를 움직이거나 확대·축소하면 목록이 바뀌어요.</span>}
              </p>
              <ul className="flex flex-col divide-y divide-zinc-100">
                {listed.map((b) => {
                  const t = BARRIER_TYPES[b.type] || BARRIER_TYPES.ETC;
                  return (
                    <li key={b.id} id={`barrier-${b.id}`} className="scroll-mt-20">
                      <button
                        type="button"
                        aria-pressed={selectedId === b.id}
                        onClick={() => setSelectedId(selectedId === b.id ? null : b.id)}
                        className={cn(
                          "-mx-2 flex w-[calc(100%+1rem)] gap-3 rounded-xl px-2 py-3 text-left transition-colors",
                          selectedId === b.id ? "bg-brand-soft/70" : "hover:bg-zinc-50",
                        )}
                      >
                        {b.type === "ELEVATOR" ? (
                          <span className={cn("flex size-14 shrink-0 items-center justify-center rounded-xl text-white", b.available ? "bg-brand-strong" : "bg-[#a3302a]")}>
                            <t.icon size={34} aria-hidden="true" />
                          </span>
                        ) : (
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700">
                            <t.icon size={20} aria-hidden="true" />
                          </span>
                        )}
                        <span className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="flex items-baseline gap-2">
                            <span className="min-w-0 font-semibold">{b.placeName || "이름 없는 곳"}</span>
                            <span className="ml-auto shrink-0 text-[0.8125rem] tabular-nums text-zinc-500">{formatDistance(Math.round(b.distanceM))}</span>
                          </span>
                          {barrierDetail(b) && <span className="text-[0.875rem] text-zinc-600">{barrierDetail(b)}</span>}
                          <span className="flex flex-wrap items-center gap-1.5">
                            <AvailabilityBadge barrier={b} />
                            <span className="text-[0.8125rem] text-zinc-500">
                              {SOURCE_LABEL[b.source]} · {formatDate(b.updatedAt)} 기준
                            </span>
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {(shown.length > listed.length || listed.length > INITIAL) && (
                <div className="flex flex-wrap justify-center gap-2">
                  {shown.length > listed.length && (
                    <Button ref={moreRef} variant="outline" size="lg" onClick={showMore} className="min-w-48">
                      {Math.min(STEP, shown.length - listed.length)}곳 더 보기
                      <span className="font-medium text-zinc-500">({shown.length - listed.length}곳 남음)</span>
                    </Button>
                  )}
                  {listed.length > INITIAL && (
                    <Button variant="ghost" size="lg" onClick={collapse}>
                      접기
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
          <p className="text-[0.8125rem] text-zinc-500">공공데이터와 확인된 제보를 모은 정보예요. 현장과 다르면 제보해 주세요.</p>
        </Card>
      </div>
    </main>
  );
}

/** 장소 근처 보기: 장소를 검색해서 고르면 지도를 그 근처로 옮기고, 그곳에서 가까운 순으로 보여준다 */
function NearPlace({ value, onChange }) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState(null);
  const [status, setStatus] = useState("");

  async function search() {
    if (!query.trim()) return;
    setStatus("찾는 중…");
    try {
      const result = await searchPlaces(query, AREA_CENTER);
      setItems(result);
      setStatus(result.length ? "" : "검색 결과가 없어요. 지금은 경기도 안양시 안의 장소만 찾을 수 있어요.");
    } catch {
      setItems([]);
      setStatus("검색하지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
  }

  if (value) {
    return (
      <div className="flex min-h-11 items-center gap-2 rounded-lg border border-brand bg-brand-soft/60 pl-3">
        <MapPin size={18} className="shrink-0 text-brand-ink" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-[0.9375rem]"><b>{value.name}</b> 근처</span>
        <Button variant="ghost" size="icon" aria-label="다른 장소 고르기" onClick={() => onChange(null)}>
          <X size={18} aria-hidden="true" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <form
        role="search"
        className="flex h-11 items-center gap-2 rounded-lg border border-zinc-200 bg-white pl-3 pr-1 shadow-xs focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30"
        onSubmit={(e) => {
          e.preventDefault();
          search();
        }}
      >
        <MapPin size={18} className="shrink-0 text-zinc-500" aria-hidden="true" />
        <input
          aria-label="장소 근처 이동장벽·편의시설 보기"
          placeholder="어디 근처를 볼까요? (예: 평촌역)"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-full min-w-0 flex-1 bg-transparent text-[0.9375rem] outline-none placeholder:text-zinc-400 focus-visible:outline-none"
        />
        <Button type="submit" variant="ghost" size="sm" aria-label="장소 검색">
          <Search size={18} aria-hidden="true" />
        </Button>
      </form>
      {status && <p role="status" className="text-[0.8125rem] text-zinc-600">{status}</p>}
      {items?.length > 0 && (
        <ul className="flex flex-col overflow-hidden rounded-xl border border-zinc-200" aria-label="장소 검색 결과">
          {items.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => { onChange(p); setItems(null); setQuery(""); }}
                className="flex w-full flex-col px-4 py-2.5 text-left hover:bg-zinc-50"
              >
                <span className="text-[0.9375rem] font-semibold">{p.name}</span>
                <span className="text-[0.8125rem] text-zinc-500">{p.roadAddress || p.address}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** 엘리베이터·공사는 "지금 지나갈 수 있는지"가 중요해서 따로 표시한다 */
function AvailabilityBadge({ barrier }) {
  if (barrier.type === "ELEVATOR") {
    return barrier.available ? (
      <Badge variant="brand" className="text-sm font-semibold"><CircleCheck size={16} aria-hidden="true" />이용 가능</Badge>
    ) : (
      <Badge variant="danger" className="text-sm font-semibold"><CircleX size={16} aria-hidden="true" />이용 불가</Badge>
    );
  }
  if (barrier.type === "CONSTRUCTION") {
    return barrier.available ? <Badge>통행 가능</Badge> : <Badge variant="warn">통행 제한</Badge>;
  }
  return <Badge>{(BARRIER_TYPES[barrier.type] || BARRIER_TYPES.ETC).label}</Badge>;
}
