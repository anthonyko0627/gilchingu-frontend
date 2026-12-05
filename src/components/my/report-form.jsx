"use client";

import { useState } from "react";
import { LocateFixed, MapPin, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { searchPlaces } from "@/lib/api";
import { REPORT_STATUS, REPORT_TYPES } from "@/lib/barrier";
import { DEFAULT_ORIGIN } from "@/lib/mock";
import { addReport, useHydrated, useStore } from "@/lib/store";
import { cn, formatDateTime } from "@/lib/utils";

const MAX = 500;

/**
 * 불편 구간 제보 (report 테이블: 종류, 위치, 내용).
 * 서버에 제보 API가 생기기 전까지는 이 기기에 접수 기록만 남긴다.
 */
export default function ReportForm() {
  const hydrated = useHydrated();
  const reports = useStore((s) => s.reports);
  const [type, setType] = useState(null);
  const [place, setPlace] = useState(null); // { name, lat, lng }
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  function submit(e) {
    e.preventDefault();
    if (!type) return setError("어떤 불편인지 골라 주세요.");
    if (!place) return setError("어디인지 장소를 골라 주세요.");
    if (!content.trim()) return setError("내용을 적어 주세요.");
    addReport({ type, placeName: place.name, lat: place.lat, lng: place.lng, content: content.trim() });
    setType(null);
    setPlace(null);
    setContent("");
    setError("");
    setDone(true);
  }

  return (
    <div className="flex flex-col gap-4">
      <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold text-zinc-700">어떤 불편인가요?</legend>
          <div role="radiogroup" aria-label="제보 종류" className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
            {REPORT_TYPES.map((t) => {
              const on = type === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => { setType(t.value); setDone(false); }}
                  className={cn(
                    "flex min-h-12 items-center gap-2 rounded-xl border px-3 py-2 text-left text-[0.875rem] font-semibold transition-colors",
                    on ? "border-2 border-brand bg-brand-soft text-brand-ink" : "border-zinc-200 hover:bg-zinc-50",
                  )}
                >
                  <t.icon size={18} className="shrink-0" aria-hidden="true" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <PlacePicker value={place} onChange={(p) => { setPlace(p); setDone(false); }} />

        <Field label="자세한 내용" hint={`${content.length}/${MAX}자`}>
          <textarea
            value={content}
            maxLength={MAX}
            rows={4}
            onChange={(e) => { setContent(e.target.value); setDone(false); }}
            placeholder="예: 정문 앞 경사로가 표시보다 훨씬 가팔라요. 휠체어로 혼자 오르기 어려워요."
            className={cn(inputClass, "h-auto py-2.5 leading-relaxed")}
          />
        </Field>

        {error && <p role="alert" className="text-sm font-semibold text-[#a3302a]">{error}</p>}
        <div className="flex items-center gap-3">
          <Button type="submit" size="lg">제보하기</Button>
          <span role="status" className="text-sm font-semibold text-brand-ink">{done ? "제보를 접수했어요. 고마워요!" : ""}</span>
        </div>
      </form>

      {hydrated && reports.length > 0 && (
        <section aria-labelledby="my-reports" className="flex flex-col gap-2 border-t border-zinc-100 pt-4">
          <h3 id="my-reports" className="text-sm font-semibold text-zinc-700">내 제보 {reports.length}건</h3>
          <ul className="flex flex-col gap-2">
            {reports.map((r) => {
              const status = REPORT_STATUS[r.status] || REPORT_STATUS.RECEIVED;
              const label = REPORT_TYPES.find((t) => t.value === r.type)?.label;
              return (
                <li key={r.id} className="flex flex-col gap-1 rounded-xl bg-zinc-50 p-3">
                  <span className="flex items-center gap-2">
                    <span className="flex-1 font-semibold">{r.placeName}</span>
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </span>
                  <span className="text-[0.8125rem] text-zinc-500">{label} · {formatDateTime(r.createdAt)}</span>
                  <span className="line-clamp-2 text-[0.875rem] text-zinc-700">{r.content}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

/** 제보 위치 고르기: 장소 검색 또는 현재 위치 */
function PlacePicker({ value, onChange }) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState(null);
  const [status, setStatus] = useState("");

  async function search() {
    if (!query.trim()) return;
    setStatus("찾는 중…");
    try {
      const result = await searchPlaces(query, DEFAULT_ORIGIN);
      setItems(result);
      setStatus(result.length ? "" : "검색 결과가 없어요. 지금은 경기도 안양시 안의 장소만 찾을 수 있어요.");
    } catch {
      setItems([]);
      setStatus("검색하지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
  }

  function locate() {
    if (!navigator.geolocation) return setStatus("이 기기에서는 위치를 확인할 수 없어요.");
    setStatus("위치를 확인하는 중…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({ name: "내가 있는 곳", lat: pos.coords.latitude, lng: pos.coords.longitude });
        setStatus("");
      },
      () => setStatus("위치 권한이 꺼져 있어요. 장소 이름으로 검색해 주세요."),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  if (value) {
    return (
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-zinc-700">어디인가요?</span>
        <div className="flex min-h-12 items-center gap-2 rounded-lg border border-brand bg-brand-soft/60 pl-3">
          <MapPin size={18} className="shrink-0 text-brand-ink" aria-hidden="true" />
          <span className="flex-1 font-semibold">{value.name}</span>
          <Button variant="ghost" size="icon" aria-label="장소 다시 고르기" onClick={() => onChange(null)}>
            <X size={18} aria-hidden="true" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="report-place" className="text-sm font-semibold text-zinc-700">어디인가요?</label>
      <div className="flex gap-2">
        <input
          id="report-place"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              search();
            }
          }}
          placeholder="장소 이름 (예: 평촌중앙공원)"
          className={inputClass}
        />
        <Button variant="outline" size="icon" className="size-12" aria-label="장소 검색" onClick={search}>
          <Search size={18} aria-hidden="true" />
        </Button>
        <Button variant="outline" size="icon" className="size-12" aria-label="지금 있는 곳으로 정하기" onClick={locate}>
          <LocateFixed size={18} aria-hidden="true" />
        </Button>
      </div>
      {status && <p role="status" className="text-[0.8125rem] text-zinc-600">{status}</p>}
      {items?.length > 0 && (
        <ul className="flex flex-col overflow-hidden rounded-xl border border-zinc-200" aria-label="검색 결과">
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
