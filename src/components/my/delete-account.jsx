"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import { deleteMe } from "@/lib/api";
import { deleteAccount, useStore } from "@/lib/store";

/** 회원 탈퇴 (로그인했을 때만 보임). 지워지는 것을 먼저 알려 주고, 한 번 더 확인한다. */
export default function DeleteAccount() {
  const router = useRouter();
  const session = useStore((s) => s.session);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!session) return null;

  async function leave() {
    setBusy(true);
    setError("");
    try {
      // 실제 계정이면 서버에서 먼저 지운다 (DELETE /api/me). 예시 계정은 이 기기 데이터만 지운다.
      if (!session.demo) await deleteMe();
      deleteAccount();
      setOpen(false);
      router.push("/");
    } catch (e) {
      setError(e.message || "탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card aria-labelledby="leave-title">
      <h2 id="leave-title" className="text-lg font-bold">회원 탈퇴</h2>
      <p className="text-[0.875rem] text-zinc-600">
        탈퇴하면 저장한 장소·경로·최근 경로·이동 조건이 모두 지워지고 되돌릴 수 없어요. 반영된 제보는 누가 보냈는지 지운 뒤 이동장벽 정보로 남아요.
      </p>
      <Button variant="outline" className="self-start text-[#a3302a]" onClick={() => setOpen(true)}>
        <UserX size={18} aria-hidden="true" />
        회원 탈퇴
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="정말 탈퇴할까요?"
        description={`${session.name} 님의 저장한 장소·경로·설정이 모두 지워져요.`}
      >
        {error && <p role="alert" className="text-sm font-semibold text-[#a3302a]">{error}</p>}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>취소</Button>
          <Button className="bg-[#a3302a] hover:bg-[#8a2823]" disabled={busy} onClick={leave}>
            {busy ? "탈퇴하는 중…" : "탈퇴하기"}
          </Button>
        </div>
      </Dialog>
    </Card>
  );
}
