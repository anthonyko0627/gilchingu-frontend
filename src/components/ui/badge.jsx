import { cn } from "@/lib/utils";

const variants = {
  neutral: "bg-zinc-100 text-zinc-700",
  brand: "bg-brand-soft text-brand-ink",
  warn: "bg-[#fff4e5] text-[#8a4b0f]",
  danger: "bg-[#fdecea] text-[#a3302a]",
};

export function Badge({ variant = "neutral", className, ...props }) {
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[0.8125rem] font-medium", variants[variant], className)}
      {...props}
    />
  );
}
