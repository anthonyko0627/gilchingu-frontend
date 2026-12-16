"use client";

import { useEffect, useRef, useState } from "react";
import { Accessibility, Baby, Check, PersonStanding, UserRound } from "lucide-react";
import Logo from "@/components/logo";
import { Button } from "@/components/ui/button";
import { SLOPE_LEVELS } from "@/lib/slope";
import { DEFAULT_CONDITION, completeOnboarding, skipOnboarding, useStore } from "@/lib/store";
import { rovingProps } from "@/lib/roving";
import { cn } from "@/lib/utils";

/** 이동 방식마다 처음 골라 둘 경사 기준 (사용자가 바꿀 수 있음) */
export const MOBILITY = [
  { value: "WHEELCHAIR", label: "휠체어", detail: "수동·전동 휠체어", icon: Accessibility, maxSlopeLevel: 2 },
  { value: "STROLLER", label: "유모차", detail: "아이와 함께 이동", icon: Baby, maxSlopeLevel: 3 },
  { value: "SENIOR", label: "걷기가 불편해요", detail: "어르신, 지팡이·보행기", icon: PersonStanding, maxSlopeLevel: 3 },
  { value: "ETC", label: "기타", detail: "직접 정할게요", icon: UserRound, maxSlopeLevel: 3 },
];

const STEPS = ["이동 방식", "경사 기준", "피할 것"];

/**
 * 첫 실행 온보딩 3단계: 이동 방식 → 경사 기준 → 피할 것.
 * 마치면 이동 조건을 저장하고, 길 찾기 화면이 이 조건으로 시작한다.
 */
export default function Onboarding({ onDone, allowSkip = true, focusOnMount = false }) {
  const saved = useStore();
  const [step, setStep] = useState(0);
  const [mobility, setMobility] = useState(saved.mobility);
  const [condition, setCondition] = useState(saved.onboarded ? saved.condition : DEFAULT_CONDITION);
  const headingRef = useRef(null);

  // 단계가 바뀌면 제목으로 포커스를 옮겨서 스크린리더가 새 질문을 읽게 한다.
  // 창으로 띄울 때(focusOnMount)는 처음 질문에도 포커스를 둔다.
  useEffect(() => {
    if (step > 0 || focusOnMount) headingRef.current?.focus();
  }, [step, focusOnMount]);

  function chooseMobility(m) {
    setMobility(m.value);
    setCondition((c) => ({ ...c, maxSlopeLevel: m.maxSlopeLevel }));
  }

  function finish() {
    completeOnboarding({ mobility, condition });
    onDone?.();
  }

  const toggles = [
    ["avoidStairs", "계단 피하기", "계단이 있는 길은 추천하지 않아요"],
    ["avoidCurb", "단차(턱) 피하기", "보도 턱이 높은 곳을 피해요"],
    ["preferElevator", "엘리베이터 우선", "지하보도·육교는 엘리베이터가 있는 곳으로 안내해요"],
  ];

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 px-5 py-8">
      <div className="flex items-center gap-2">
        <Logo size={32} />
        <span className="text-lg font-bold">길친구</span>
        {allowSkip && (
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => { skipOnboarding(); onDone?.(); }}>
            건너뛰기
          </Button>
        )}
      </div>

      <ol className="flex gap-2" aria-label="진행 단계">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 flex-col gap-1.5" aria-current={i === step ? "step" : undefined}>
            <span className={cn("h-1.5 rounded-full", i <= step ? "bg-brand-strong" : "bg-zinc-200")} />
            <span className={cn("text-[0.8125rem]", i === step ? "font-bold text-brand-ink" : "text-zinc-500")}>
              {i + 1}. {label}
            </span>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 flex flex-col gap-1">
            <span ref={headingRef} tabIndex={-1} className="text-2xl font-bold tracking-tight outline-none">어떻게 이동하세요?</span>
            <span className="text-[0.9375rem] text-zinc-600">이동 방식에 맞춰 경사 기준을 먼저 골라 드릴게요.</span>
          </legend>
          <div role="radiogroup" aria-label="이동 방식" className="grid grid-cols-2 gap-3">
            {MOBILITY.map((m, i) => {
              const on = mobility === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  {...rovingProps({
                    index: i,
                    selectedIndex: MOBILITY.findIndex((x) => x.value === mobility),
                    count: MOBILITY.length,
                    onSelect: (n) => chooseMobility(MOBILITY[n]),
                  })}
                  onClick={() => chooseMobility(m)}
                  className={cn(
                    "flex min-h-28 flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-colors",
                    on ? "border-2 border-brand bg-brand-soft" : "border-zinc-200 hover:bg-zinc-50",
                  )}
                >
                  <m.icon size={28} className={on ? "text-brand-ink" : "text-zinc-600"} aria-hidden="true" />
                  <span className="font-bold">{m.label}</span>
                  <span className="text-[0.8125rem] text-zinc-500">{m.detail}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {step === 1 && (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 flex flex-col gap-1">
            <span ref={headingRef} tabIndex={-1} className="text-2xl font-bold tracking-tight outline-none">
              경사는 몇 단계까지 괜찮으세요?
            </span>
            <span className="text-[0.9375rem] text-zinc-600">고른 단계보다 가파른 길은 피해서 안내해요. 나중에 바꿀 수 있어요.</span>
          </legend>
          <SlopeLevelPicker value={condition.maxSlopeLevel} onChange={(v) => setCondition((c) => ({ ...c, maxSlopeLevel: v }))} />
        </fieldset>
      )}

      {step === 2 && (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 flex flex-col gap-1">
            <span ref={headingRef} tabIndex={-1} className="text-2xl font-bold tracking-tight outline-none">
              피하고 싶은 것을 골라 주세요
            </span>
            <span className="text-[0.9375rem] text-zinc-600">여러 개 고를 수 있어요.</span>
          </legend>
          {toggles.map(([key, label, detail]) => {
            const on = condition[key];
            return (
              <button
                key={key}
                type="button"
                aria-pressed={on}
                onClick={() => setCondition((c) => ({ ...c, [key]: !c[key] }))}
                className={cn(
                  "flex min-h-16 items-center gap-3 rounded-2xl border p-4 text-left transition-colors",
                  on ? "border-2 border-brand bg-brand-soft" : "border-zinc-200 hover:bg-zinc-50",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-md border",
                    on ? "border-brand-strong bg-brand-strong text-white" : "border-zinc-300 bg-white",
                  )}
                >
                  {on && <Check size={16} aria-hidden="true" />}
                </span>
                <span className="flex flex-col">
                  <span className="font-bold">{label}</span>
                  <span className="text-[0.8125rem] text-zinc-500">{detail}</span>
                </span>
              </button>
            );
          })}
        </fieldset>
      )}

      <div className="flex gap-2">
        {step > 0 && (
          <Button variant="outline" size="lg" onClick={() => setStep(step - 1)}>
            이전
          </Button>
        )}
        {step < 2 ? (
          <Button size="lg" className="flex-1" disabled={step === 0 && !mobility} onClick={() => setStep(step + 1)}>
            다음
          </Button>
        ) : (
          <Button size="lg" className="flex-1" onClick={finish}>
            이 조건으로 시작하기
          </Button>
        )}
      </div>
    </div>
  );
}

/** 경사 1~5단계를 고르는 세로 목록 (온보딩, 마이페이지에서 같이 씀) */
export function SlopeLevelPicker({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="최대 경사 단계" className="flex flex-col gap-2">
      {SLOPE_LEVELS.map((s, i) => {
        const on = value === s.level;
        return (
          <button
            key={s.level}
            type="button"
            role="radio"
            aria-checked={on}
            {...rovingProps({
              index: i,
              selectedIndex: SLOPE_LEVELS.findIndex((x) => x.level === value),
              count: SLOPE_LEVELS.length,
              onSelect: (n) => onChange(SLOPE_LEVELS[n].level),
            })}
            onClick={() => onChange(s.level)}
            className={cn(
              "flex min-h-14 items-center gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors",
              on ? "border-2 border-brand bg-brand-soft" : "border-zinc-200 hover:bg-zinc-50",
            )}
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg font-bold" style={{ background: s.color, color: s.text }}>
              {s.level}
            </span>
            <span className="flex flex-1 flex-col">
              <span className="font-semibold">
                {s.name} <span className="font-normal text-zinc-500">· {s.range}</span>
              </span>
              <span className="text-[0.8125rem] text-zinc-600">{s.description}</span>
            </span>
            {on && <Check size={20} className="text-brand-ink" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}
