"use client";

import { useEffect, useRef, useState } from "react";
import { Wifi, WifiOff } from "lucide-react";
import { useOnline } from "@/lib/network";

/**
 * 인터넷이 끊기면 화면 위에 안내를 띄운다. 다시 연결되면 잠깐 "다시 연결됐어요"를 보여주고 사라진다.
 * 길 찾기 화면은 연결되면 마지막 검색을 자동으로 다시 한다.
 */
export default function NetworkBanner() {
  const online = useOnline();
  const [back, setBack] = useState(false);
  const wasOffline = useRef(false);

  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
      return;
    }
    if (!wasOffline.current) return;
    wasOffline.current = false;
    setBack(true);
    const t = setTimeout(() => setBack(false), 3000);
    return () => clearTimeout(t);
  }, [online]);

  const show = !online || back;
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-14 z-40">
      {show && (
        <p
          className={
            online
              ? "flex items-center justify-center gap-2 bg-brand-soft px-4 py-2.5 text-[0.875rem] font-semibold text-brand-ink"
              : "flex items-center justify-center gap-2 bg-zinc-900 px-4 py-2.5 text-[0.875rem] font-semibold text-white"
          }
        >
          {online ? <Wifi size={18} aria-hidden="true" /> : <WifiOff size={18} aria-hidden="true" />}
          {online
            ? "다시 연결됐어요."
            : "인터넷이 끊겼어요. 저장한 장소와 경로는 볼 수 있고, 연결되면 다시 찾아요."}
        </p>
      )}
    </div>
  );
}
