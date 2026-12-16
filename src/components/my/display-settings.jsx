"use client";

import { Switch } from "@/components/ui/field";
import { updateSettings, useStore } from "@/lib/store";
import { rovingProps } from "@/lib/roving";
import { cn } from "@/lib/utils";

/** 글자 크기 3단계 (member.font_size 와 맞춤: 화면에서는 SMALL 대신 '아주 크게'를 둔다) */
const FONT_SIZES = [
  { value: "NORMAL", label: "보통", sample: "text-[16px]" },
  { value: "LARGE", label: "크게", sample: "text-[18px]" },
  { value: "XLARGE", label: "아주 크게", sample: "text-[20px]" },
];

export default function DisplaySettings() {
  const settings = useStore((s) => s.settings);
  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 flex flex-col">
          <span className="text-sm font-semibold text-zinc-700">글자 크기</span>
          <span className="text-[0.8125rem] text-zinc-500">보통은 휴대폰의 글자 크기 설정을 따라가요.</span>
        </legend>
        <div role="radiogroup" aria-label="글자 크기" className="grid grid-cols-3 gap-2">
          {FONT_SIZES.map((f, i) => {
            const on = settings.fontSize === f.value;
            return (
              <button
                key={f.value}
                type="button"
                role="radio"
                aria-checked={on}
                {...rovingProps({
                  index: i,
                  selectedIndex: FONT_SIZES.findIndex((x) => x.value === settings.fontSize),
                  count: FONT_SIZES.length,
                  onSelect: (n) => updateSettings({ fontSize: FONT_SIZES[n].value }),
                })}
                onClick={() => updateSettings({ fontSize: f.value })}
                className={cn(
                  "flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl border px-2 transition-colors",
                  on ? "border-2 border-brand bg-brand-soft text-brand-ink" : "border-zinc-200 hover:bg-zinc-50",
                )}
              >
                <span className={cn("font-bold leading-none", f.sample)} aria-hidden="true">가</span>
                <span className="text-sm font-semibold">{f.label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>
      <div className="border-t border-zinc-100">
        <Switch
          checked={settings.notify}
          onChange={(v) => updateSettings({ notify: v })}
          label="알림 받기"
          description="제보 처리 결과, 자주 가는 길의 엘리베이터 고장 소식 (로그인 후 받을 수 있어요)"
        />
      </div>
    </div>
  );
}
