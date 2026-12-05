import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-brand-strong text-white shadow-xs hover:bg-brand-ink",
  soft: "bg-brand-soft text-brand-ink hover:bg-[#e6e0f7]",
  outline: "border border-zinc-200 bg-white text-zinc-900 shadow-xs hover:bg-zinc-50",
  ghost: "text-zinc-700 hover:bg-zinc-100",
};
const sizes = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-4 text-[0.9375rem]",
  lg: "h-13 px-5 text-base",
  icon: "size-11",
};

/** shadcn/ui 스타일 버튼. 누르는 영역은 기본 44px 이상. */
export function Button({ variant = "primary", size = "md", className, ...props }) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
