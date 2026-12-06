"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/logo";
import { CONTAINER, isMapPage } from "@/lib/layout";
import { cn } from "@/lib/utils";

const POLICIES = [
  { label: "서비스 이용약관", href: "/terms/service" },
  { label: "개인정보처리방침", href: "/terms/privacy", strong: true },
  { label: "위치기반서비스 이용약관", href: "/terms/location" },
  { label: "불편 구간 제보", href: "/my/report" },
];

/** 내용 화면 아래 푸터. 지도 화면(길 찾기)에는 두지 않는다. */
export default function SiteFooter() {
  const pathname = usePathname();
  if (isMapPage(pathname)) return null;
  return (
    <footer className="border-t border-zinc-200 bg-white">
      <div className={cn(CONTAINER, "flex flex-wrap justify-between gap-x-10 gap-y-4 py-7")}>
        <div className="flex min-w-72 flex-1 flex-col gap-2">
          <span className="flex items-center gap-2 font-bold">
            <Logo size={24} />
            길친구
          </span>
          <span className="text-[0.8125rem] text-zinc-500">교통약자를 위한 맞춤형 경로 안내 · 지원 지역: 경기도 안양시</span>
          <span className="text-xs text-zinc-500">
            경로: TMAP · 장소 검색: 카카오 · 주소·좌표: 행정안전부 · 고도: 국토지리정보원 공개DEM · 계단·엘리베이터·지역 경계:{" "}
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="hover:underline">
              © OpenStreetMap 기여자
            </a>
          </span>
        </div>
        <nav aria-label="약관 및 정책" className="flex flex-wrap content-start gap-x-5 gap-y-2 text-[0.8125rem]">
          {POLICIES.map((p) => (
            <Link key={p.label} href={p.href} className={cn("hover:underline", p.strong ? "font-bold text-zinc-900" : "text-zinc-600")}>
              {p.label}
            </Link>
          ))}
        </nav>
        <p className="basis-full border-t border-zinc-100 pt-3.5 text-xs text-zinc-500">© 2026 길친구. All rights reserved.</p>
      </div>
    </footer>
  );
}
