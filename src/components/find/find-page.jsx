"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import * as Select from "@radix-ui/react-select";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpDown, Bookmark, BookmarkCheck, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, House, Info, MapPin,
  Search, SlidersHorizontal, TriangleAlert, WifiOff, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import SlopeBar, { ReliabilityLegend, SlopeChip } from "@/components/slope-bar";
import ElevatorIcon from "@/components/icons/elevator-icon";
import RouteMap from "@/components/find/route-map";
import RouteGuide from "@/components/find/route-guide";
import Onboarding from "@/components/onboarding";
import StorageNote from "@/components/common/storage-note";
import { ApiError, searchPlaces, searchRoutes } from "@/lib/api";
import { SEARCH_CENTER } from "@/lib/mock";
import { countCautions } from "@/lib/route-steps.mjs";
import { canSearchRoute, originFromRecent, shouldShowSaved } from "@/lib/place-picker.mjs";
import { placeFromParams } from "@/lib/route-link";
import { readTrip, resumeTrip, writeTrip } from "@/lib/trip.mjs";
import { useOnline } from "@/lib/network";
import { SLOPE_LEVELS } from "@/lib/slope";
import {
  addRecentRoute, getStoreState, isPlaceSaved, isRouteSaved, savePlace, saveRoute, useHydrated, useStore,
} from "@/lib/store";
import { rovingProps } from "@/lib/roving";
import { cn, formatDateTime, formatDistance } from "@/lib/utils";

export default function FindPage() {
  const params = useSearchParams();
  const hydrated = useHydrated();
  const onboarded = useStore((s) => s.onboarded);
  const storedCondition = useStore((s) => s.condition);
  const [panelOpen, setPanelOpen] = useState(true);
  const savedPlaces = useStore((s) => s.savedPlaces);
  // 출발지는 사용자가 검색하거나 저장한 장소에서 고른다 (기기 위치는 쓰지 않음)
  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(null);
  const [condition, setCondition] = useState(storedCondition);
  const [state, setState] = useState({ status: "idle" }); // idle | loading | done | error
  const [selectedId, setSelectedId] = useState(null);

  // 저장 화면에서 "길 찾기"로 넘어왔으면(?to=…&from=…) 그 장소로, 아니면 이 탭에서 보던 길 찾기를 이어서 보여준다
  const resumed = useRef(null); // 이어 쓰는 길 찾기
  const opened = useRef(false);
  const appliedCondition = useRef(null); // 마지막으로 반영한 저장 조건
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!hydrated) return;
    const first = !opened.current;
    opened.current = true;
    const to = placeFromParams(params, "to");
    const from = placeFromParams(params, "from");
    if (from || to) {
      if (from) setOrigin(from);
      if (to) setDestination(to);
      // 주소에 남겨 두면 장소를 바꾼 뒤 새로고침할 때 옛날 장소로 돌아간다
      window.history.replaceState(null, "", window.location.pathname);
    } else if (first) {
      const trip = resumeTrip(readTrip(), getStoreState().condition);
      resumed.current = trip;
      if (trip) {
        setOrigin(trip.origin);
        setDestination(trip.destination);
        if (trip.condition) setCondition(trip.condition);
        if (trip.data) {
          setState({ status: "done", data: trip.data, foundAt: trip.foundAt });
          setSelectedId(trip.selectedId);
        }
      }
    }
    setReady(true);
  }, [hydrated, params]);

  // 저장해 둔 이동 조건으로 시작한다 (브라우저에서 저장 데이터를 읽은 뒤, 그리고 마이페이지·온보딩에서 바뀌었을 때)
  useEffect(() => {
    if (!hydrated || appliedCondition.current === storedCondition) return;
    const first = appliedCondition.current === null;
    appliedCondition.current = storedCondition;
    if (!(first && resumed.current?.condition)) setCondition(storedCondition);
  }, [hydrated, storedCondition]);

  // 조건을 빠르게 여러 번 바꾸면 늦게 온 옛날 응답이 새 결과를 덮어쓰지 않게, 마지막 요청만 반영한다
  const lastRequest = useRef(0);
  const runSearch = useCallback(async (dest, cond, from) => {
    const id = ++lastRequest.current;
    setState({ status: "loading" });
    try {
      const data = await searchRoutes({ origin: from, destination: dest, condition: cond });
      if (id !== lastRequest.current) return;
      setState({ status: "done", data, foundAt: Date.now() });
      setSelectedId(data.routes[0]?.id ?? null);
      addRecentRoute(from, dest);
    } catch (e) {
      if (id !== lastRequest.current) return;
      setState({ status: "error", error: e instanceof ApiError ? e : new ApiError("UNKNOWN", "잠시 후 다시 시도해 주세요.") });
    }
  }, []);

  useEffect(() => {
    if (!ready || !canSearchRoute(origin, destination)) return;
    // 이어서 보여주는 결과가 있으면 장소나 조건을 바꾸기 전까지 다시 찾지 않는다
    const r = resumed.current;
    if (r?.data && r.origin === origin && r.destination === destination && r.condition === condition) return;
    runSearch(destination, condition, origin);
  }, [destination, condition, origin, runSearch, ready]);

  // 다른 메뉴에 다녀오거나 새로고침해도 이어서 볼 수 있게 이 탭에 남긴다
  useEffect(() => {
    if (!ready) return;
    const done = state.status === "done";
    writeTrip({
      origin, destination, condition, storedCondition,
      data: done ? state.data : null, foundAt: done ? state.foundAt : null, selectedId: done ? selectedId : null,
    });
  }, [ready, origin, destination, condition, storedCondition, state, selectedId]);

  // 인터넷이 끊겨서 못 찾았으면, 다시 연결되는 순간 자동으로 다시 찾는다
  const online = useOnline();
  const failedByNetwork = state.status === "error" && ["OFFLINE", "NETWORK"].includes(state.error.code);
  useEffect(() => {
    if (online && failedByNetwork && canSearchRoute(origin, destination)) runSearch(destination, condition, origin);
    // 연결 상태가 바뀔 때만 다시 시도한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online]);

  // 출발지나 도착지를 지우면 결과도 지우고 처음 화면으로 돌아간다. 아직 오는 중인 응답은 버린다. 남은 쪽은 그대로 둔다.
  function clearResults() {
    lastRequest.current++;
    setSelectedId(null);
    setState({ status: "idle" });
  }
  function clearOrigin() {
    setOrigin(null);
    clearResults();
  }
  function clearDestination() {
    setDestination(null);
    clearResults();
  }

  // 휴대폰: 경로를 찾으면 지도 아래 결과가 화면 밖에 있을 수 있어서 결과 쪽으로 스크롤한다
  const resultsRef = useRef(null);
  useEffect(() => {
    if (state.status !== "done" || !window.matchMedia("(max-width: 767px)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultsRef.current?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  }, [state]);

  const routes = state.status === "done" ? state.data.routes : [];
  const selected = routes.find((r) => r.id === selectedId);

  return (
    <main className="relative flex flex-1 flex-col md:flex-row">
      {/*
        왼쪽 패널: 접었다 펼 수 있음.
        휴대폰에서는 패널 상자를 없애고(contents) 입력 → 지도 → 결과 순서로 쌓아서, 입력칸과 결과가 지도에 밀려 안 보이는 일이 없게 한다.
      */}
      <div
        id="find-panel"
        className={cn(
          "contents bg-white md:order-1 md:block md:shrink-0 md:overflow-hidden md:border-r md:border-zinc-200 md:transition-[width] md:duration-300 motion-reduce:transition-none",
          panelOpen ? "md:w-[27.5rem]" : "md:w-0 md:border-r-0",
        )}
        inert={!panelOpen ? true : undefined}
      >
        <div className="contents md:flex md:h-[calc(100dvh-3.5rem)] md:w-[27.5rem] md:flex-col md:gap-4 md:overflow-y-auto md:p-6">
          <div className="relative z-20 order-1 flex flex-col gap-4 p-4 pb-3 md:z-auto md:order-none md:p-0">
            <h1 className="text-2xl font-bold tracking-tight">길 찾기</h1>

            <div className="flex gap-2">
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <PlaceSearch
                  kind="origin"
                  label="출발지"
                  value={origin}
                  onSelect={setOrigin}
                  onClear={clearOrigin}
                  near={origin ?? destination ?? SEARCH_CENTER}
                  saved={savedPlaces}
                  leading={<Search size={18} className="shrink-0 text-zinc-500" aria-hidden="true" />}
                />
                <PlaceSearch
                  kind="destination"
                  label="도착지"
                  value={destination}
                  onSelect={setDestination}
                  onClear={clearDestination}
                  near={origin ?? SEARCH_CENTER}
                  saved={savedPlaces}
                  leading={<Search size={18} className="shrink-0 text-zinc-500" aria-hidden="true" />}
                />
              </div>
              <Button
                variant="outline"
                className="h-auto w-11 px-0"
                aria-label="출발지와 도착지 바꾸기"
                disabled={!origin && !destination}
                onClick={() => {
                  const o = origin;
                  setOrigin(destination);
                  setDestination(o);
                }}
              >
                <ArrowUpDown size={20} aria-hidden="true" />
              </Button>
            </div>

            {destination && !origin && (
              <p role="status" className="flex gap-2 rounded-lg bg-zinc-100 p-3 text-sm text-zinc-700">
                <Info size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                출발지를 정하면 길을 찾아요. 칸을 누르면 저장한 장소에서 고를 수 있어요.
              </p>
            )}

            <ConditionChips condition={condition} onChange={setCondition} />
          </div>

          <div ref={resultsRef} className="order-3 flex scroll-mt-16 flex-col gap-4 p-4 pt-3 md:order-none md:p-0">
            {state.status === "idle" && (
              <IdleContent
                onPick={setDestination}
                onPickRoute={(r) => {
                  setOrigin(originFromRecent(r.origin, origin));
                  setDestination(r.destination);
                }}
              />
            )}
            {state.status === "loading" && <LoadingCards />}
            {state.status === "error" && (
              <ErrorState error={state.error} destination={destination} onRetry={() => runSearch(destination, condition, origin)} />
            )}
            {state.status === "done" && (
              <Results
                data={state.data}
                selectedId={selectedId}
                onSelect={setSelectedId}
                condition={condition}
                onRelax={() => setCondition((c) => ({ ...c, maxSlopeLevel: Math.min(5, c.maxSlopeLevel + 1) }))}
              />
            )}
            {selected && <RouteSteps route={selected} origin={origin} destination={destination} condition={condition} />}
          </div>
        </div>
      </div>

      {/* 첫 실행: 이동 조건 정하기 3단계 */}
      {hydrated && !onboarded && (
        <OnboardingDialog />
      )}

      {/* 지도 */}
      <section aria-label="지도" className="relative order-2 h-[36dvh] min-w-0 shrink-0 overflow-hidden md:h-auto md:flex-1">
        <RouteMap origin={origin} destination={destination} routes={routes} selectedId={selectedId} />
        <SlopeLegend />
        <button
          type="button"
          onClick={() => setPanelOpen((v) => !v)}
          aria-controls="find-panel"
          aria-expanded={panelOpen}
          aria-label={panelOpen ? "왼쪽 패널 접기" : "왼쪽 패널 펼치기"}
          className="absolute left-0 top-1/2 z-10 hidden h-16 w-7 -translate-y-1/2 items-center justify-center rounded-r-xl border border-l-0 border-zinc-200 bg-white text-brand-ink shadow-md md:flex"
        >
          {panelOpen ? <ChevronLeft size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}
        </button>
      </section>
    </main>
  );
}

/**
 * 첫 실행 온보딩 창. 브라우저 기본 <dialog> 의 showModal 을 써서 뒤 화면(헤더·메뉴·지도)을 자동으로 막고
 * 키보드 포커스가 창 밖으로 나가지 않게 한다. Esc 로는 닫히지 않는다 (건너뛰기·완료로만 닫힘).
 */
function OnboardingDialog() {
  const ref = useRef(null);
  // 안쪽 Onboarding 이 첫 질문에 포커스를 두기 전에 창이 열려 있어야 해서 layout effect 로 연다
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label="이동 조건 정하기"
      onCancel={(e) => e.preventDefault()}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-white p-0 text-zinc-900"
    >
      <Onboarding focusOnMount />
    </dialog>
  );
}

/**
 * 출발지·도착지 검색: 입력하면 아래로 결과 목록이 열린다 (키보드 위·아래·Enter 가능).
 * 칸을 눌렀는데 아직 입력한 글자가 없으면(또는 고른 장소 이름 그대로면) 저장한 장소 목록을 먼저 보여준다.
 * 고르지 않고 칸을 벗어나면 지금 정해진 장소 이름으로 되돌린다.
 */
function PlaceSearch({ kind, label, value, onSelect, onClear, near, saved = [], leading }) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [status, setStatus] = useState("idle");
  const timer = useRef(null);
  const inputRef = useRef(null);
  const latestQuery = useRef(""); // 늦게 온 검색 응답이 지금 입력과 다르면 버린다

  // 바깥에서 장소가 바뀌면(바꾸기 버튼 포함) 칸도 맞춘다. 비워지면 글자와 지난 검색 결과도 지운다.
  useEffect(() => {
    if (value) {
      setQuery(value.name);
    } else {
      clearTimeout(timer.current);
      latestQuery.current = "";
      setQuery("");
      setItems([]);
      setStatus("idle");
    }
  }, [value]);

  function clear() {
    clearTimeout(timer.current);
    latestQuery.current = "";
    setQuery("");
    setItems([]);
    setStatus("idle");
    setOpen(false);
    onClear?.();
    inputRef.current?.focus();
  }

  function onBlur() {
    setOpen(false);
    setActive(-1);
    if (value && query !== value.name) setQuery(value.name);
  }

  function onChange(e) {
    const q = e.target.value;
    setQuery(q);
    setOpen(true);
    setActive(-1);
    clearTimeout(timer.current);
    latestQuery.current = q;
    if (!q.trim()) {
      setItems([]);
      setStatus("idle");
      return;
    }
    setStatus("loading");
    timer.current = setTimeout(async () => {
      try {
        const result = await searchPlaces(q, near);
        if (latestQuery.current !== q) return;
        setItems(result);
        setStatus(result.length ? "done" : "empty");
      } catch (err) {
        if (latestQuery.current !== q) return;
        setItems([]);
        setStatus(err.code === "OFFLINE" ? "offline" : err.code === "NETWORK" ? "network" : "error");
      }
    }, 300);
  }

  function choose(item) {
    if (!item) return;
    onSelect(item);
    setQuery(item.name);
    setOpen(false);
    setActive(-1);
  }

  // 지금 보이는 목록: 저장한 장소, 또는 (고른 장소와 다른 글자를 입력했을 때) 검색 결과
  const showSaved = open && shouldShowSaved({ query, value, savedCount: saved.length });
  const showSearch = open && !showSaved && status !== "idle" && query !== value?.name;
  const list = showSaved ? saved : showSearch && status === "done" ? items : [];

  function onKeyDown(e) {
    // 목록을 닫은 뒤에도 ↓ 로 다시 연다
    if (!open && e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!list.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % list.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? list.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      choose(list[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  }

  return (
    <div className="relative">
      <div className="flex h-12 items-center gap-2 rounded-lg border border-zinc-200 bg-white pl-3 pr-1 shadow-xs focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30">
        {leading}
        <input
          ref={inputRef}
          role="combobox"
          aria-expanded={showSaved || showSearch}
          aria-controls={`${kind}-results`}
          aria-activedescendant={active >= 0 ? `${kind}-${active}` : undefined}
          aria-label={`${label} 검색`}
          placeholder={`${label}를 검색하세요`}
          value={query}
          onChange={onChange}
          onKeyDown={onKeyDown}
          onFocus={(e) => {
            e.target.select();
            setOpen(true);
            setActive(-1);
          }}
          onBlur={onBlur}
          // 이미 포커스가 있는 칸을 다시 눌러도 목록을 연다 (고른 뒤 다른 곳으로 바꾸기)
          onClick={() => setOpen(true)}
          className="h-full min-w-0 flex-1 bg-transparent text-[0.9375rem] outline-none placeholder:text-zinc-400 focus-visible:outline-none"
        />
        {/* 출발지·도착지 모두 언제든 지울 수 있다 */}
        {query && (
          <Button variant="ghost" size="icon" aria-label={`${label} 지우기`} onMouseDown={(e) => e.preventDefault()} onClick={clear}>
            <X size={18} aria-hidden="true" />
          </Button>
        )}
      </div>
      {showSaved && (
        <div className="absolute inset-x-0 top-[calc(100%+6px)] z-20 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg">
          <p className="px-4 pt-3 pb-1 text-[0.8125rem] font-semibold text-zinc-500" id={`${kind}-saved-title`}>저장한 장소</p>
          <ul id={`${kind}-results`} role="listbox" aria-labelledby={`${kind}-saved-title`} className="max-h-80 overflow-y-auto pb-1">
            {saved.map((p, i) => {
              const Icon = /집/.test(p.alias ?? "") ? House : MapPin;
              return (
                <li
                  key={p.id}
                  id={`${kind}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(p)}
                  className={cn("flex cursor-pointer items-center gap-3 px-4 py-2.5", i === active ? "bg-brand-soft" : "hover:bg-zinc-50")}
                >
                  <Icon size={18} className="shrink-0 text-zinc-500" aria-hidden="true" />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-[0.9375rem] font-semibold">{p.alias || p.name}</span>
                    {p.roadAddress && <span className="truncate text-[0.8125rem] text-zinc-500">{p.roadAddress}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {showSearch && (
        <div className="absolute inset-x-0 top-[calc(100%+6px)] z-20 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg">
          {status === "loading" && <p className="p-4 text-sm text-zinc-500">찾는 중…</p>}
          {status === "empty" && (
            <p className="p-4 text-sm text-zinc-600">
              검색 결과가 없어요. 지금은 <b>경기도 안양시</b> 안의 장소만 찾을 수 있어요.
            </p>
          )}
          {status === "offline" && <p className="p-4 text-sm text-zinc-600">인터넷이 끊겨 있어요. 연결되면 다시 검색해 주세요.</p>}
          {status === "network" && <p className="p-4 text-sm text-zinc-600">서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.</p>}
          {status === "error" && <p className="p-4 text-sm text-zinc-600">검색하지 못했어요. 잠시 후 다시 시도해 주세요.</p>}
          {status === "done" && (
            <ul id={`${kind}-results`} role="listbox" aria-label="검색 결과" className="max-h-80 overflow-y-auto py-1">
              {items.map((p, i) => (
                <li
                  key={p.id}
                  id={`${kind}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(p)}
                  className={cn("flex cursor-pointer flex-col px-4 py-2.5", i === active ? "bg-brand-soft" : "hover:bg-zinc-50")}
                >
                  <span className="text-[0.9375rem] font-semibold">{p.name}</span>
                  <span className="text-[0.8125rem] text-zinc-500">
                    {[p.category, p.roadAddress || p.address, p.distanceM != null && formatDistance(p.distanceM)].filter(Boolean).join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function ConditionChips({ condition, onChange }) {
  const toggle = (key) => onChange({ ...condition, [key]: !condition[key] });
  const chip = "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors";
  const on = "border-brand bg-brand-soft text-brand-ink";
  const off = "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50";
  return (
    <div className="flex flex-col gap-2">
      <span className="flex items-center gap-1.5 text-sm font-semibold text-zinc-700">
        <SlidersHorizontal size={16} aria-hidden="true" />
        이동 조건
      </span>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
        <Select.Root
          value={String(condition.maxSlopeLevel)}
          onValueChange={(v) => onChange({ ...condition, maxSlopeLevel: Number(v) })}
        >
          <Select.Trigger aria-label="최대 경사 단계" className={cn(chip, on, "group cursor-pointer pr-2.5 data-[state=open]:bg-brand/15")}>
            <Select.Value />
            <Select.Icon asChild>
              <ChevronDown size={16} aria-hidden="true" className="transition-transform duration-200 group-data-[state=open]:rotate-180" />
            </Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content
              position="popper"
              sideOffset={6}
              align="start"
              className="z-50 min-w-[var(--radix-select-trigger-width)] origin-[var(--radix-select-content-transform-origin)] overflow-hidden rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-lg shadow-zinc-900/10 data-[state=open]:animate-[select-in_150ms_ease-out]"
            >
              <Select.Viewport>
                {SLOPE_LEVELS.map((s) => (
                  <Select.Item
                    key={s.level}
                    value={String(s.level)}
                    className="relative flex h-10 cursor-pointer select-none items-center gap-2.5 rounded-xl pl-3 pr-9 text-sm font-semibold text-zinc-700 outline-none data-[highlighted]:bg-zinc-100 data-[state=checked]:text-brand-ink"
                  >
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} aria-hidden="true" />
                    <Select.ItemText>경사 {s.level}단계까지</Select.ItemText>
                    <Select.ItemIndicator className="absolute right-3 inline-flex">
                      <Check size={16} aria-hidden="true" />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
        {[
          ["avoidStairs", "계단 피함"],
          ["avoidCurb", "단차 피함"],
          ["preferElevator", "엘리베이터 우선"],
        ].map(([key, label]) => (
          <button key={key} type="button" aria-pressed={condition[key]} onClick={() => toggle(key)} className={cn(chip, condition[key] ? on : off)}>
            {key === "preferElevator" && <ElevatorIcon size={18} aria-hidden="true" />}
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** 검색 전 화면: 저장한 장소 바로가기 + 최근 경로 (이 기기에 저장된 값) */
function IdleContent({ onPick, onPickRoute }) {
  const savedPlaces = useStore((s) => s.savedPlaces);
  const recentRoutes = useStore((s) => s.recentRoutes);
  const homeLike = (alias) => /집/.test(alias);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <span className="flex items-center text-sm font-semibold text-zinc-700">
          저장한 장소
          {savedPlaces.length > 4 && (
            <Link href="/saved" className="ml-auto text-[0.8125rem] font-medium text-brand-ink underline-offset-2 hover:underline">
              전체 보기
            </Link>
          )}
        </span>
        {savedPlaces.length ? (
          <div className="flex flex-wrap gap-2">
            {savedPlaces.slice(0, 4).map((p) => {
              const Icon = homeLike(p.alias) ? House : MapPin;
              return (
                <Button key={p.id} variant="outline" size="sm" onClick={() => onPick(p)}>
                  <Icon size={16} aria-hidden="true" />
                  {p.alias}
                </Button>
              );
            })}
          </div>
        ) : (
          <p className="text-[0.8125rem] text-zinc-500">
            자주 가는 곳을 저장하면 여기서 바로 길을 찾을 수 있어요. 경로를 찾은 뒤 <b>도착지 저장</b>을 눌러 보세요.
          </p>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-zinc-700">최근 경로</span>
        {recentRoutes.length ? (
          recentRoutes.slice(0, 3).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => onPickRoute(r)}
              className="flex min-h-12 items-center gap-3 rounded-lg px-2 text-left hover:bg-zinc-50"
            >
              <Clock size={18} className="shrink-0 text-zinc-500" aria-hidden="true" />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-[0.9375rem] font-medium">{r.origin.name} → {r.destination.name}</span>
                <span className="text-[0.8125rem] text-zinc-500">{formatDateTime(r.searchedAt)}</span>
              </span>
            </button>
          ))
        ) : (
          <p className="text-[0.8125rem] text-zinc-500">아직 찾아본 경로가 없어요.</p>
        )}
      </div>
    </div>
  );
}

function LoadingCards() {
  return (
    <div className="flex flex-col gap-3" role="status" aria-label="경로를 찾는 중">
      {[0, 1].map((i) => (
        <div key={i} className="flex animate-pulse flex-col gap-3 rounded-xl border border-zinc-200 p-4">
          <div className="h-4 w-28 rounded bg-zinc-200" />
          <div className="h-7 w-20 rounded bg-zinc-200" />
          <div className="h-2.5 rounded-full bg-zinc-200" />
        </div>
      ))}
      <p className="text-sm text-zinc-500">경사와 계단을 확인하면서 길을 찾고 있어요…</p>
    </div>
  );
}

function ErrorState({ error, destination, onRetry }) {
  if (error.code === "TOO_CLOSE") return <TooClose destination={destination} />;
  if (error.code === "OUT_OF_SERVICE_AREA") {
    return (
      <div className="flex flex-col gap-2 rounded-xl border border-zinc-200 p-5">
        <MapPin size={24} className="text-brand-ink" aria-hidden="true" />
        <h2 className="text-lg font-bold">아직 이 지역은 안내하지 못해요</h2>
        <p className="text-[0.9375rem] text-zinc-600">지금은 <b>경기도 안양시</b> 안에서만 길을 찾을 수 있어요. 지원 지역은 차례로 늘려 갈게요.</p>
      </div>
    );
  }
  if (error.code === "OFFLINE") {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-5" role="alert">
        <WifiOff size={24} className="text-zinc-700" aria-hidden="true" />
        <h2 className="text-lg font-bold">인터넷이 끊겼어요</h2>
        <p className="text-[0.9375rem] text-zinc-600">
          연결되면 자동으로 다시 찾아요. 와이파이나 모바일 데이터가 켜져 있는지 확인해 주세요.
        </p>
        <Button variant="outline" onClick={onRetry} className="self-start">지금 다시 시도</Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-5" role="alert">
      <h2 className="text-lg font-bold">길을 찾지 못했어요</h2>
      <p className="text-[0.9375rem] text-zinc-600">{error.message}</p>
      <Button variant="outline" onClick={onRetry} className="self-start">다시 시도</Button>
    </div>
  );
}

/** 출발지와 도착지가 거의 같음: 찾을 길은 없지만 도착지는 저장할 수 있게 한다 */
function TooClose({ destination }) {
  const savedPlaces = useStore((s) => s.savedPlaces);
  const placeSaved = isPlaceSaved(savedPlaces, destination);
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-5" role="status">
      <MapPin size={24} className="text-brand-ink" aria-hidden="true" />
      <h2 className="text-lg font-bold">출발지와 도착지가 너무 가까워요</h2>
      <p className="text-[0.9375rem] text-zinc-600">바로 근처라 안내할 길이 없어요. 다른 곳을 찾으려면 출발지나 도착지를 바꿔 주세요.</p>
      {destination && (
        <Button variant="outline" className="self-start" disabled={placeSaved} onClick={() => savePlace(destination)}>
          {placeSaved ? "저장한 장소" : "도착지 저장"}
        </Button>
      )}
    </div>
  );
}

function Results({ data, selectedId, onSelect, condition, onRelax }) {
  // 경사는 맞는데 계단·장벽 때문에 조건에 안 맞을 수도 있다. 그때 경사 탓으로 안내하지 않는다
  const tooSteep = data.routes.filter((r) => r.maxSlopeLevel > condition.maxSlopeLevel).length;
  return (
    <div className="flex flex-col gap-3">
      {data.noMatchingRoute && (
        <div className="flex flex-col gap-3 rounded-xl border border-[#f3d3a8] bg-[#fff8ef] p-4" role="status">
          <div className="flex gap-2">
            <TriangleAlert size={20} className="mt-0.5 shrink-0 text-[#9a5a10]" aria-hidden="true" />
            <div>
              <h2 className="font-bold">조건에 맞는 길이 없어요</h2>
              <p className="text-sm text-zinc-700">
                {tooSteep === data.routes.length
                  ? `경사 ${condition.maxSlopeLevel}단계 이하로만 가는 길을 찾지 못했어요. 아래 길은 조건을 넘는 구간이 있어요.`
                  : "모든 조건에 맞는 길을 찾지 못했어요. 아래 길마다 표시한 이유를 확인해 주세요."}
              </p>
            </div>
          </div>
          {condition.maxSlopeLevel < 5 && tooSteep > 0 && (
            <Button variant="outline" size="sm" onClick={onRelax} className="self-start">
              경사 {condition.maxSlopeLevel + 1}단계까지 허용해서 다시 찾기
            </Button>
          )}
        </div>
      )}
      <h2 id="route-options-title" className="text-sm font-semibold text-zinc-700">추천 경로 {data.routes.length}개</h2>
      {/* 여러 경로 중 하나를 고르는 묶음: radio 로 읽히고 방향키로 옮겨 다닐 수 있다 */}
      <div role="radiogroup" aria-labelledby="route-options-title" className="flex flex-col gap-3">
        {data.routes.map((r, i) => {
          const selected = r.id === selectedId;
          const cautions = countCautions(r.sections);
          return (
            <button
              key={r.id}
              type="button"
              role="radio"
              aria-checked={selected}
              {...rovingProps({
                index: i,
                selectedIndex: data.routes.findIndex((x) => x.id === selectedId),
                count: data.routes.length,
                onSelect: (n) => onSelect(data.routes[n].id),
              })}
              onClick={() => onSelect(r.id)}
              className={cn(
                "flex flex-col gap-2.5 rounded-xl border p-4 text-left transition-colors",
                selected ? "border-2 border-brand bg-brand-soft/60" : "border-zinc-200 bg-white hover:bg-zinc-50",
              )}
            >
              <span className="flex items-center gap-2">
                {r.recommended && <Badge variant="brand">추천</Badge>}
                <span className="font-semibold">{r.label}</span>
              </span>
              <span className="flex items-baseline gap-2">
                <span className="text-2xl font-bold tracking-tight">{r.durationMin}분</span>
                <span className="text-sm text-zinc-500">{formatDistance(r.distanceM)}</span>
                <span className="ml-auto"><SlopeChip level={r.maxSlopeLevel} /></span>
              </span>
              <span className="flex flex-col gap-1.5">
                <SlopeBar sections={r.sections} />
                <ReliabilityLegend sections={r.sections} />
              </span>
              <span className="flex flex-wrap gap-1.5">
                <Badge>최대 경사 {r.maxSlopeLevel}단계</Badge>
                <Badge>{r.stairsCount ? `계단 ${r.stairsCount}곳` : "계단 없음"}</Badge>
              </span>
              {r.warnings.map((w) => (
                <span key={w} className="flex items-center gap-1.5 text-sm font-semibold text-[#a3302a]">
                  <TriangleAlert size={16} aria-hidden="true" />
                  {w}
                </span>
              ))}
              {cautions > 0 && (
                <span className="flex items-center gap-1.5 text-sm font-semibold text-[#8a4b0f]">
                  <TriangleAlert size={16} className="shrink-0" aria-hidden="true" />
                  짧은 급경사가 있을 수 있는 곳 {cautions}곳
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="flex gap-2 rounded-lg bg-zinc-100 p-3 text-[0.8125rem] text-zinc-600">
        <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          <b>확인됨</b>은 현장이나 공공데이터로 확인한 구간, <b>추정</b>(빗금)은 고도 데이터로 계산한 구간이라 실제와 조금 다를 수 있어요.{" "}
          <b>짧은 급경사</b>는 평균 경사는 내 조건에 맞지만 짧게 재면 더 가파르게 나온 곳이에요. 실제와 다르면{" "}
          <Link href="/my/report" className="font-semibold text-brand-ink underline underline-offset-2">제보해 주세요</Link>.
        </span>
      </p>
    </div>
  );
}

function RouteSteps({ route, origin, destination, condition }) {
  const savedPlaces = useStore((s) => s.savedPlaces);
  const savedRoutes = useStore((s) => s.savedRoutes);
  const placeSaved = isPlaceSaved(savedPlaces, destination);
  const routeSaved = isRouteSaved(savedRoutes, origin, destination);
  return (
    <section aria-label="가는 길 안내" className="flex flex-col gap-2 border-t border-zinc-200 pt-4">
      <RouteGuide route={route} origin={origin} destination={destination} condition={condition} />
      <div className="flex gap-2">
        <Button
          variant="primary"
          size="lg"
          className="flex-1"
          disabled={routeSaved}
          onClick={() => saveRoute({ origin, destination, route })}
        >
          {routeSaved ? <BookmarkCheck size={20} aria-hidden="true" /> : <Bookmark size={20} aria-hidden="true" />}
          {routeSaved ? "저장한 경로" : "이 경로 저장"}
        </Button>
        <Button variant="outline" size="lg" disabled={placeSaved} onClick={() => savePlace(destination)}>
          {placeSaved ? "저장한 장소" : "도착지 저장"}
        </Button>
      </div>
      <p className="text-[0.8125rem] text-zinc-500" role="status">
        {routeSaved ? (
          <>저장한 경로는 <Link href="/saved?tab=routes" className="font-semibold text-brand-ink underline underline-offset-2">저장</Link> 메뉴에서 볼 수 있어요.</>
        ) : null}
      </p>
      {!routeSaved && <StorageNote />}
    </section>
  );
}

function SlopeLegend() {
  return (
    <div className="absolute right-3 top-3 z-10 flex flex-col gap-1 rounded-xl border border-zinc-200 bg-white/95 p-2 shadow-sm">
      <span className="px-1 text-xs font-semibold text-zinc-600">경사</span>
      {SLOPE_LEVELS.map((s) => (
        <span key={s.level} className="flex items-center gap-1.5 px-1 text-xs text-zinc-700">
          <span className="flex size-5 items-center justify-center rounded text-[0.6875rem] font-bold" style={{ background: s.color, color: s.text }}>{s.level}</span>
          <span className="hidden sm:inline">{s.name}</span>
        </span>
      ))}
      <span className="mt-1 flex items-center gap-1.5 border-t border-zinc-100 px-1 pt-1.5 text-xs text-zinc-700">
        <svg width="20" height="8" aria-hidden="true" className="shrink-0">
          <path d="M1 4H19" stroke="#71717a" strokeWidth="6" strokeLinecap="round" />
          <path d="M1 4H19" stroke="#fff" strokeWidth="2" strokeDasharray="3 3" />
        </svg>
        추정
      </span>
      <span className="flex items-center gap-1.5 px-1 text-xs text-zinc-700">
        <svg width="20" height="8" aria-hidden="true" className="shrink-0">
          <path d="M1 4H19" stroke="#d4d4d8" strokeWidth="6" strokeLinecap="round" />
          <path d="M1 4H19" stroke="#8a4b0f" strokeWidth="2" strokeDasharray="3 3" />
        </svg>
        <span><span className="hidden sm:inline">짧은 </span>급경사 주의</span>
      </span>
    </div>
  );
}
