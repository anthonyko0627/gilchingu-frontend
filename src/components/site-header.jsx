"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/logo";
import { MENUS, isActive } from "@/lib/menu";
import { CONTAINER, isMapPage } from "@/lib/layout";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export default function SiteHeader() {
  const pathname = usePathname();
  const session = useStore((s) => s.session);
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className={cn("flex h-14 items-center gap-6", isMapPage(pathname) ? "px-4 md:px-6" : CONTAINER)}>
        <Link href="/" className="flex items-center gap-2 text-zinc-900">
          <Logo size={28} />
          <span className="text-lg font-bold tracking-tight">길친구</span>
        </Link>
        <nav aria-label="주요 메뉴" className="hidden flex-1 items-center gap-1 md:flex">
          {MENUS.map((m) => {
            const active = isActive(pathname, m.href);
            return (
              <Link
                key={m.href}
                href={m.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active ? "bg-zinc-100 text-zinc-900 font-semibold" : "text-zinc-500 hover:text-zinc-900",
                )}
              >
                {m.label}
              </Link>
            );
          })}
        </nav>
        {session ? (
          <Link
            href="/my"
            aria-label={`${session.name} 님 · 마이페이지`}
            className="ml-auto inline-flex h-9 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 md:ml-0"
          >
            <span aria-hidden="true" className="flex size-7 items-center justify-center rounded-full bg-brand-soft text-[0.8125rem] font-bold text-brand-ink">
              {session.name.slice(0, 1)}
            </span>
            <span className="hidden sm:inline">{session.name} 님</span>
          </Link>
        ) : (
          <Link
            href="/login"
            aria-current={pathname === "/login" ? "page" : undefined}
            className="ml-auto inline-flex h-9 items-center rounded-lg border border-zinc-200 px-3 text-sm font-semibold text-zinc-900 shadow-xs hover:bg-zinc-50 md:ml-0"
          >
            로그인
          </Link>
        )}
      </div>
    </header>
  );
}
