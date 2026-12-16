"use client";

import { useEffect } from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { clearNotice, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

/**
 * 서버 저장 실패 같은 안내를 화면 아래에 띄운다.
 * - 오류는 놓치지 않게 사용자가 닫을 때까지 남겨 둔다.
 * - 성공 안내만 6초 뒤에 저절로 사라진다.
 * 스크린리더가 놓치지 않게 오류(alert)와 일반 안내(status) 영역을 따로 두고, 영역은 늘 화면에 있게 한다.
 */
export default function SyncNotice() {
  const notice = useStore((s) => s.notice);
  const error = notice?.kind === "error";

  useEffect(() => {
    if (!notice || error) return;
    const t = setTimeout(clearNotice, 6000);
    return () => clearTimeout(t);
  }, [notice, error]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 md:bottom-6">
      <div role="alert" className="contents">
        {error && <Toast notice={notice} error />}
      </div>
      <div role="status" className="contents">
        {notice && !error && <Toast notice={notice} />}
      </div>
    </div>
  );
}

function Toast({ notice, error = false }) {
  return (
    <p
      className={cn(
        "pointer-events-auto flex max-w-md items-start gap-2 rounded-xl px-4 py-3 text-[0.9375rem] font-semibold shadow-lg",
        error ? "bg-zinc-900 text-white" : "bg-brand-strong text-white",
      )}
    >
      {error ? <CircleAlert size={20} className="mt-0.5 shrink-0" aria-hidden="true" /> : <CircleCheck size={20} className="mt-0.5 shrink-0" aria-hidden="true" />}
      <span className="flex-1">{notice.message}</span>
      <button type="button" onClick={clearNotice} aria-label="안내 닫기" className="-m-1 shrink-0 rounded p-1 hover:bg-white/10">
        <X size={18} aria-hidden="true" />
      </button>
    </p>
  );
}
