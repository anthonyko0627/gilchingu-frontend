import { slopeOf } from "@/lib/slope";
import { formatDistance } from "@/lib/utils";

/** 구간별 경사를 색 막대로 보여준다. 색만으로 구분하지 않도록 스크린리더용 설명을 함께 둔다. */
export default function SlopeBar({ sections, className = "" }) {
  const total = sections.reduce((sum, s) => sum + s.distanceM, 0) || 1;
  const label = sections.map((s) => `${s.level}단계 ${formatDistance(s.distanceM)}`).join(", ");
  return (
    <div role="img" aria-label={`구간별 경사: ${label}`} className={`flex h-2.5 gap-0.5 overflow-hidden rounded-full ${className}`}>
      {sections.map((s, i) => (
        <span key={i} style={{ flexGrow: s.distanceM / total, background: slopeOf(s.level).color }} />
      ))}
    </div>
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
