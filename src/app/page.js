import { Suspense } from "react";
import FindPage from "@/components/find/find-page";

export default function Home() {
  // 저장 화면에서 ?to=… 주소로 넘어오므로 useSearchParams 를 쓰는 화면을 Suspense 로 감싼다
  return (
    <Suspense>
      <FindPage />
    </Suspense>
  );
}
