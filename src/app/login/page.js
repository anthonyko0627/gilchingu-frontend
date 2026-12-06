import Link from "next/link";
import Logo from "@/components/logo";
import GoogleButton from "@/components/auth/google-button";
import { GOOGLE_LOGIN_URL } from "@/lib/auth";

export const metadata = { title: "로그인 · 길친구" };

export default function Page() {
  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-12">
      <section aria-labelledby="login-title" className="flex w-full max-w-sm flex-col items-center gap-6 rounded-2xl border border-zinc-200 bg-white px-6 py-10 text-center shadow-sm">
        <Logo size={56} />
        <div className="flex flex-col gap-2">
          <h1 id="login-title" className="text-2xl font-bold tracking-tight">로그인</h1>
          <p className="text-[0.9375rem] text-zinc-600">
            로그인하면 장소와 경로를 저장하고
            <br />
            불편 구간을 제보할 수 있어요.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2">
          {/* 로그인 주소는 lib/auth.js (환경 변수가 없으면 약관 동의 화면으로 가서 예시 계정으로 확인) */}
          <GoogleButton href={GOOGLE_LOGIN_URL} className="w-full" />
          <p className="text-[0.8125rem] text-zinc-500">처음 로그인하면 약관 동의 후 바로 시작해요.</p>
        </div>
        <Link href="/" className="text-[0.9375rem] font-semibold text-brand-ink underline-offset-4 hover:underline">
          로그인 없이 길 찾기
        </Link>
      </section>
    </main>
  );
}
