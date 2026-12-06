"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";

/** 저장한 것이 어디에 남는지 알려 주는 한 줄 (계정 / 이 기기) */
export default function StorageNote({ className = "text-[0.8125rem] text-zinc-500" }) {
  const session = useStore((s) => s.session);
  if (session?.accessToken) {
    return <p className={className}>{session.name} 님 계정에 저장돼요. 다른 기기에서 로그인해도 볼 수 있어요.</p>;
  }
  if (session?.demo) {
    return <p className={className}>예시 계정이라 이 기기에만 저장돼요.</p>;
  }
  return (
    <p className={className}>
      지금은 이 기기에만 저장돼요.{" "}
      <Link href="/login" className="font-semibold text-brand-ink underline underline-offset-2">로그인</Link>하면 계정으로 옮겨서 다른 기기에서도 볼 수 있어요.
    </p>
  );
}
