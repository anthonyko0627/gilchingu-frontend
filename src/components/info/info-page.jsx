"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CircleCheck, CircleX, Info, Megaphone, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, inputClass } from "@/components/ui/field";
import BarrierMap, { BarrierLegend, isBlocked } from "@/components/info/barrier-map";
import { getBarriers, getSlopeLevels } from "@/lib/api";
import { BARRIER_TYPES, SOURCE_LABEL } from "@/lib/barrier";
import { SLOPE_LEVELS } from "@/lib/slope";
import { useStore } from "@/lib/store";
import { cn, formatDate } from "@/lib/utils";

/** 처음에 보여주는 개수와, 더 보기를 누를 때마다 늘리는 개수 */
const INITIAL = 5;
const STEP = 10;

/** 지금 꼭 알아야 할 것부터: 지금 지나갈 수 없는 곳 → 최근에 바뀐 곳 */
function byImportance(a, b) {
  const blocked = Number(isBlocked(b)) - Number(isBlocked(a));
  if (blocked) return blocked;
  return new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0);
}

const FILTERS = [{ key: "ALL", label: "전체" }, ...["ELEVATOR", "STAIRS", "CURB", "CONSTRUCTION"].map((k) => ({ key: k, label: BARRIER_TYPES[k].label }))];

export default function InfoPage() {
  const [levels, setLevels] = useState(SLOPE_LEVELS);
  const [barriers, setBarriers] = useState(null);
  const [filter, setFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(INITIAL);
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
        setLoadError(e?.code === "OFFLINE" ? "인터넷이 끊겨 있어요. 연결되면 다시 시도해 주세요." : "이동장벽 정보를 불러오지 못했어요.");
      });
    return () => {
      alive = false;
    };
  }, [attempt]);

  const q = query.trim().toLowerCase();
  const shown = (barriers || [])
    .filter((b) => (filter === "ALL" || b.type === filter) && (!q || `${b.placeName || ""} ${b.detail || ""}`.toLowerCase().includes(q)))
    .sort(byImportance);
  const listed = shown.slice(0, visible);

  // 거르기·검색이 바뀌면 목록을 처음 개수로 되돌린다
  useEffect(() => {
    setVisible(INITIAL);
  }, [filter, q]);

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
        <p className="text-[0.9375rem] text-zinc-600">길친구가 경로를 고를 때 쓰는 경사 기준과, 안양시의 계단·단차·엘리베이터 정보예요.</p>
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
              경사도(%)는 100m를 갈 때 몇 m 올라가는지예요. 경로 위 25m마다 고도를 재서 계산한 <b>추정값</b>이라 짧은 경사로나 보도 턱은 놓칠 수 있어요.
              {" "}<Link href="/my" className="font-semibold text-brand-ink underline underline-offset-2">내 기준 바꾸기</Link>
            </span>
          </p>
        </Card>

        <Card aria-labelledby="barrier-title">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="barrier-title" className="text-lg font-bold">이동장벽</h2>
            <Link
              href="/my/report"
              className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 px-3 text-sm font-semibold hover:bg-zinc-50"
            >
              <Megaphone size={16} aria-hidden="true" />
              틀린 정보 제보
            </Link>
          </div>
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5" role="group" aria-label="종류로 거르기">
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

          <div className="flex h-11 items-center gap-2 rounded-lg border border-zinc-200 bg-white pl-3 pr-1 shadow-xs focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30">
            <Search size={18} className="shrink-0 text-zinc-500" aria-hidden="true" />
            <input
              type="search"
              aria-label="장소 이름으로 찾기"
              placeholder="장소 이름으로 찾기 (예: 평촌역)"
              autoComplete="off"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setSelectedId(null); }}
              className="h-full min-w-0 flex-1 bg-transparent text-[0.9375rem] outline-none placeholder:text-zinc-400 focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                aria-label="검색어 지우기"
                onClick={() => setQuery("")}
                className="flex size-9 shrink-0 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          {/* 거르기·검색 결과 개수만 스크린리더에 알린다 (목록 전체를 다시 읽지 않게) */}
          <p role="status" className="sr-only">
            {barriers === null || loadError ? "" : `이동장벽 ${shown.length}곳`}
          </p>

          <div className="flex flex-col gap-2">
            <div className="relative aspect-[20/9] overflow-hidden rounded-xl border border-zinc-200 bg-[#ebe8f1]">
              {barriers !== null && shown.length > 0 && (
                <BarrierMap barriers={shown} selectedId={selectedId} onSelect={selectFromMap} />
              )}
            </div>
            <BarrierLegend />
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
          ) : shown.length === 0 ? (
            <p className="py-6 text-center text-[0.9375rem] text-zinc-500">
              {q ? `'${query.trim()}'에 맞는 곳이 없어요.` : "이 종류의 정보가 아직 없어요."}
            </p>
          ) : (
            <>
              <p className="text-[0.8125rem] text-zinc-500">
                {shown.length > INITIAL ? `전체 ${shown.length}곳 중 ${listed.length}곳 · ` : `${shown.length}곳 · `}
                지금 지나갈 수 없는 곳과 최근에 바뀐 곳부터 보여드려요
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
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700">
                          <t.icon size={20} aria-hidden="true" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="font-semibold">{b.placeName || "이름 없는 곳"}</span>
                          <span className="text-[0.875rem] text-zinc-600">{b.detail}</span>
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
          <p className="text-[0.8125rem] text-zinc-500">
            {process.env.NEXT_PUBLIC_USE_MOCK === "true"
              ? "지금은 예시 데이터예요. 공공데이터와 제보가 쌓이면 실제 정보로 바뀌어요."
              : "공공데이터와 확인된 제보를 모은 정보예요. 현장과 다르면 제보해 주세요."}
          </p>
        </Card>
      </div>
    </main>
  );
}

/** 엘리베이터·공사는 "지금 지나갈 수 있는지"가 중요해서 따로 표시한다 */
function AvailabilityBadge({ barrier }) {
  if (barrier.type === "ELEVATOR") {
    return barrier.available ? (
      <Badge variant="brand"><CircleCheck size={14} aria-hidden="true" />이용 가능</Badge>
    ) : (
      <Badge variant="danger"><CircleX size={14} aria-hidden="true" />이용 불가</Badge>
    );
  }
  if (barrier.type === "CONSTRUCTION") {
    return barrier.available ? <Badge>통행 가능</Badge> : <Badge variant="warn">통행 제한</Badge>;
  }
  return <Badge>{(BARRIER_TYPES[barrier.type] || BARRIER_TYPES.ETC).label}</Badge>;
}
