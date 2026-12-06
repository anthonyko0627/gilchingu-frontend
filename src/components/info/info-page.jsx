"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CircleCheck, CircleX, Info, Megaphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/field";
import BarrierMap, { BarrierLegend } from "@/components/info/barrier-map";
import { getBarriers, getSlopeLevels } from "@/lib/api";
import { BARRIER_TYPES, SOURCE_LABEL } from "@/lib/barrier";
import { SLOPE_LEVELS } from "@/lib/slope";
import { useStore } from "@/lib/store";
import { cn, formatDate } from "@/lib/utils";

const FILTERS = [{ key: "ALL", label: "전체" }, ...["ELEVATOR", "STAIRS", "CURB", "CONSTRUCTION"].map((k) => ({ key: k, label: BARRIER_TYPES[k].label }))];

export default function InfoPage() {
  const [levels, setLevels] = useState(SLOPE_LEVELS);
  const [barriers, setBarriers] = useState(null);
  const [filter, setFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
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

  const shown = (barriers || []).filter((b) => filter === "ALL" || b.type === filter);

  // 지도에서 표시를 누르면 목록의 그 항목으로 스크롤한다
  const selectFromMap = useCallback((id) => {
    setSelectedId(id);
    document.getElementById(`barrier-${id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);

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
            <p className="py-6 text-center text-[0.9375rem] text-zinc-500">이 종류의 정보가 아직 없어요.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-zinc-100" aria-live="polite">
              {shown.map((b) => {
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
