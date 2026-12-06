"use client";

import { useEffect } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import StatusScreen, { ButtonLink } from "@/components/common/status-screen";

/** 화면을 그리다 문제가 생겼을 때. 저장한 데이터는 이 기기에 그대로 남아 있다. */
export default function Error({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusScreen
      icon={TriangleAlert}
      title="화면을 보여주지 못했어요"
      actions={
        <>
          <Button size="lg" onClick={reset}>
            <RotateCcw size={20} aria-hidden="true" />
            다시 시도
          </Button>
          <ButtonLink href="/" variant="outline">길 찾기로 가기</ButtonLink>
        </>
      }
    >
      잠깐 문제가 생겼어요. 저장한 장소와 경로는 그대로 있어요.
      {error?.digest && <span className="mt-2 block text-[0.8125rem] text-zinc-500">오류 번호: {error.digest}</span>}
    </StatusScreen>
  );
}
