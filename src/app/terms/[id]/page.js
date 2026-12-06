import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TERMS, TERMS_VERSION, findTerms } from "@/lib/terms";
import { CONTAINER } from "@/lib/layout";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return TERMS.map((t) => ({ id: t.id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const t = findTerms(id);
  return { title: t ? `${t.footerTitle || t.title} · 길친구` : "약관 · 길친구" };
}

export default async function TermsPage({ params }) {
  const { id } = await params;
  const terms = findTerms(id);
  if (!terms) notFound();

  return (
    <main className={cn(CONTAINER, "flex flex-1 flex-col gap-6 py-6 md:flex-row md:gap-10 md:py-10")}>
      <nav aria-label="약관 목록" className="md:w-60 md:shrink-0">
        <ul className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 md:mx-0 md:flex-col md:px-0">
          {TERMS.map((t) => {
            const on = t.id === terms.id;
            return (
              <li key={t.id} className="shrink-0">
                <Link
                  href={`/terms/${t.id}`}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex h-11 items-center rounded-lg px-3 text-[0.9375rem] font-semibold whitespace-nowrap",
                    on ? "bg-zinc-100 text-zinc-900" : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900",
                  )}
                >
                  {t.footerTitle || t.title}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <article aria-labelledby="terms-title" className="flex min-w-0 max-w-3xl flex-1 flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Link href="/signup" className="inline-flex items-center gap-1 self-start text-[0.8125rem] font-semibold text-zinc-500 hover:text-zinc-900">
            <ChevronLeft size={16} aria-hidden="true" />
            약관 동의로 돌아가기
          </Link>
          <h1 id="terms-title" className="text-2xl font-bold tracking-tight">{terms.footerTitle || terms.title}</h1>
          <p className="flex flex-wrap items-center gap-2 text-[0.8125rem] text-zinc-500">
            <Badge variant={terms.required ? "brand" : "neutral"}>{terms.required ? "필수" : "선택"}</Badge>
            <Badge variant="warn">{TERMS_VERSION.label}</Badge>
            {TERMS_VERSION.effectiveDate ? `시행일 ${TERMS_VERSION.effectiveDate}` : "시행일은 정식 서비스 때 정해요"}
          </p>
        </div>

        <p className="rounded-xl bg-zinc-100 p-4 text-[0.9375rem] leading-relaxed text-zinc-700">{terms.body}</p>

        <ol className="flex flex-col gap-5">
          {terms.sections.map(([heading, text], i) => (
            <li key={heading} className="flex flex-col gap-1.5">
              <h2 className="text-lg font-bold">제{i + 1}조 {heading}</h2>
              <p className="whitespace-pre-line text-[0.9375rem] leading-relaxed text-zinc-700">{text}</p>
            </li>
          ))}
        </ol>
      </article>
    </main>
  );
}
