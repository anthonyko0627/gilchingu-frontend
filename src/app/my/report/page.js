import { Card } from "@/components/ui/field";
import ReportForm from "@/components/my/report-form";

export const metadata = { title: "불편 구간 제보 · 길친구" };

export default function Page() {
  return (
    <Card aria-labelledby="report-title">
      <div className="flex flex-col gap-1">
        <h2 id="report-title" className="text-xl font-bold tracking-tight">불편 구간 제보</h2>
        <p className="text-[0.875rem] text-zinc-600">
          경사가 표시와 다르거나, 계단·단차·고장 난 엘리베이터를 알려 주세요. 관리자가 확인한 뒤 경로 안내에 반영해요.
        </p>
      </div>
      <ReportForm />
    </Card>
  );
}
