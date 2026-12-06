"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/field";
import ConditionForm from "@/components/my/condition-form";
import AccountCard from "@/components/my/account-card";
import { useHydrated } from "@/lib/store";

/** 마이페이지 첫 화면: 계정 + 이동 조건 설정 */
export default function MyPage() {
  const hydrated = useHydrated();

  return (
    <>
      <AccountCard />

      <Card aria-labelledby="condition-title">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-col gap-1">
            <h2 id="condition-title" className="text-xl font-bold tracking-tight">이동 조건 설정</h2>
            <p className="text-[0.875rem] text-zinc-600">여기서 저장한 조건으로 길 찾기가 매번 시작돼요.</p>
          </div>
          <Link
            href="/onboarding"
            className="ml-auto inline-flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-brand-ink hover:bg-brand-soft"
          >
            <RotateCcw size={16} aria-hidden="true" />
            처음 설정 다시 하기
          </Link>
        </div>
        {hydrated && <ConditionForm />}
      </Card>
    </>
  );
}
