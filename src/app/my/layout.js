import MyNav from "@/components/my/my-nav";

export default function MyLayout({ children }) {
  return (
    <main className="mx-auto flex w-full max-w-[75rem] flex-1 flex-col gap-5 px-4 py-6 md:flex-row md:gap-6 md:px-8 md:py-10">
      <h1 className="text-2xl font-bold tracking-tight md:sr-only">마이페이지</h1>
      <MyNav />
      <div className="flex min-w-0 flex-1 flex-col gap-6">{children}</div>
    </main>
  );
}
