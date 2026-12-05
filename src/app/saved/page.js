import { Suspense } from "react";
import SavedPage from "@/components/saved/saved-page";

export const metadata = { title: "저장 · 길친구" };

export default function Page() {
  return (
    <Suspense>
      <SavedPage />
    </Suspense>
  );
}
