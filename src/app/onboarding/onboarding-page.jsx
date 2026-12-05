"use client";

import { useRouter } from "next/navigation";
import Onboarding from "@/components/onboarding";
import { useHydrated } from "@/lib/store";

/** 마이페이지 "처음 설정 다시 하기"에서 오는 화면 */
export default function OnboardingPage() {
  const router = useRouter();
  const hydrated = useHydrated();
  if (!hydrated) return null;
  return (
    <main className="flex flex-1 flex-col">
      <Onboarding allowSkip={false} onDone={() => router.push("/")} />
    </main>
  );
}
