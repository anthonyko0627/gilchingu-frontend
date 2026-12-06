import { MapPinOff } from "lucide-react";
import StatusScreen, { ButtonLink } from "@/components/common/status-screen";

export const metadata = { title: "페이지를 찾을 수 없어요 · 길친구" };

export default function NotFound() {
  return (
    <StatusScreen
      icon={MapPinOff}
      code="404"
      title="찾는 페이지가 없어요"
      actions={
        <>
          <ButtonLink href="/">길 찾기로 가기</ButtonLink>
          <ButtonLink href="/saved" variant="outline">저장한 장소 보기</ButtonLink>
        </>
      }
    >
      주소가 바뀌었거나 없어진 페이지예요. 주소를 다시 확인하거나 아래 버튼으로 이동해 주세요.
    </StatusScreen>
  );
}
