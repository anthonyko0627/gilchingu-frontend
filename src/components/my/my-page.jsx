"use client";

import Link from "next/link";
import { LogIn, RotateCcw, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/field";
import { MOBILITY } from "@/components/onboarding";
import ConditionForm from "@/components/my/condition-form";
import DisplaySettings from "@/components/my/display-settings";
import ReportForm from "@/components/my/report-form";
import InstallCard from "@/components/my/install-card";
import { useHydrated, useStore } from "@/lib/store";

export default function MyPage() {
  const hydrated = useHydrated();
  const mobility = useStore((s) => s.mobility);
  const mobilityLabel = MOBILITY.find((m) => m.value === mobility)?.label;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <h1 className="text-2xl font-bold tracking-tight">마이페이지</h1>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="flex flex-col gap-6">
          <Card aria-labelledby="account-title">
            <div className="flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
                <UserRound size={24} aria-hidden="true" />
              </span>
              <span className="flex flex-col">
                <h2 id="account-title" className="font-bold">로그인하지 않았어요</h2>
                <span className="text-[0.8125rem] text-zinc-500">
                  {hydrated && mobilityLabel ? `이동 방식: ${mobilityLabel}` : "로그인 없이도 길을 찾을 수 있어요"}
                </span>
              </span>
            </div>
            <Button variant="outline" size="lg" disabled aria-describedby="login-note">
              <LogIn size={20} aria-hidden="true" />
              Google로 로그인
            </Button>
            <p id="login-note" className="text-[0.8125rem] text-zinc-500">
              로그인은 준비 중이에요. 그동안 저장한 장소·경로·설정은 이 기기에 남아 있어요.
            </p>
          </Card>

          <Card aria-labelledby="condition-title">
            <div className="flex items-center gap-2">
              <h2 id="condition-title" className="text-lg font-bold">내 이동 조건</h2>
              <Link
                href="/onboarding"
                className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-brand-ink hover:bg-brand-soft"
              >
                <RotateCcw size={16} aria-hidden="true" />
                처음 설정 다시 하기
              </Link>
            </div>
            <p className="text-[0.875rem] text-zinc-600">길 찾기를 열면 이 조건으로 시작해요.</p>
            {hydrated && <ConditionForm />}
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card aria-labelledby="display-title">
            <h2 id="display-title" className="text-lg font-bold">화면·알림</h2>
            {hydrated && <DisplaySettings />}
          </Card>

          <Card aria-labelledby="report-title" id="report" className="scroll-mt-20">
            <h2 id="report-title" className="text-lg font-bold">불편 구간 제보</h2>
            <p className="text-[0.875rem] text-zinc-600">
              경사가 표시와 다르거나, 계단·단차·고장 난 엘리베이터를 알려 주세요. 확인 후 경로 안내에 반영해요.
            </p>
            <ReportForm />
          </Card>

          <InstallCard />
        </div>
      </div>
    </main>
  );
}
