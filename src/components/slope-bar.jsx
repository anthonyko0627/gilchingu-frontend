import { slopeOf } from "@/lib/slope";
import { formatDistance } from "@/lib/utils";

/** 서버가 estimated 를 안 보내면 추정으로 본다 (확인되지 않은 값을 확인됨으로 보여주지 않기 위해) */
export const isEstimated = (section) => section.estimated !== false;

/** 추정 구간에 덧씌우는 빗금. 색만으로 구분하지 않도록 무늬로도 다르게 보이게 한다. */
export const ESTIMATED_PATTERN =
  "repeating-linear-gradient(135deg, rgba(255,255,255,0.55) 0 3px, transparent 3px 7px)";

/** 경로 전체에서 현장 확인된 구간의 비율 (0~100) */
export function confirmedPercent(sections) {
  const total = sections.reduce((sum, s) => sum + s.distanceM, 0);
  if (!total) return 0;
  const confirmed = sections.filter((s) => !isEstimated(s)).reduce((sum, s) => sum + s.distanceM, 0);
  return Math.round((confirmed / total) * 100);
}

/**
 * 구간별 경사를 색 막대로 보여준다.
 * 추정 구간은 빗금을 덧씌우고, 스크린리더용 설명에도 "추정 / 확인됨"을 넣는다.
 */
export default function SlopeBar({ sections, className = "" }) {
  const total = sections.reduce((sum, s) => sum + s.distanceM, 0) || 1;
  const label = sections
    .map((s) => `${s.level}단계 ${formatDistance(s.distanceM)} ${isEstimated(s) ? "추정" : "확인됨"}${s.caution ? " 짧은 급경사 주의" : ""}`)
    .join(", ");
  return (
    <div role="img" aria-label={`구간별 경사: ${label}`} className={`flex h-2.5 gap-0.5 overflow-hidden rounded-full ${className}`}>
      {sections.map((s, i) => (
        <span
          key={i}
          style={{
            flexGrow: s.distanceM / total,
            backgroundColor: slopeOf(s.level).color,
            backgroundImage: isEstimated(s) ? ESTIMATED_PATTERN : undefined,
          }}
        />
      ))}
    </div>
  );
}

/** 막대 아래 범례: 칠한 칸 = 확인됨, 빗금 칸 = 추정 */
export function ReliabilityLegend({ sections }) {
  const pct = confirmedPercent(sections);
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-zinc-600">
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className="h-2.5 w-4 rounded-sm bg-zinc-500" />
        확인됨 {pct}%
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className="h-2.5 w-4 rounded-sm bg-zinc-500" style={{ backgroundImage: ESTIMATED_PATTERN }} />
        추정 {100 - pct}%
      </span>
    </span>
  );
}

export function SlopeChip({ level }) {
  const s = slopeOf(level);
  return (
    <span className="inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-zinc-800">
      <span
        className="inline-flex size-5 items-center justify-center rounded text-xs font-bold"
        style={{ background: s.color, color: s.text }}
      >
        {level}
      </span>
      {s.name}
    </span>
  );
}
