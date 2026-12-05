"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/field";
import { SlopeLevelPicker } from "@/components/onboarding";
import { saveCondition, useStore } from "@/lib/store";

/** 이동 조건 저장 (move_condition 과 같은 항목) */
export default function ConditionForm() {
  const stored = useStore((s) => s.condition);
  const [draft, setDraft] = useState(stored);
  const [saved, setSaved] = useState(false);
  const changed = JSON.stringify(draft) !== JSON.stringify(stored);

  const update = (patch) => {
    setDraft((d) => ({ ...d, ...patch }));
    setSaved(false);
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        saveCondition(draft);
        setSaved(true);
      }}
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold text-zinc-700">최대 경사 단계</legend>
        <SlopeLevelPicker value={draft.maxSlopeLevel} onChange={(v) => update({ maxSlopeLevel: v })} />
      </fieldset>
      <div className="flex flex-col divide-y divide-zinc-100">
        <Switch checked={draft.avoidStairs} onChange={(v) => update({ avoidStairs: v })} label="계단 피하기" />
        <Switch checked={draft.avoidCurb} onChange={(v) => update({ avoidCurb: v })} label="단차(턱) 피하기" />
        <Switch checked={draft.preferElevator} onChange={(v) => update({ preferElevator: v })} label="엘리베이터 우선" />
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" size="lg" disabled={!changed}>
          조건 저장
        </Button>
        <span role="status" className="text-sm font-semibold text-brand-ink">
          {saved && !changed ? "저장했어요" : ""}
        </span>
      </div>
    </form>
  );
}
