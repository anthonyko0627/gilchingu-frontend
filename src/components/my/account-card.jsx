"use client";

import Link from "next/link";
import { LogIn, LogOut, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/field";
import { MOBILITY } from "@/components/onboarding";
import { signOut, useHydrated, useStore } from "@/lib/store";

/** 마이페이지 맨 위 계정 카드: 로그인 전 / 로그인 후 */
export default function AccountCard() {
  const hydrated = useHydrated();
  const session = useStore((s) => s.session);
  const mobility = useStore((s) => s.mobility);
  const mobilityLabel = MOBILITY.find((m) => m.value === mobility)?.label;
  const mobilityText = hydrated && mobilityLabel ? `이동 방식: ${mobilityLabel}` : "";

  if (hydrated && session) {
    return (
      <Card aria-labelledby="account-title" className="flex-row flex-wrap items-center gap-4">
        <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-xl font-bold text-brand-ink">
          {session.name.slice(0, 1)}
        </span>
        <span className="flex min-w-48 flex-1 flex-col gap-0.5">
          <span className="flex flex-wrap items-center gap-2">
            <h2 id="account-title" className="text-lg font-bold">{session.name} 님</h2>
            {session.role === "ADMIN" && <Badge variant="brand">관리자</Badge>}
            {session.demo && <Badge variant="warn">예시 계정</Badge>}
          </span>
          <span className="text-[0.875rem] text-zinc-500">{session.email}</span>
          {mobilityText && <span className="text-[0.875rem] text-zinc-500">{mobilityText}</span>}
        </span>
        <Button variant="outline" onClick={signOut}>
          <LogOut size={18} aria-hidden="true" />
          로그아웃
        </Button>
        {session.demo && (
          <p className="basis-full rounded-lg bg-zinc-100 p-3 text-[0.8125rem] text-zinc-600">
            로그인 기능이 연결되기 전이라 예시 계정으로 보여 드려요. 저장한 장소·경로·설정은 이 기기에만 있어요.
          </p>
        )}
      </Card>
    );
  }

  return (
    <Card aria-labelledby="account-title" className="flex-row flex-wrap items-center gap-4">
      <span className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
        <UserRound size={26} aria-hidden="true" />
      </span>
      <span className="flex min-w-48 flex-1 flex-col">
        <h2 id="account-title" className="text-lg font-bold">로그인하지 않았어요</h2>
        <span className="text-[0.875rem] text-zinc-500">
          {mobilityText ? `${mobilityText} · ` : ""}로그인하면 저장한 장소·경로·설정을 다른 기기에서도 볼 수 있어요
        </span>
      </span>
      <Link
        href="/login"
        className="inline-flex h-11 items-center gap-2 rounded-lg border border-zinc-200 px-4 text-[0.9375rem] font-semibold shadow-xs hover:bg-zinc-50"
      >
        <LogIn size={18} aria-hidden="true" />
        로그인
      </Link>
    </Card>
  );
}
