"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Camera, ImagePlus, LocateFixed, MapPin, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldError, inputClass } from "@/components/ui/field";
import { searchPlaces } from "@/lib/api";
import { isOffline } from "@/lib/network";
import { REPORT_STATUS, REPORT_TYPES } from "@/lib/barrier";
import { DEFAULT_ORIGIN } from "@/lib/mock";
import { addReport, isServerMode, useHydrated, useStore } from "@/lib/store";
import { USE_MOCK } from "@/lib/auth";
import ReportPhoto from "@/components/common/report-photo";
import { shrinkImage } from "@/lib/image";
import { rovingProps } from "@/lib/roving";
import { cn, formatDateTime } from "@/lib/utils";

const MAX = 500;
const PHOTO_MAX_MB = 10;

/**
 * 불편 구간 제보 (report 테이블: 종류, 위치, 내용, 사진).
 * 로그인했으면 서버로 보내고(POST /api/reports), 가짜 데이터 모드에서 로그인 전이면 이 기기에만 남긴다.
 * 실제 서버 모드에서는 제보에 로그인이 필요하다 (백엔드가 로그인한 사람의 제보만 받음).
 */
export default function ReportForm() {
  const hydrated = useHydrated();
  const reports = useStore((s) => s.reports);
  const [type, setType] = useState(null);
  const [place, setPlace] = useState(null); // { name, lat, lng }
  const [content, setContent] = useState("");
  const [error, setError] = useState(""); // 로그인·전송 실패처럼 칸 하나에 속하지 않는 오류
  const [fieldErrors, setFieldErrors] = useState({}); // { type, place, content }
  const typeGroupRef = useRef(null);
  const contentRef = useRef(null);
  const clearFieldError = (key) => setFieldErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  const [photo, setPhoto] = useState(null); // 줄인 사진 data URL
  const [done, setDone] = useState("");
  const [sending, setSending] = useState(false);
  const session = useStore((s) => s.session);
  // 실제 서버 모드인데 로그인(토큰)이 없으면 제보를 보낼 수 없다
  const needLogin = hydrated && !USE_MOCK && !(session && isServerMode());

  async function submit(e) {
    e.preventDefault();
    if (needLogin) return setError("제보하려면 먼저 로그인해 주세요.");
    // 빠진 칸을 한 번에 모두 알려 주고, 첫 번째 빠진 칸으로 포커스를 옮긴다
    const errors = {};
    if (!type) errors.type = "어떤 불편인지 골라 주세요.";
    if (!place) errors.place = "어디인지 장소를 검색해서 골라 주세요.";
    if (!content.trim()) errors.content = "어떤 점이 불편한지 적어 주세요.";
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setError("");
      if (errors.type) typeGroupRef.current?.querySelector('[role="radio"][tabindex="0"]')?.focus();
      else if (errors.place) document.getElementById("report-place")?.focus();
      else contentRef.current?.focus();
      return;
    }
    setSending(true);
    setError("");
    let result;
    try {
      result = await addReport({ type, placeName: place.name, lat: place.lat, lng: place.lng, content: content.trim(), photo });
    } catch (err) {
      setSending(false);
      return setError(
        err?.code === "OFFLINE" ? "인터넷이 끊겨 있어요. 연결되면 다시 보내 주세요." : err?.message || "제보를 보내지 못했어요. 잠시 후 다시 시도해 주세요.",
      );
    }
    setSending(false);
    setDone(
      photo && !result.photoSaved
        ? "제보를 접수했어요. 이 기기 저장 공간이 모자라 사진은 빼고 저장했어요."
        : result.sent
          ? "제보를 보냈어요. 처리 결과는 아래 목록에서 볼 수 있어요."
          : "제보를 접수했어요. 고마워요!",
    );
    setType(null);
    setPlace(null);
    setContent("");
    setPhoto(null);
    setError("");
  }

  return (
    <div className="flex flex-col gap-4">
      {needLogin && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-brand-soft p-4 text-[0.9375rem] text-brand-ink">
          <span className="font-semibold">제보는 로그인한 뒤에 보낼 수 있어요.</span>
          <span className="text-[0.875rem]">처리 결과를 알려 드리기 위해서예요.</span>
          <Link href="/login" className="font-bold underline underline-offset-2">로그인하기</Link>
        </p>
      )}
      <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold text-zinc-700">어떤 불편인가요?</legend>
          <div
            ref={typeGroupRef}
            role="radiogroup"
            aria-label="제보 종류"
            aria-invalid={fieldErrors.type ? true : undefined}
            aria-describedby={fieldErrors.type ? "report-type-error" : undefined} className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
            {REPORT_TYPES.map((t, i) => {
              const on = type === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  {...rovingProps({
                    index: i,
                    selectedIndex: REPORT_TYPES.findIndex((x) => x.value === type),
                    count: REPORT_TYPES.length,
                    onSelect: (n) => { setType(REPORT_TYPES[n].value); setDone(""); clearFieldError("type"); },
                  })}
                  onClick={() => { setType(t.value); setDone(""); clearFieldError("type"); }}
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
          {fieldErrors.type && <FieldError id="report-type-error">{fieldErrors.type}</FieldError>}
        </fieldset>

        <PlacePicker value={place} error={fieldErrors.place} onChange={(p) => { setPlace(p); setDone(""); clearFieldError("place"); }} />

        <Field label="자세한 내용" hint={`${content.length}/${MAX}자`} error={fieldErrors.content}>
          <textarea
            ref={contentRef}
            value={content}
            maxLength={MAX}
            rows={4}
            onChange={(e) => { setContent(e.target.value); setDone(""); if (e.target.value.trim()) clearFieldError("content"); }}
            placeholder="예: 정문 앞 경사로가 표시보다 훨씬 가팔라요. 휠체어로 혼자 오르기 어려워요."
            className={cn(inputClass, "h-auto py-2.5 leading-relaxed")}
          />
        </Field>

        <PhotoPicker value={photo} onChange={(p) => { setPhoto(p); setDone(""); }} />

        {error && <p role="alert" className="text-sm font-semibold text-[#a3302a]">{error}</p>}
        <div className="flex items-center gap-3">
          <Button type="submit" size="lg" disabled={sending}>{sending ? "보내는 중…" : "제보하기"}</Button>
          <span role="status" className="text-sm font-semibold text-brand-ink">{done}</span>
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
                <li key={r.id} className="flex gap-3 rounded-xl bg-zinc-50 p-3">
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex items-center gap-2">
                      <span className="flex-1 font-semibold">{r.placeName}</span>
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </span>
                    <span className="text-[0.8125rem] text-zinc-500">
                      {label} · {formatDateTime(r.createdAt)}
                      {(r.photo || r.hasPhoto) && <> · <span className="whitespace-nowrap"><Camera size={13} className="inline align-[-2px]" aria-hidden="true" /> 사진 1장</span></>}
                    </span>
                    <span className="line-clamp-2 text-[0.875rem] text-zinc-700">{r.content}</span>
                    {r.adminMemo && (
                      <span className="mt-1 rounded-lg border border-zinc-200 bg-white p-2.5 text-[0.875rem] text-zinc-700">
                        <span className="mr-1 font-semibold text-zinc-900">관리자 답변</span>
                        {r.adminMemo}
                      </span>
                    )}
                  </span>
                  <ReportPhoto report={r} className="size-16 shrink-0 rounded-lg object-cover" />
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
function PlacePicker({ value, error, onChange }) {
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
      setStatus(isOffline() ? "인터넷이 끊겨 있어요. 연결되면 다시 검색해 주세요." : "검색하지 못했어요. 잠시 후 다시 시도해 주세요.");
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
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "report-place-error" : undefined}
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
      {error && <FieldError id="report-place-error">{error}</FieldError>}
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

/** 사진 1장 첨부: 고르면 줄여서 미리 보여준다. 카메라로 바로 찍거나 앨범에서 고를 수 있다. */
function PhotoPicker({ value, onChange }) {
  const input = useRef(null);
  const [status, setStatus] = useState("");

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // 같은 사진을 다시 골라도 동작하게
    if (!file) return;
    if (!file.type.startsWith("image/")) return setStatus("사진 파일만 올릴 수 있어요.");
    if (file.size > PHOTO_MAX_MB * 1024 * 1024) return setStatus(`사진은 ${PHOTO_MAX_MB}MB까지 올릴 수 있어요.`);
    setStatus("사진을 준비하는 중…");
    try {
      onChange(await shrinkImage(file));
      setStatus("");
    } catch {
      setStatus("이 사진은 열 수 없어요. 다른 사진을 골라 주세요.");
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span id="report-photo-label" className="text-sm font-semibold text-zinc-700">
        사진 <span className="font-normal text-zinc-500">(선택, 1장)</span>
      </span>
      <input
        ref={input}
        type="file"
        accept="image/*"
        onChange={pick}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />
      {value ? (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 만든 미리보기 data URL */}
          <img src={value} alt="첨부한 사진 미리보기" className="size-24 rounded-xl border border-zinc-200 object-cover" />
          <div className="flex flex-col gap-2">
            <Button variant="outline" size="sm" onClick={() => input.current?.click()}>다른 사진</Button>
            <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
              <X size={16} aria-hidden="true" />
              사진 빼기
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          aria-describedby="report-photo-hint"
          onClick={() => input.current?.click()}
          className="flex min-h-20 items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 text-[0.9375rem] font-semibold text-zinc-600 hover:bg-zinc-50"
        >
          <ImagePlus size={20} aria-hidden="true" />
          사진 고르기 · 찍기
        </button>
      )}
      <span id="report-photo-hint" className="text-[0.8125rem] text-zinc-500">
        현장 사진이 있으면 더 빨리 확인할 수 있어요. 다른 사람의 얼굴이나 차량 번호는 나오지 않게 찍어 주세요.
      </span>
      {status && <p role="status" className="text-[0.8125rem] text-zinc-600">{status}</p>}
    </div>
  );
}
