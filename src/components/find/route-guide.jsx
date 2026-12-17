import { Footprints, MapPin, TriangleAlert } from "lucide-react";
import ElevatorIcon from "@/components/icons/elevator-icon";
import { SlopeChip } from "@/components/slope-bar";
import { BARRIER_TYPES } from "@/lib/barrier";
import { distanceByLevel, summarizeSteps } from "@/lib/route-steps.mjs";
import { slopeOf } from "@/lib/slope";
import { cn, formatDistance } from "@/lib/utils";

/**
 * 가는 길 안내: 단계별 경사 거리 요약 + 길 이름별로 묶은 안내.
 * 경사는 따로 나열하지 않고, 가파른 곳과 이동장벽만 그 길 아래에 표시한다 (추정·확인됨은 위 경로 카드의 막대에서 보여준다).
 */
export default function RouteGuide({ route, origin, destination, condition }) {
  // 보통(3단계)부터 알린다. 내 기준이 더 낮으면 그 기준을 넘는 단계부터
  const steps = summarizeSteps(route, Math.min(3, (condition?.maxSlopeLevel ?? 3) + 1));
  return (
    <div className="flex flex-col gap-4 pb-2">
      <div className="flex flex-col gap-2">
        <h2 className="font-bold">경사 요약</h2>
        <ul className="flex flex-wrap gap-x-4 gap-y-2 rounded-xl bg-zinc-50 p-3">
          {distanceByLevel(route.sections).map((s) => (
            <li key={s.level} className="inline-flex items-center gap-1.5">
              <SlopeChip level={s.level} />
              <span className="text-[0.8125rem] tabular-nums text-zinc-600">{formatDistance(s.distanceM)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="font-bold">가는 길</h2>
        <ol className="flex flex-col">
          <Endpoint label="출발" name={origin?.name} />
          {steps.map((s, i) => <GuideStep key={i} step={s} />)}
          <Endpoint label="도착" name={destination?.name} last />
        </ol>
      </div>
    </div>
  );
}

/** 왼쪽 세로선과 점이 있는 한 줄 */
function Row({ marker, last = false, children }) {
  return (
    <li className={cn("relative flex gap-3", !last && "pb-4")}>
      {!last && <span aria-hidden="true" className="absolute bottom-0 left-3 top-0 w-0.5 -translate-x-1/2 bg-zinc-200" />}
      <span aria-hidden="true" className="relative flex h-6 w-6 shrink-0 items-center justify-center">{marker}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}

function Endpoint({ label, name, last }) {
  return (
    <Row
      last={last}
      marker={last ? (
        <span className="flex size-6 items-center justify-center rounded-full bg-brand-strong text-white"><MapPin size={14} /></span>
      ) : (
        <span className="size-4 rounded-full border-4 border-brand-strong bg-white" />
      )}
    >
      <p className="text-[0.9375rem] leading-6">
        <span className="mr-2 text-[0.8125rem] font-semibold text-brand-ink">{label}</span>
        <span className="font-semibold">{name}</span>
      </p>
    </Row>
  );
}

function GuideStep({ step }) {
  const stairs = step.facility === "계단";
  const notes = [
    step.facility && step.facility !== step.title ? step.facility : null,
    step.crossings ? `횡단보도 ${step.crossings}번` : null,
  ].filter(Boolean);
  return (
    <Row
      marker={stairs ? (
        <span className="flex size-6 items-center justify-center rounded-full bg-[#a3302a] text-white"><Footprints size={14} /></span>
      ) : (
        <span className="size-2.5 rounded-full border-2 border-white bg-zinc-400 ring-2 ring-white" />
      )}
    >
      <div className="flex items-baseline gap-3 leading-6">
        <span className={cn("min-w-0 flex-1 text-[0.9375rem] font-medium", stairs && "font-semibold text-[#a3302a]")}>{step.title}</span>
        <span className="shrink-0 text-[0.8125rem] tabular-nums text-zinc-600">{formatDistance(step.distanceM)}</span>
      </div>
      {notes.length > 0 && <p className="text-[0.8125rem] text-zinc-500">{notes.join(" · ")}</p>}
      {step.steep && (
        <p className="mt-1 inline-flex items-center gap-1.5 rounded-md bg-[#fff4e5] px-2 py-1 text-[0.8125rem] font-semibold text-[#8a4b0f]">
          <TriangleAlert size={14} className="shrink-0" aria-hidden="true" />
          {slopeOf(step.steep.level).name} {step.steep.level}단계 · {formatDistance(step.steep.distanceM)}
        </p>
      )}
      {step.caution && (
        <p className="mt-1 flex w-fit items-center gap-1.5 rounded-md border border-dashed border-[#8a4b0f] px-2 py-1 text-[0.8125rem] font-semibold text-[#8a4b0f]">
          <TriangleAlert size={14} className="shrink-0" aria-hidden="true" />
          짧은 급경사가 있을 수 있어요
        </p>
      )}
      {step.elevators.map((b) => (
        <p key={b.id} className="mt-1 flex w-fit items-center gap-2 rounded-lg bg-brand-soft py-1.5 pl-1.5 pr-3 text-brand-ink">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-strong text-white"><ElevatorIcon size={26} aria-hidden="true" /></span>
          <span className="flex min-w-0 flex-col">
            <span className="text-[0.9375rem] font-semibold">근처에 엘리베이터 있음</span>
            {b.placeName && <span className="text-[0.8125rem] text-zinc-700">{b.placeName}</span>}
          </span>
        </p>
      ))}
      {step.barriers.map((b) => {
        const t = BARRIER_TYPES[b.type] || BARRIER_TYPES.ETC;
        return (
          <p key={b.id} className="mt-1 flex w-fit items-start gap-1.5 rounded-md bg-[#fdecea] px-2 py-1 text-[0.8125rem] font-semibold text-[#a3302a]">
            <t.icon size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              {t.label}{b.type === "ELEVATOR" && " 이용 불가"}
              {b.placeName && <span className="font-normal"> · {b.placeName}</span>}
            </span>
          </p>
        );
      })}
    </Row>
  );
}
