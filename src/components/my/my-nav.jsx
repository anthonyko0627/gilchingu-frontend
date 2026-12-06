"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, LogIn, LogOut, Megaphone, SlidersHorizontal } from "lucide-react";
import { signOut, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const MY_MENUS = [
  { href: "/my", label: "이동 조건 설정", icon: SlidersHorizontal },
  { href: "/my/report", label: "불편 구간 제보", icon: Megaphone },
  { href: "/my/settings", label: "화면·알림 설정", icon: Bell },
];

/** 마이페이지 안쪽 메뉴. PC는 왼쪽 세로 메뉴, 휴대폰은 위쪽 가로 탭. */
export default function MyNav() {
  const pathname = usePathname();
  const session = useStore((s) => s.session);
  const bottom = "hidden h-11 items-center gap-2 rounded-lg border-t border-zinc-100 px-3 text-sm text-zinc-500 hover:text-zinc-900 md:mt-2 md:flex md:rounded-t-none";
  return (
    <nav
      aria-label="마이페이지 메뉴"
      className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 md:mx-0 md:w-60 md:shrink-0 md:flex-col md:self-start md:rounded-2xl md:border md:border-zinc-200 md:bg-white md:p-3"
    >
      <span className="hidden px-3 pb-2 pt-1 text-[0.8125rem] font-semibold text-zinc-500 md:block">마이페이지</span>
      {MY_MENUS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-11 shrink-0 items-center gap-2 rounded-lg px-3 text-[0.9375rem] transition-colors",
              active ? "bg-brand-soft font-semibold text-brand-ink" : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900",
            )}
          >
            <Icon size={18} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
      {session ? (
        <button type="button" onClick={signOut} className={cn(bottom, "text-left")}>
          <LogOut size={18} aria-hidden="true" />
          로그아웃
        </button>
      ) : (
        <Link href="/login" className={bottom}>
          <LogIn size={18} aria-hidden="true" />
          로그인
        </Link>
      )}
    </nav>
  );
}
