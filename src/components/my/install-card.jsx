"use client";

import { useEffect, useState } from "react";
import { Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/field";

/**
 * 휴대폰 홈 화면에 추가 (PWA).
 * 안드로이드·PC 크롬은 설치 창을 띄우고, 아이폰은 Safari 공유 메뉴 안내를 보여준다.
 */
export default function InstallCard() {
  const [prompt, setPrompt] = useState(null);
  const [mode, setMode] = useState("unknown"); // unknown | installed | ios | other

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone) {
      setMode("installed");
      return;
    }
    setMode(/iphone|ipad|ipod/i.test(navigator.userAgent) ? "ios" : "other");
    const onPrompt = (e) => {
      e.preventDefault();
      setPrompt(e);
    };
    const onInstalled = () => setMode("installed");
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (mode === "unknown" || mode === "installed") return null;

  return (
    <Card aria-labelledby="install-title">
      <div className="flex items-center gap-3">
        <Smartphone size={24} className="text-brand-ink" aria-hidden="true" />
        <h2 id="install-title" className="text-lg font-bold">홈 화면에 길친구 추가</h2>
      </div>
      <p className="text-[0.875rem] text-zinc-600">앱처럼 홈 화면에서 바로 열 수 있어요.</p>
      {prompt ? (
        <Button
          size="lg"
          onClick={async () => {
            prompt.prompt();
            await prompt.userChoice.catch(() => null);
            setPrompt(null);
          }}
        >
          홈 화면에 추가
        </Button>
      ) : mode === "ios" ? (
        <p className="rounded-lg bg-zinc-100 p-3 text-[0.875rem] text-zinc-700">
          Safari 아래쪽 <b>공유 버튼</b>(네모에 위쪽 화살표)을 누른 뒤 <b>홈 화면에 추가</b>를 골라 주세요.
        </p>
      ) : (
        <p className="rounded-lg bg-zinc-100 p-3 text-[0.875rem] text-zinc-700">
          브라우저 메뉴(⋮)에서 <b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 골라 주세요.
        </p>
      )}
    </Card>
  );
}
