"use client";

import { useSyncExternalStore } from "react";

function subscribe(cb) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

/** 인터넷 연결 여부. 서버에서 그릴 때는 연결된 것으로 본다. */
export function useOnline() {
  return useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
}

/** 요청 직전에 확인: 지금 확실히 끊겨 있는지 */
export const isOffline = () => typeof navigator !== "undefined" && navigator.onLine === false;
