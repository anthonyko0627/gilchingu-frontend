"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { acceptTerms, getStoreState, signIn, signInWithAuth, syncFromServer, useStore } from "@/lib/store";
import { importDeviceData, loginWithGoogle } from "@/lib/api";
import { DEMO_SESSION, REAL_AUTH, clearPendingSignup, readPendingSignup } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { CONSENTS } from "@/lib/terms";

/** 첫 로그인 약관 동의. 필수 3개에 동의해야 시작할 수 있다. */
export default function SignupPage() {
  const router = useRouter();
  const onboarded = useStore((s) => s.onboarded);
  const [agreed, setAgreed] = useState({});
  const [opened, setOpened] = useState(null);
  const allChecked = CONSENTS.every((t) => agreed[t.id]);
  const requiredCount = CONSENTS.filter((t) => t.required).length;
  const ready = CONSENTS.filter((t) => t.required).every((t) => agreed[t.id]);
  // 로그인 화면에서 넘어온 구글 ID 토큰·프로필 (예시 계정 모드면 없음)
  const [pending, setPending] = useState(undefined); // undefined = 아직 읽는 중
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setPending(readPendingSignup());
  }, []);

  const profile = pending?.profile || DEMO_SESSION;
  const demo = !pending;

  async function start() {
    acceptTerms({ notify: !!agreed.notify });
    if (demo) {
      signIn(DEMO_SESSION);
      router.push(onboarded ? "/" : "/onboarding");
      return;
    }
    setBusy(true);
    setError("");
    try {
      // 로그인 전에 이 기기에 저장한 이동 조건·장소·경로·알림 동의 (서버 데이터로 바뀌기 전에 잡아 둔다)
      const local = getStoreState();
      // 약관·알림 동의와 함께 다시 로그인 → 알림 선택대로 가입 완료, 토큰 받음
      await signInWithAuth(await loginWithGoogle(pending.idToken, true, !!agreed.notify));
      clearPendingSignup();
      // 이 기기 데이터를 계정으로 옮기고 다시 받아온다 (실패해도 가입은 끝난 상태)
      await importDeviceData(local).catch(() => {});
      await syncFromServer();
      router.push(onboarded ? "/" : "/onboarding");
    } catch (e) {
      setBusy(false);
      setError(
        ["UNAUTHORIZED", "LOGIN_REQUIRED", "INVALID_GOOGLE_TOKEN"].includes(e.code)
          ? "로그인한 지 오래돼서 다시 로그인해야 해요."
          : e.message || "가입하지 못했어요. 잠시 후 다시 시도해 주세요.",
      );
    }
  }

  // 실제 로그인을 쓰는데 구글 로그인 없이 이 주소로 바로 들어온 경우
  if (REAL_AUTH && pending === null) {
    return (
      <main className="flex flex-1 justify-center bg-zinc-50 px-4 py-10">
        <section className="flex w-full max-w-lg flex-col items-start gap-4 self-start rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm md:p-8">
          <h1 className="text-2xl font-bold tracking-tight">먼저 로그인해 주세요</h1>
          <p className="text-[0.9375rem] text-zinc-600">약관 동의는 Google 계정으로 처음 로그인할 때 이어서 해요.</p>
          <Link href="/login" className="inline-flex h-11 items-center rounded-lg bg-brand-strong px-4 font-semibold text-white hover:bg-brand-ink">
            로그인하러 가기
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="flex flex-1 justify-center bg-zinc-50 px-4 py-10">
      <section aria-labelledby="signup-title" className="flex w-full max-w-lg flex-col gap-6 self-start rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm md:p-8">
        <div className="flex flex-col gap-1">
          <h1 id="signup-title" className="text-2xl font-bold tracking-tight">처음 오셨네요!</h1>
          <p className="text-[0.9375rem] text-zinc-600">약관에 동의하면 길친구를 바로 시작할 수 있어요.</p>
        </div>

        <div className="flex flex-col gap-1 rounded-xl bg-zinc-100 p-4">
          <span className="text-[0.8125rem] font-semibold text-zinc-600">Google 계정에서 가져온 정보</span>
          <span className="font-semibold">
            {profile.name}
            {demo && <span className="font-normal text-zinc-500"> (예시)</span>}
          </span>
          <span className="text-[0.875rem] text-zinc-600">{profile.email}</span>
        </div>

        <fieldset className="flex flex-col">
          <legend className="mb-2 text-sm font-semibold text-zinc-700">약관 동의</legend>
          <CheckRow
            checked={allChecked}
            onChange={(v) => setAgreed(Object.fromEntries(CONSENTS.map((t) => [t.id, v])))}
            label={<span className="text-base font-bold">전체 동의</span>}
            className="border-b border-zinc-200 pb-2"
          />
          <ul className="flex flex-col">
            {CONSENTS.map((t) => (
              <li key={t.id} id={`terms-${t.id}`} className="scroll-mt-20 border-b border-zinc-100 last:border-0">
                <div className="flex items-center">
                  <CheckRow
                    checked={!!agreed[t.id]}
                    onChange={(v) => setAgreed((a) => ({ ...a, [t.id]: v }))}
                    label={
                      <span className="text-[0.9375rem]">
                        <span className={cn("mr-1 font-semibold", t.required ? "text-brand-ink" : "text-zinc-500")}>
                          [{t.required ? "필수" : "선택"}]
                        </span>
                        {t.title}
                      </span>
                    }
                    className="flex-1"
                  />
                  <button
                    type="button"
                    aria-expanded={opened === t.id}
                    aria-controls={`terms-body-${t.id}`}
                    onClick={() => setOpened(opened === t.id ? null : t.id)}
                    className="inline-flex h-11 items-center gap-1 rounded-lg px-2 text-[0.8125rem] font-semibold text-zinc-500 hover:text-zinc-900"
                  >
                    보기
                    <ChevronDown size={16} aria-hidden="true" className={cn("transition-transform", opened === t.id && "rotate-180")} />
                  </button>
                </div>
                {opened === t.id && (
                  <p id={`terms-body-${t.id}`} className="mb-3 rounded-lg bg-zinc-50 p-3 text-[0.8125rem] leading-relaxed text-zinc-600">
                    {t.body}
                    {t.docHref && (
                      <>
                        {" "}
                        <Link href={t.docHref} className="font-semibold text-brand-ink underline underline-offset-2">
                          전문 보기
                        </Link>
                      </>
                    )}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </fieldset>

        <div className="flex flex-col gap-2">
          {error && (
            <p role="alert" className="text-sm font-semibold text-[#a3302a]">
              {error}{" "}
              <Link href="/login" className="underline underline-offset-2">다시 로그인</Link>
            </p>
          )}
          <Button size="lg" disabled={!ready || busy} onClick={start} aria-describedby="signup-hint">
            {busy ? "가입하는 중…" : "시작하기"}
          </Button>
          <p id="signup-hint" className="flex items-center gap-1.5 text-[0.8125rem] text-zinc-500">
            <Info size={14} aria-hidden="true" />
            {ready ? "필수 약관에 모두 동의했어요." : `[필수] 항목 ${requiredCount}개에 동의하면 시작할 수 있어요.`}
          </p>
        </div>
      </section>
    </main>
  );
}

function CheckRow({ checked, onChange, label, className }) {
  return (
    <label className={cn("flex min-h-12 cursor-pointer items-center gap-3", className)}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden="true"
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand",
          checked ? "border-brand-strong bg-brand-strong text-white" : "border-zinc-300 bg-white",
        )}
      >
        {checked && <Check size={16} strokeWidth={3} />}
      </span>
      {label}
    </label>
  );
}
