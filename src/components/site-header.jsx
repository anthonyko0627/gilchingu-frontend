"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/logo";
import { MENUS, isActive } from "@/lib/menu";
import { cn } from "@/lib/utils";

export default function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="flex h-14 items-center gap-6 px-4 md:px-6">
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
        <Link
          href="/my"
          className="ml-auto inline-flex h-9 items-center rounded-lg border border-zinc-200 px-3 text-sm font-semibold text-zinc-900 shadow-xs hover:bg-zinc-50 md:ml-0"
        >
          로그인
        </Link>
      </div>
    </header>
  );
}
