"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import GoogleButton from "@/components/auth/google-button";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { devLogin, loginWithGoogle } from "@/lib/api";
import { DEV_LOGIN, GOOGLE_CLIENT_ID, savePendingSignup } from "@/lib/auth";
import { signInWithAuth } from "@/lib/store";

/** 구글 로그인 스크립트 (Google Identity Services) */
function loadGis() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  if (!window.__gisLoading) {
    window.__gisLoading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true;
      s.onload = () => resolve(window.google);
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  return window.__gisLoading;
}

/**
 * 로그인 버튼 묶음.
 * - Client ID 가 있으면 Google이 그려 주는 공식 버튼 (브랜딩 가이드라인을 Google이 맞춰 줌)
 * - 없으면 우리 버튼 → 약관 동의 화면(예시 계정)
 * - 개발용 로그인이 켜져 있으면 이메일 칸
 */
export default function LoginPanel() {
  const router = useRouter();
  const box = useRef(null);
  const [status, setStatus] = useState(GOOGLE_CLIENT_ID ? "loading" : "ready");
  const [error, setError] = useState("");

  async function finish(res) {
    if (res.signupRequired) {
      router.push("/signup");
      return;
    }
    await signInWithAuth(res);
    router.push("/");
  }

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let alive = true;
    loadGis()
      .then((google) => {
        if (!alive || !box.current) return;
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async ({ credential }) => {
            setError("");
            setStatus("signing");
            try {
              const res = await loginWithGoogle(credential);
              if (res.signupRequired) savePendingSignup({ idToken: credential, profile: res.profile });
              await finish(res);
            } catch (e) {
              setStatus("ready");
              setError(e.message || "로그인하지 못했어요. 잠시 후 다시 시도해 주세요.");
            }
          },
        });
        google.accounts.id.renderButton(box.current, {
          theme: "outline", size: "large", shape: "pill", text: "signin_with", locale: "ko",
          width: Math.min(box.current.offsetWidth || 320, 400),
        });
        setStatus("ready");
      })
      .catch(() => {
        if (!alive) return;
        setStatus("failed");
        setError("Google 로그인 버튼을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.");
      });
    return () => {
      alive = false;
    };
    // finish 는 router 만 쓰므로 처음 한 번만 그린다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex w-full flex-col gap-3">
      {GOOGLE_CLIENT_ID ? (
        <div className="flex min-h-11 w-full justify-center">
          <div ref={box} className="w-full" aria-busy={status === "loading"} />
        </div>
      ) : (
        <GoogleButton href="/signup" className="w-full" />
      )}
      {status === "signing" && <p role="status" className="text-[0.875rem] text-zinc-600">로그인하는 중…</p>}
      {error && <p role="alert" className="text-sm font-semibold text-[#a3302a]">{error}</p>}
      <p className="text-[0.8125rem] text-zinc-500">처음 로그인하면 약관 동의 후 바로 시작해요.</p>
      {DEV_LOGIN && <DevLoginForm onDone={finish} onError={setError} />}
    </div>
  );
}

/** 개발용 로그인 (백엔드 DEV_LOGIN=true 일 때만 동작). 운영 배포에서는 NEXT_PUBLIC_DEV_LOGIN 을 끈다. */
function DevLoginForm({ onDone, onError }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-2 flex flex-col gap-2 rounded-xl border border-dashed border-zinc-300 p-3 text-left"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!email.trim()) return;
        setBusy(true);
        onError("");
        try {
          await onDone(await devLogin(email.trim()));
        } catch (err) {
          onError(err.message || "개발용 로그인에 실패했어요.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label="개발용 로그인 (이메일)" hint="백엔드 DEV_LOGIN=true 일 때만 돼요. 약관 동의는 한 것으로 봐요.">
        <input type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="dev@example.com" />
      </Field>
      <Button type="submit" variant="outline" disabled={busy}>개발용으로 로그인</Button>
    </form>
  );
}
