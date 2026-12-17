"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Camera, CircleCheck, Inbox, LoaderCircle, MapPinned, ShieldAlert, ShieldCheck } from "lucide-react";
import StatusScreen, { ButtonLink } from "@/components/common/status-screen";
import { USE_MOCK } from "@/lib/auth";
import { getAdminReports, handleReport, importOsmBarriers } from "@/lib/api";
import ReportPhoto from "@/components/common/report-photo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, Field, inputClass } from "@/components/ui/field";
import { BARRIER_TYPES, REPORT_STATUS, REPORT_TO_BARRIER, REPORT_TYPE_SHORT } from "@/lib/barrier";
import { SAMPLE_REPORTS } from "@/lib/mock";
import { updateReportStatus, useHydrated, useStore } from "@/lib/store";
import { rovingProps } from "@/lib/roving";
import { cn, formatDateTime } from "@/lib/utils";
import { SlopeChip } from "@/components/slope-bar";
import { levelOfPercent } from "@/lib/slope";

const STATUS_ORDER = ["RECEIVED", "CHECKING", "APPLIED", "REJECTED"];
const FILTERS = [{ key: "ALL", label: "전체" }, ...STATUS_ORDER.map((k) => ({ key: k, label: REPORT_STATUS[k].label }))];

/** 서버 응답(AdminReportResponse) → 화면 모양 */
const fromServer = (x) => ({
  ...x.report,
  no: x.report.id,
  reporter: x.reporterName || x.reporterEmail || `회원 ${x.memberId}`,
  handlerName: x.handlerName,
  server: true,
});

/**
 * 관리자 · 제보 관리.
 * - 실제 서버 모드: 서버 제보 목록(GET /api/admin/reports)을 보여주고 처리도 서버에서 한다 (PATCH).
 * - 가짜 데이터 모드: 이 기기에서 접수한 제보 + 예시 제보. 예시 제보의 상태는 화면을 새로 열면 처음으로 돌아간다.
 */
export default function AdminPage() {
  const hydrated = useHydrated();
  const myReports = useStore((s) => s.reports);
  const session = useStore((s) => s.session);
  const [sampleStatus, setSampleStatus] = useState({});
  const [filter, setFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState(SAMPLE_REPORTS[0].id);
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const serverMode = !USE_MOCK;
  const isAdmin = session?.role === "ADMIN";
  const [serverReports, setServerReports] = useState(null); // null = 불러오는 중
  const [loadError, setLoadError] = useState("");

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const list = (await getAdminReports()).map(fromServer);
      setServerReports(list);
      setSelectedId((id) => (list.some((r) => r.id === id) ? id : list[0]?.id ?? null));
    } catch (e) {
      setServerReports([]);
      setLoadError(e?.message || "제보 목록을 불러오지 못했어요.");
    }
  }, []);

  useEffect(() => {
    if (serverMode && hydrated && isAdmin) load();
  }, [serverMode, hydrated, isAdmin, load]);

  const localReports = useMemo(() => {
    const mine = (hydrated ? myReports : []).map((r, i) => ({
      ...r, no: 100 + myReports.length - i, hasPhoto: !!r.photo, reporter: "이 기기", mine: true,
    }));
    const samples = SAMPLE_REPORTS.map((r) => ({ ...r, ...sampleStatus[r.id] }));
    return [...mine, ...samples];
  }, [hydrated, myReports, sampleStatus]);
  const reports = serverMode ? serverReports || [] : localReports;

  const counts = Object.fromEntries(STATUS_ORDER.map((k) => [k, reports.filter((r) => r.status === k).length]));
  const shown = reports.filter((r) => filter === "ALL" || r.status === filter);
  const selected = reports.find((r) => r.id === selectedId);

  /** adminMemo: 제보자에게 보이는 처리 메모 (undefined 면 그대로 둔다) */
  // 실제 서버를 쓸 때는 관리자만 (가짜 데이터 모드에서는 화면 확인용으로 누구나 볼 수 있다)
  if (!USE_MOCK && hydrated && session?.role !== "ADMIN") {
    return (
      <StatusScreen
        icon={ShieldAlert}
        code="403"
        title="관리자만 볼 수 있어요"
        actions={session ? <ButtonLink href="/">길 찾기로 가기</ButtonLink> : <ButtonLink href="/login">관리자 계정으로 로그인</ButtonLink>}
      >
        {session ? `${session.name} 님 계정에는 관리자 권한이 없어요.` : "제보 관리는 관리자 계정으로 로그인해야 볼 수 있어요."}
      </StatusScreen>
    );
  }

  /**
   * 처리 상태 바꾸기. extra: APPLIED 일 때 { barrier } 또는 { slopePercent } (경사 제보)
   * 서버 모드면 PATCH /api/admin/reports/{id} 후 응답으로 목록을 바꾼다.
   */
  async function changeStatus(report, status, note, adminMemo, extra = {}) {
    setActionError("");
    if (report.server) {
      try {
        const res = await handleReport(report.id, { status, memo: adminMemo || undefined, ...extra });
        setServerReports((list) => list.map((r) => (r.id === report.id ? fromServer(res) : r)));
        setMessage(note);
      } catch (e) {
        setMessage("");
        setActionError(e?.message || "처리하지 못했어요. 잠시 후 다시 시도해 주세요.");
      }
      return;
    }
    if (report.mine) updateReportStatus(report.id, status, adminMemo);
    else {
      setSampleStatus((s) => ({
        ...s,
        [report.id]: { status, adminMemo: adminMemo === undefined ? report.adminMemo : adminMemo || null },
      }));
    }
    setMessage(note);
  }

  return (
    <main className="mx-auto flex w-full max-w-[75rem] flex-1 flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <div className="flex flex-col gap-1">
        <span className="inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-brand-ink">
          <ShieldCheck size={16} aria-hidden="true" />
          관리자
        </span>
        <h1 className="text-2xl font-bold tracking-tight">제보 관리</h1>
        <p className="text-[0.9375rem] text-zinc-600">제보를 확인하고, 반영할 제보는 이동장벽 정보로 등록해요.</p>
      </div>

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="처리 상태별 제보 수">
        {STATUS_ORDER.map((k) => (
          <li key={k} className="flex flex-col gap-1 rounded-xl border border-zinc-200 bg-white p-4 shadow-xs">
            <span className="text-[0.8125rem] text-zinc-500">{REPORT_STATUS[k].label}</span>
            <span className="text-2xl font-bold tabular-nums">{counts[k]}</span>
          </li>
        ))}
      </ul>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <Card className="min-w-0 gap-4 overflow-hidden p-0">
          <div role="tablist" aria-label="처리 상태 거르기" className="no-scrollbar flex gap-1 overflow-x-auto border-b border-zinc-200 px-3 pt-3">
            {FILTERS.map((f, i) => (
              <button
                key={f.key}
                id={`report-tab-${f.key}`}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                aria-controls="report-panel"
                {...rovingProps({
                  index: i,
                  selectedIndex: FILTERS.findIndex((x) => x.key === filter),
                  count: FILTERS.length,
                  onSelect: (n) => setFilter(FILTERS[n].key),
                  role: "tab",
                  orientation: "horizontal",
                })}
                onClick={() => setFilter(f.key)}
                className={cn(
                  "-mb-px h-11 shrink-0 border-b-2 px-3 text-[0.9375rem] font-semibold transition-colors",
                  filter === f.key ? "border-brand-strong text-zinc-900" : "border-transparent text-zinc-500 hover:text-zinc-900",
                )}
              >
                {f.label}
                <span className="ml-1 text-[0.8125rem] font-medium text-zinc-400">{f.key === "ALL" ? reports.length : counts[f.key]}</span>
              </button>
            ))}
          </div>

          <div id="report-panel" role="tabpanel" aria-labelledby={`report-tab-${filter}`}>
            {serverMode && serverReports === null ? (
              <div className="flex flex-col gap-2 p-5" role="status" aria-label="불러오는 중">
                {[0, 1, 2].map((i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-zinc-100" />)}
              </div>
            ) : loadError ? (
              <div role="alert" className="flex flex-col items-center gap-3 p-8 text-center">
                <p className="text-[0.9375rem] text-zinc-600">{loadError}</p>
                <Button variant="outline" onClick={() => { setServerReports(null); load(); }}>다시 시도</Button>
              </div>
            ) : shown.length === 0 ? (
              <div className="p-5">
                <EmptyState icon={Inbox} title="이 상태의 제보가 없어요" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[40rem] text-left text-[0.875rem]">
                  <caption className="sr-only">제보 목록. 줄을 누르면 오른쪽에서 자세히 볼 수 있어요.</caption>
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-[0.8125rem] text-zinc-500">
                      <th scope="col" className="whitespace-nowrap px-4 py-2.5 font-semibold">번호</th>
                      <th scope="col" className="whitespace-nowrap px-2 py-2.5 font-semibold">유형</th>
                      <th scope="col" className="whitespace-nowrap px-2 py-2.5 font-semibold">내용</th>
                      <th scope="col" className="whitespace-nowrap px-2 py-2.5 font-semibold">사진</th>
                      <th scope="col" className="whitespace-nowrap px-2 py-2.5 font-semibold">제보일시</th>
                      <th scope="col" className="whitespace-nowrap px-4 py-2.5 font-semibold">처리상태</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((r) => {
                      const on = r.id === selectedId;
                      return (
                        <tr
                          key={r.id}
                          onClick={() => { setSelectedId(r.id); setMessage(""); setActionError(""); }}
                          className={cn("cursor-pointer border-b border-zinc-100 last:border-0", on ? "bg-brand-soft/60" : "hover:bg-zinc-50")}
                        >
                          <td className="px-4 py-3 tabular-nums text-zinc-500">
                            <button type="button" aria-pressed={on} aria-label={`제보 ${r.no} 자세히 보기`} className="font-semibold text-zinc-900 underline-offset-2 hover:underline" onClick={() => setSelectedId(r.id)}>
                              {r.no}
                            </button>
                          </td>
                          <td className="whitespace-nowrap px-2 py-3 font-semibold">{REPORT_TYPE_SHORT[r.type]}</td>
                          <td className="max-w-64 truncate px-2 py-3 text-zinc-700">{r.content}</td>
                          <td className="px-2 py-3 text-zinc-500">{r.hasPhoto ? "있음" : "없음"}</td>
                          <td className="whitespace-nowrap px-2 py-3 tabular-nums text-zinc-500">{formatDateTime(r.createdAt)}</td>
                          <td className="px-4 py-3"><Badge variant={REPORT_STATUS[r.status].variant}>{REPORT_STATUS[r.status].label}</Badge></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Card>

        {selected && (
          <ReportDetail key={`${selected.id}-${selected.status}`} report={selected} message={message} error={actionError} onChange={changeStatus} />
        )}
      </div>

      {serverMode && <OsmImportCard />}
    </main>
  );
}

function ReportDetail({ report, message, error, onChange }) {
  const [barrierType, setBarrierType] = useState(REPORT_TO_BARRIER[report.type]);
  const [available, setAvailable] = useState(!["ELEVATOR_BROKEN", "CONSTRUCTION"].includes(report.type));
  const [placeName, setPlaceName] = useState(report.placeName || "");
  const [detail, setDetail] = useState(report.content);
  const [memo, setMemo] = useState(report.adminMemo || "");
  const [memoError, setMemoError] = useState("");
  // 경사 제보는 이동장벽 대신 "확인된 경사"로 반영한다 (백엔드: APPLIED 일 때 slopePercent 필수)
  const steep = report.type === "STEEP";
  const [slopePercent, setSlopePercent] = useState("");
  const [slopeError, setSlopeError] = useState("");
  const slopeValid = slopePercent !== "" && Number(slopePercent) >= 0 && Number(slopePercent) <= 100;
  const done = report.status === "APPLIED" || report.status === "REJECTED";

  return (
    <Card aria-labelledby="detail-title" className="lg:sticky lg:top-20">
      <div className="flex items-start gap-2">
        <h2 id="detail-title" className="flex-1 text-lg font-bold">
          제보 {report.no} · {REPORT_TYPE_SHORT[report.type]}
        </h2>
        <Badge variant={REPORT_STATUS[report.status].variant}>{REPORT_STATUS[report.status].label}</Badge>
      </div>
      <p className="text-[0.9375rem]">{report.content}</p>
      <p className="flex flex-wrap items-center gap-x-1.5 text-[0.8125rem] text-zinc-500">
        <span>{report.placeName}</span>·<span>제보자 {report.reporter}</span>·<span>{formatDateTime(report.createdAt)}</span>
        {report.hasPhoto && (<>·<span className="inline-flex items-center gap-1"><Camera size={14} aria-hidden="true" />사진 1장</span></>)}
      </p>
      {report.photo || (report.server && report.hasPhoto) ? (
        <div className="overflow-hidden rounded-xl border border-zinc-200">
          <ReportPhoto report={report} alt={`제보 ${report.no} 현장 사진`} className="max-h-64 min-h-24 w-full object-cover" />
        </div>
      ) : report.hasPhoto ? (
        <p className="flex items-center gap-2 rounded-xl bg-zinc-100 p-3 text-[0.8125rem] text-zinc-500">
          <Camera size={16} aria-hidden="true" />
          예시 제보라 사진 파일은 없어요. 제보 API가 연결되면 여기에 사진이 보여요.
        </p>
      ) : null}

      {error && <p role="alert" className="rounded-lg bg-[#fdecea] p-3 text-[0.875rem] font-semibold text-[#a3302a]">{error}</p>}
      {message && (
        <p role="status" className="flex items-center gap-2 rounded-lg bg-brand-soft p-3 text-[0.875rem] font-semibold text-brand-ink">
          <CircleCheck size={18} aria-hidden="true" />
          {message}
        </p>
      )}

      {report.status === "RECEIVED" && (
        <Button variant="outline" onClick={() => onChange(report, "CHECKING", "확인 중으로 바꿨어요.")}>확인 시작하기</Button>
      )}

      {!done && (
        <form
          className="flex flex-col gap-4 border-t border-zinc-200 pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (steep) {
              if (!slopeValid) return setSlopeError("현장에서 잰 경사도를 0~100 사이 숫자로 넣어 주세요.");
              return onChange(report, "APPLIED", `반영했어요. 경사 ${levelOfPercent(Number(slopePercent))}단계로 확인됨 처리돼요.`, memo.trim(), {
                slopePercent: Number(slopePercent),
              });
            }
            onChange(report, "APPLIED", report.server ? "반영했어요. 이동장벽으로 등록돼서 경로 안내에 바로 쓰여요." : "반영했어요. 이동장벽 API가 연결되면 경로 안내에 바로 쓰여요.", memo.trim(), {
              barrier: { type: barrierType, placeName: placeName.trim() || undefined, detail: detail.trim() || undefined, available },
            });
          }}
        >
          {steep ? (
            <>
              <h3 className="font-bold">확인된 경사로 등록</h3>
              <p className="text-[0.8125rem] text-zinc-600">
                현장에서 잰 경사도를 넣으면, 이 위치를 지나는 경로 구간이 "추정" 대신 "확인됨"으로 바뀌어요.
              </p>
              <Field label="현장에서 잰 경사도 (%)" hint="100m를 갈 때 올라가는 높이(m). 예: 1/12 경사로는 8.3">
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  step={0.1}
                  className={cn(inputClass, slopeError && "border-[#a3302a]")}
                  value={slopePercent}
                  aria-invalid={!!slopeError}
                  onChange={(e) => { setSlopePercent(e.target.value); setSlopeError(""); }}
                />
              </Field>
              {slopeValid && (
                <p className="flex items-center gap-2 text-[0.875rem] text-zinc-700">
                  이 값은 <SlopeChip level={levelOfPercent(Number(slopePercent))} /> 이에요.
                </p>
              )}
              {slopeError && <p role="alert" className="text-sm font-semibold text-[#a3302a]">{slopeError}</p>}
            </>
          ) : (
            <>
              <h3 className="font-bold">이동장벽으로 등록</h3>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 text-sm font-semibold text-zinc-700">장벽 유형</legend>
              <div className="flex flex-wrap gap-2">
                {Object.entries(BARRIER_TYPES).map(([k, t]) => (
                  <label key={k} className={cn("inline-flex h-10 cursor-pointer items-center rounded-full border px-3.5 text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand", barrierType === k ? "border-brand bg-brand-soft text-brand-ink" : "border-zinc-200 text-zinc-600")}>
                    <input type="radio" name="barrier-type" value={k} checked={barrierType === k} onChange={() => setBarrierType(k)} className="sr-only" />
                    {t.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 text-sm font-semibold text-zinc-700">이용 가능 여부</legend>
              <div className="grid grid-cols-2 gap-2">
                {[[false, "이용 불가"], [true, "이용 가능"]].map(([v, label]) => (
                  <label key={label} className={cn("flex h-11 cursor-pointer items-center justify-center rounded-lg border text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand", available === v ? "border-2 border-brand bg-brand-soft text-brand-ink" : "border-zinc-200 text-zinc-600")}>
                    <input type="radio" name="available" checked={available === v} onChange={() => setAvailable(v)} className="sr-only" />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="장소명">
              <input className={inputClass} value={placeName} maxLength={100} onChange={(e) => setPlaceName(e.target.value)} />
            </Field>
            <Field label="상세 내용" hint="계단 수, 단차 높이(cm), 고장 기간 등">
              <textarea className={cn(inputClass, "h-24 resize-y py-2.5")} value={detail} maxLength={500} onChange={(e) => setDetail(e.target.value)} />
            </Field>
            </>
          )}
          <Field label="처리 메모 (제보자에게 보여요)" hint="반려할 때는 이유를 꼭 적어 주세요. 예: 현장 확인 결과 옆에 경사로가 있어요.">
            <textarea
              className={cn(inputClass, "h-20 resize-y py-2.5", memoError && "border-[#a3302a]")}
              value={memo}
              maxLength={500}
              aria-invalid={!!memoError}
              onChange={(e) => { setMemo(e.target.value); setMemoError(""); }}
            />
          </Field>
          {memoError && <p role="alert" className="text-sm font-semibold text-[#a3302a]">{memoError}</p>}
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Button type="submit">반영하고 등록</Button>
            <Button
              variant="outline"
              onClick={() => {
                if (!memo.trim()) return setMemoError("반려 이유를 적어 주세요. 제보자에게 그대로 보여요.");
                onChange(report, "REJECTED", "반려했어요. 처리 메모가 제보자에게 보여요.", memo.trim());
              }}
            >
              반려
            </Button>
          </div>
        </form>
      )}
      {done && report.adminMemo && (
        <div className="flex flex-col gap-1 rounded-lg bg-zinc-100 p-3">
          <span className="text-[0.8125rem] font-semibold text-zinc-600">처리 메모</span>
          <p className="text-[0.875rem] text-zinc-800">{report.adminMemo}</p>
        </div>
      )}
      {done && !report.server && (
        <Button variant="ghost" className="self-start" onClick={() => onChange(report, "CHECKING", "다시 확인 중으로 돌렸어요.")}>
          처리 취소
        </Button>
      )}
    </Card>
  );
}

/**
 * OpenStreetMap 계단·엘리베이터·턱 다시 가져오기.
 * 예전에 가져온 OSM 데이터는 지우고 새로 넣는다 (공공데이터·제보로 등록한 장벽은 그대로).
 */
function OsmImportCard() {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  async function run() {
    setRunning(true);
    setError("");
    setResult(null);
    try {
      setResult(await importOsmBarriers());
    } catch (e) {
      setError(e?.message || "가져오지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <Card className="flex flex-col gap-4 p-5" aria-labelledby="osm-title">
      <div className="flex flex-col gap-1">
        <h2 id="osm-title" className="flex items-center gap-2 text-lg font-bold">
          <MapPinned size={20} aria-hidden="true" />
          이동장벽 데이터 · OpenStreetMap
        </h2>
        <p className="text-[0.9375rem] text-zinc-600">
          안양시 안의 계단·엘리베이터·턱 정보를 OpenStreetMap에서 새로 가져와요. 예전에 가져온 OSM 정보는 지우고 바꾸며,
          공공데이터나 제보로 등록한 장벽은 그대로 둬요. 이름까지 찾느라 1~3분쯤 걸려요.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={run} disabled={running} aria-describedby="osm-status">
          {running && <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />}
          {running ? "가져오는 중…" : "OpenStreetMap에서 다시 가져오기"}
        </Button>
        <p id="osm-status" role="status" aria-live="polite" className="text-[0.9375rem]">
          {result && (
            <span className="font-semibold text-brand-ink">
              계단 {result.stairs}곳 · 엘리베이터 {result.elevators}곳 · 턱 {result.curbs}곳을 가져왔어요 (예전 {result.deletedBefore}곳 바꿈)
            </span>
          )}
          {error && <span role="alert" className="font-semibold text-[#a3302a]">{error}</span>}
        </p>
      </div>
      <p className="text-xs text-zinc-500">
        데이터: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">© OpenStreetMap 기여자</a> (ODbL)
      </p>
    </Card>
  );
}
