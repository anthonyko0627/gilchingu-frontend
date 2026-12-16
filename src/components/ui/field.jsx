"use client";

import { cloneElement, useId } from "react";
import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export const inputClass =
  "h-12 w-full rounded-lg border border-zinc-200 bg-white px-3 text-[0.9375rem] shadow-xs outline-none placeholder:text-zinc-400 focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 aria-[invalid=true]:border-[#a3302a]";

/**
 * 라벨 + 입력칸 묶음. 도움말은 입력칸 이름에 섞이지 않게 aria-describedby 로 따로 연결한다.
 * error 가 있으면 칸 바로 아래에 보여주고 aria-invalid 로 표시한다.
 */
export function Field({ label, hint, error, children, className }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-semibold text-zinc-700">{label}</label>
      {cloneElement(children, { id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
      {error && <FieldError id={errorId}>{error}</FieldError>}
      {hint && <span id={hintId} className="text-[0.8125rem] text-zinc-500">{hint}</span>}
    </div>
  );
}

/** 칸 옆 오류 문구 (Field 밖의 묶음에서도 같은 모양으로 쓴다) */
export function FieldError({ id, children }) {
  return (
    <p id={id} className="flex items-center gap-1.5 text-sm font-semibold text-[#a3302a]">
      <CircleAlert size={16} className="shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}

/** 켜기/끄기 스위치 (role="switch") */
export function Switch({ checked, onChange, label, description }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-14 w-full items-center gap-3 py-2 text-left"
    >
      <span className="flex flex-1 flex-col">
        <span className="text-[0.9375rem] font-semibold">{label}</span>
        {description && <span className="text-[0.8125rem] text-zinc-500">{description}</span>}
      </span>
      <span className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", checked ? "bg-brand-strong" : "bg-zinc-300")}>
        <span className={cn("absolute top-0.5 size-6 rounded-full bg-white shadow transition-[left]", checked ? "left-[1.375rem]" : "left-0.5")} />
      </span>
    </button>
  );
}

/** 화면 안의 흰 카드 묶음 */
export function Card({ className, ...props }) {
  return <section className={cn("flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-5", className)} {...props} />;
}

/** 내용이 없을 때 보여주는 안내 */
export function EmptyState({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-zinc-300 px-6 py-10 text-center">
      {Icon && <Icon size={28} className="text-zinc-400" aria-hidden="true" />}
      <p className="font-semibold">{title}</p>
      {children && <div className="text-[0.9375rem] text-zinc-600">{children}</div>}
    </div>
  );
}
