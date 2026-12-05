import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Tailwind 클래스 합치기 (shadcn/ui 방식) */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatDistance(m) {
  return m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${m}m`;
}

/** "12/02 14:20" 모양 */
export function formatDateTime(iso) {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** "11/28" 모양 */
export function formatDate(iso) {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
