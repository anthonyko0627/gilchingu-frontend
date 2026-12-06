import Link from "next/link";
import { cn } from "@/lib/utils";

/** 404·오류처럼 화면 전체를 대신하는 안내. 아이콘 · 제목 · 설명 · 버튼(들) */
export default function StatusScreen({ icon: Icon, code, title, children, actions }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <section aria-labelledby="status-title" className="flex w-full max-w-md flex-col items-center gap-4 text-center">
        <span className="flex size-16 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
          <Icon size={32} aria-hidden="true" />
        </span>
        {code && <span className="text-[0.8125rem] font-semibold tracking-wide text-zinc-500">{code}</span>}
        <h1 id="status-title" className="text-2xl font-bold tracking-tight">{title}</h1>
        <div className="text-[0.9375rem] leading-relaxed text-zinc-600">{children}</div>
        <div className="mt-2 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">{actions}</div>
      </section>
    </main>
  );
}

/** 버튼 모양 링크 (Button 과 같은 크기·색) */
export function ButtonLink({ href, variant = "primary", children }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-13 items-center justify-center gap-2 rounded-lg px-5 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        variant === "primary"
          ? "bg-brand-strong text-white hover:bg-brand-ink"
          : "border border-zinc-200 bg-white text-zinc-900 shadow-xs hover:bg-zinc-50",
      )}
    >
      {children}
    </Link>
  );
}
