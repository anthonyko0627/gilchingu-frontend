"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bookmark, Clock, MapPin, Navigation, Pencil, Route, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState, Field, inputClass } from "@/components/ui/field";
import SlopeBar, { SlopeChip } from "@/components/slope-bar";
import { findHref } from "@/lib/route-link";
import {
  clearRecentRoutes, deletePlace, deleteRecentRoute, deleteRoute, renamePlace, renameRoute, useHydrated, useStore,
} from "@/lib/store";
import { cn, formatDateTime, formatDistance } from "@/lib/utils";

const TABS = [
  { key: "places", label: "장소", icon: MapPin },
  { key: "routes", label: "경로", icon: Route },
  { key: "recent", label: "최근", icon: Clock },
];

export default function SavedPage() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useHydrated();
  const tab = TABS.some((t) => t.key === params.get("tab")) ? params.get("tab") : "places";
  const { savedPlaces, savedRoutes, recentRoutes } = useStore();
  const counts = { places: savedPlaces.length, routes: savedRoutes.length, recent: recentRoutes.length };

  // 이름 바꾸기 / 삭제 확인 창
  const [dialog, setDialog] = useState(null); // { kind: "rename" | "delete", target, type }

  function selectTab(key) {
    router.replace(`${pathname}?tab=${key}`, { scroll: false });
  }

  function onTabKey(e, i) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
    selectTab(next.key);
    document.getElementById(`tab-${next.key}`)?.focus();
  }

  return (
    <main className="mx-auto flex w-full max-w-[75rem] flex-1 flex-col gap-5 px-4 py-6 md:px-8 md:py-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">저장</h1>
        <p className="text-[0.9375rem] text-zinc-600">자주 가는 장소와 경로를 모아 두고 바로 길을 찾아요.</p>
      </div>

      <div role="tablist" aria-label="저장 종류" className="grid grid-cols-3 gap-1 rounded-xl bg-zinc-100 p-1">
        {TABS.map((t, i) => {
          const on = tab === t.key;
          return (
            <button
              key={t.key}
              id={`tab-${t.key}`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={`panel-${t.key}`}
              tabIndex={on ? 0 : -1}
              onClick={() => selectTab(t.key)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={cn(
                "flex h-11 items-center justify-center gap-1.5 rounded-lg text-[0.9375rem] font-semibold transition-colors",
                on ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-900",
              )}
            >
              <t.icon size={18} aria-hidden="true" />
              {t.label}
              {hydrated && <span className="text-[0.8125rem] font-medium text-zinc-500">{counts[t.key]}</span>}
            </button>
          );
        })}
      </div>

      <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="flex flex-col gap-3">
        {!hydrated ? null : tab === "places" ? (
          <PlaceList items={savedPlaces} onRename={(p) => setDialog({ kind: "rename", type: "place", target: p })} onDelete={(p) => setDialog({ kind: "delete", type: "place", target: p })} />
        ) : tab === "routes" ? (
          <RouteList items={savedRoutes} onRename={(r) => setDialog({ kind: "rename", type: "route", target: r })} onDelete={(r) => setDialog({ kind: "delete", type: "route", target: r })} />
        ) : (
          <RecentList items={recentRoutes} onClear={() => setDialog({ kind: "clear" })} />
        )}
        {hydrated && (
          <p className="text-[0.8125rem] text-zinc-500">지금은 이 기기에만 저장돼요. 로그인 기능이 생기면 계정으로 옮길 수 있어요.</p>
        )}
      </div>

      <RenameDialog dialog={dialog?.kind === "rename" ? dialog : null} onClose={() => setDialog(null)} />
      <ConfirmDialog dialog={dialog} onClose={() => setDialog(null)} />
    </main>
  );
}

function ItemActions({ name, onRename, onDelete }) {
  return (
    <span className="flex shrink-0">
      <Button variant="ghost" size="icon" aria-label={`${name} 이름 바꾸기`} onClick={onRename}>
        <Pencil size={18} aria-hidden="true" />
      </Button>
      <Button variant="ghost" size="icon" aria-label={`${name} 삭제`} onClick={onDelete} className="text-[#a3302a] hover:bg-[#fdecea]">
        <Trash2 size={18} aria-hidden="true" />
      </Button>
    </span>
  );
}

function FindLink({ origin, destination }) {
  return (
    <Link
      href={findHref({ origin, destination })}
      className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg bg-brand-soft px-3 text-[0.9375rem] font-semibold text-brand-ink hover:bg-[#e6e0f7]"
    >
      <Navigation size={16} aria-hidden="true" />
      길 찾기
    </Link>
  );
}

function PlaceList({ items, onRename, onDelete }) {
  if (!items.length) {
    return (
      <EmptyState icon={Bookmark} title="저장한 장소가 없어요">
        길 찾기에서 경로를 찾은 뒤 <b>도착지 저장</b>을 누르면 여기에 모여요.
      </EmptyState>
    );
  }
  return (
    <ul className="flex flex-col divide-y divide-zinc-100 rounded-2xl border border-zinc-200 bg-white">
      {items.map((p) => (
        <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4">
          <MapPin size={20} className="shrink-0 text-brand-ink" aria-hidden="true" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-semibold">{p.alias}</span>
            <span className="truncate text-[0.8125rem] text-zinc-500">
              {p.alias !== p.name ? `${p.name} · ` : ""}{p.roadAddress || "주소 정보 없음"}
            </span>
          </span>
          <span className="flex items-center gap-1">
            <FindLink destination={p} />
            <ItemActions name={p.alias} onRename={() => onRename(p)} onDelete={() => onDelete(p)} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function RouteList({ items, onRename, onDelete }) {
  if (!items.length) {
    return (
      <EmptyState icon={Route} title="저장한 경로가 없어요">
        길 찾기에서 마음에 드는 경로를 골라 <b>이 경로 저장</b>을 눌러 보세요.
      </EmptyState>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {items.map((r) => (
        <li key={r.id} className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="flex items-start gap-2">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-semibold">{r.name}</span>
              <span className="truncate text-[0.8125rem] text-zinc-500">
                {r.origin.name} → {r.destination.name} · {formatDateTime(r.createdAt)} 저장
              </span>
            </span>
            <ItemActions name={r.name} onRename={() => onRename(r)} onDelete={() => onDelete(r)} />
          </div>
          <span className="flex items-baseline gap-2">
            <span className="text-xl font-bold">{r.durationMin}분</span>
            <span className="text-sm text-zinc-500">{formatDistance(r.distanceM)}</span>
            <span className="ml-auto"><SlopeChip level={r.maxSlopeLevel} /></span>
          </span>
          {r.sections?.length > 0 && <SlopeBar sections={r.sections} />}
          <div className="flex items-center gap-2">
            <span className="flex-1 text-[0.8125rem] text-zinc-500">길 상황이 바뀌었을 수 있어서 다시 찾아서 보여드려요.</span>
            <FindLink origin={r.origin} destination={r.destination} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function RecentList({ items, onClear }) {
  if (!items.length) {
    return <EmptyState icon={Clock} title="최근 찾은 경로가 없어요">길을 찾으면 최근 20개까지 여기에 남아요.</EmptyState>;
  }
  return (
    <>
      <div className="flex items-center">
        <span className="text-sm text-zinc-600">최근 20개까지 남아요</span>
        <Button variant="ghost" size="sm" className="ml-auto" onClick={onClear}>전체 지우기</Button>
      </div>
      <ul className="flex flex-col divide-y divide-zinc-100 rounded-2xl border border-zinc-200 bg-white">
        {items.map((r) => (
          <li key={r.id} className="flex items-center gap-3 p-4">
            <Clock size={20} className="shrink-0 text-zinc-500" aria-hidden="true" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-semibold">{r.origin.name} → {r.destination.name}</span>
              <span className="text-[0.8125rem] text-zinc-500">{formatDateTime(r.searchedAt)}</span>
            </span>
            <FindLink origin={r.origin} destination={r.destination} />
            <Button
              variant="ghost"
              size="icon"
              aria-label={`${r.origin.name}에서 ${r.destination.name} 기록 지우기`}
              onClick={() => deleteRecentRoute(r.id)}
            >
              <Trash2 size={18} aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
    </>
  );
}

function RenameDialog({ dialog, onClose }) {
  const current = dialog ? (dialog.type === "place" ? dialog.target.alias : dialog.target.name) : "";
  return (
    <Dialog open={!!dialog} onClose={onClose} title={dialog?.type === "place" ? "장소 이름 바꾸기" : "경로 이름 바꾸기"}>
      {dialog && <RenameForm key={dialog.target.id} dialog={dialog} initial={current} onClose={onClose} />}
    </Dialog>
  );
}

function RenameForm({ dialog, initial, onClose }) {
  const [value, setValue] = useState(initial);
  const trimmed = value.trim();
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!trimmed) return;
        (dialog.type === "place" ? renamePlace : renameRoute)(dialog.target.id, trimmed);
        onClose();
      }}
    >
      <Field label="이름" hint={`${trimmed.length}/30자 · 예: 우리 집, 병원 가는 길`}>
        <input autoFocus value={value} maxLength={30} onChange={(e) => setValue(e.target.value)} className={inputClass} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>취소</Button>
        <Button type="submit" disabled={!trimmed}>저장</Button>
      </div>
    </form>
  );
}

function ConfirmDialog({ dialog, onClose }) {
  const open = dialog?.kind === "delete" || dialog?.kind === "clear";
  let title = "";
  let description = "";
  let action = () => {};
  if (dialog?.kind === "delete") {
    const name = dialog.type === "place" ? dialog.target.alias : dialog.target.name;
    title = `'${name}'을(를) 삭제할까요?`;
    description = "삭제하면 되돌릴 수 없어요.";
    action = () => (dialog.type === "place" ? deletePlace : deleteRoute)(dialog.target.id);
  } else if (dialog?.kind === "clear") {
    title = "최근 경로를 모두 지울까요?";
    description = "저장한 장소와 경로는 그대로 남아요.";
    action = clearRecentRoutes;
  }
  return (
    <Dialog open={open} onClose={onClose} title={title} description={description}>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose} autoFocus>취소</Button>
        <Button
          className="bg-[#a3302a] hover:bg-[#87261f]"
          onClick={() => {
            action();
            onClose();
          }}
        >
          삭제
        </Button>
      </div>
    </Dialog>
  );
}
