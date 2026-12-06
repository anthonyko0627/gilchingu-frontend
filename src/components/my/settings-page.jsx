"use client";

import { Card } from "@/components/ui/field";
import DisplaySettings from "@/components/my/display-settings";
import InstallCard from "@/components/my/install-card";
import DeleteAccount from "@/components/my/delete-account";
import { useHydrated } from "@/lib/store";

export default function SettingsPage() {
  const hydrated = useHydrated();
  return (
    <>
      <Card aria-labelledby="display-title">
        <h2 id="display-title" className="text-xl font-bold tracking-tight">화면·알림 설정</h2>
        {hydrated && <DisplaySettings />}
      </Card>
      <InstallCard />
      {hydrated && <DeleteAccount />}
      <p className="text-[0.8125rem] text-zinc-500">버전 1.0.0 · 지원 지역 경기도 안양시</p>
    </>
  );
}
