"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MENUS, isActive } from "@/lib/menu";
import { cn } from "@/lib/utils";

/** 휴대폰 화면 하단 탭 (md 이상에서는 숨김) */
export default function MobileTabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="주요 메뉴"
      className="fixed inset-x-0 bottom-0 z-30 grid h-[4.5rem] grid-cols-4 border-t border-zinc-200 bg-white md:hidden"
    >
      {MENUS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-1 text-xs",
              active ? "font-bold text-brand-ink" : "font-medium text-zinc-500",
            )}
          >
            <span className={cn("flex h-[30px] w-14 items-center justify-center rounded-full", active && "bg-brand-soft")}>
              <Icon size={22} aria-hidden="true" />
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
