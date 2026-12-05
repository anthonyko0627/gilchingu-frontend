import { ArrowUpFromLine, Construction, Footprints, MoveVertical, TriangleAlert, CircleHelp } from "lucide-react";

/** 이동장벽 종류 (barrier.type) */
export const BARRIER_TYPES = {
  ELEVATOR: { label: "엘리베이터", icon: MoveVertical },
  STAIRS: { label: "계단", icon: Footprints },
  CURB: { label: "단차", icon: ArrowUpFromLine },
  CONSTRUCTION: { label: "공사", icon: Construction },
  ETC: { label: "기타", icon: CircleHelp },
};

/** 제보 종류 (report.type) */
export const REPORT_TYPES = [
  { value: "STEEP", label: "경사가 표시와 달라요", icon: TriangleAlert },
  { value: "STAIRS", label: "계단이 있어요", icon: Footprints },
  { value: "CURB", label: "단차(턱)가 있어요", icon: ArrowUpFromLine },
  { value: "ELEVATOR_BROKEN", label: "엘리베이터가 고장 났어요", icon: MoveVertical },
  { value: "CONSTRUCTION", label: "공사 중이에요", icon: Construction },
  { value: "ETC", label: "기타", icon: CircleHelp },
];

/** 제보 처리 상태 (report.status) */
export const REPORT_STATUS = {
  RECEIVED: { label: "접수됨", variant: "neutral" },
  CHECKING: { label: "확인 중", variant: "warn" },
  APPLIED: { label: "반영됨", variant: "brand" },
  REJECTED: { label: "반영 안 됨", variant: "danger" },
};

export const SOURCE_LABEL = { PUBLIC_DATA: "공공데이터", REPORT: "제보" };
