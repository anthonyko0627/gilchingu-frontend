"use client";

import { useEffect } from "react";
import { syncFromServer, useStore } from "@/lib/store";

/** 저장된 설정을 화면 전체에 반영하고, PWA 서비스 워커를 등록한다. 화면에는 아무것도 그리지 않는다. */
export default function AppEffects() {
  const fontSize = useStore((s) => s.settings.fontSize);

  useEffect(() => {
    document.documentElement.dataset.font = fontSize;
  }, [fontSize]);

  // 로그인한 계정이면 앱을 열 때 서버 데이터로 한 번 맞춘다 (다른 기기에서 바꾼 것 반영)
  useEffect(() => {
    syncFromServer();
  }, []);

  useEffect(() => {
    // 개발 중에는 캐시 때문에 고친 화면이 안 보일 수 있어서 배포 빌드에서만 등록한다
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  return null;
}
