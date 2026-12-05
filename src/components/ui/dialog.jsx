"use client";

import { useEffect, useId, useRef } from "react";

/**
 * 가운데 뜨는 창. 브라우저 기본 <dialog> 를 써서 Esc 닫기, 뒤 화면 막기, 포커스 가두기가 자동으로 된다.
 */
export function Dialog({ open, onClose, title, description, children, className = "" }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby={titleId}
      className={`m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 text-zinc-900 shadow-xl ${className}`}
    >
      {open && (
        <div className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-1">
            <h2 id={titleId} className="text-lg font-bold">{title}</h2>
            {description && <p className="text-[0.9375rem] text-zinc-600">{description}</p>}
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
