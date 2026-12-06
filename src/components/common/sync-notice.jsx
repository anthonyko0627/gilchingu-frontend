"use client";

import { useEffect } from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { clearNotice, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

/** 서버 저장 실패 같은 안내를 화면 아래에 6초 동안 띄운다 */
export default function SyncNotice() {
  const notice = useStore((s) => s.notice);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(clearNotice, 6000);
    return () => clearTimeout(t);
  }, [notice]);

  const error = notice?.kind === "error";
  return (
    <div role={error ? "alert" : "status"} className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 md:bottom-6">
      {notice && (
        <p
          className={cn(
            "pointer-events-auto flex max-w-md items-start gap-2 rounded-xl px-4 py-3 text-[0.9375rem] font-semibold shadow-lg",
            error ? "bg-zinc-900 text-white" : "bg-brand-strong text-white",
          )}
        >
          {error ? <CircleAlert size={20} className="mt-0.5 shrink-0" aria-hidden="true" /> : <CircleCheck size={20} className="mt-0.5 shrink-0" aria-hidden="true" />}
          <span className="flex-1">{notice.message}</span>
          <button type="button" onClick={clearNotice} aria-label="안내 닫기" className="-m-1 rounded p-1 hover:bg-white/10">
            <X size={18} aria-hidden="true" />
          </button>
        </p>
      )}
    </div>
  );
}
