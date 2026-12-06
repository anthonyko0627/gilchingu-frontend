import { cn } from "@/lib/utils";

/**
 * "Google 계정으로 로그인" 버튼 — Google 로그인 브랜딩 가이드라인(Light 테마)을 따른다.
 * - 흰 배경, 1px #747775 테두리, 글자 #1F1F1F, Medium 14/20, 왼쪽 12px · 로고와 글자 사이 10px · 오른쪽 12px
 * - 로고는 Google이 제공한 공식 "G" 이미지를 그대로 쓴다 (색·모양 수정 금지)
 * Google Client ID 가 있으면 이 버튼 대신 Google이 그려 주는 공식 버튼을 쓴다 (login-panel.jsx).
 */
export default function GoogleButton({ href, className, children = "Google 계정으로 로그인" }) {
  return (
    <a
      href={href}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2.5 rounded-full border border-[#747775] bg-white px-3 text-sm font-medium leading-5 text-[#1f1f1f] transition-colors hover:bg-[#f8f9fa] active:bg-[#f1f3f4]",
        className,
      )}
      style={{ fontFamily: "'Google Sans', 'Roboto', 'Pretendard Variable', sans-serif" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/google-g.png" alt="" width={20} height={20} className="size-5 shrink-0" />
      <span className="pr-3">{children}</span>
    </a>
  );
}
