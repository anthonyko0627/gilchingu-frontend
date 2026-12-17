import { ArrowUpFromLine, Construction, Footprints, TriangleAlert, CircleHelp } from "lucide-react";
import ElevatorIcon from "@/components/icons/elevator-icon";

/** 이동장벽 종류 (barrier.type) */
export const BARRIER_TYPES = {
  ELEVATOR: { label: "엘리베이터", icon: ElevatorIcon },
  STAIRS: { label: "계단", icon: Footprints },
  CURB: { label: "단차", icon: ArrowUpFromLine },
  CONSTRUCTION: { label: "공사", icon: Construction },
  ETC: { label: "기타", icon: CircleHelp },
};

/** 지금 지나갈 수 없는 곳 (고장 난 엘리베이터, 통행 막힌 공사) */
export const isBlocked = (b) => b.available === false;

/**
 * 같은 API(/api/barriers)로 오지만 작동하는 엘리베이터는 길을 막는 게 아니라 도와주는 편의시설이다.
 * 고장 나면 그 길을 못 쓰게 되니 이동장벽으로 본다.
 */
export const isFacility = (b) => b.type === "ELEVATOR" && !isBlocked(b);

/** 제보 종류 (report.type) */
export const REPORT_TYPES = [
  { value: "STEEP", label: "경사가 표시와 달라요", icon: TriangleAlert },
  { value: "STAIRS", label: "계단이 있어요", icon: Footprints },
  { value: "CURB", label: "단차(턱)가 있어요", icon: ArrowUpFromLine },
  { value: "ELEVATOR_BROKEN", label: "엘리베이터가 고장 났어요", icon: ElevatorIcon },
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

export const SOURCE_LABEL = { PUBLIC_DATA: "공공데이터", REPORT: "제보", OSM: "OpenStreetMap" };

/** 설명에서 OpenStreetMap 관리 번호("OSM way/123")를 뺀다. 관리자가 원본을 찾을 때만 쓰는 값이다 */
export const barrierDetail = (b) => (b.detail || "").replace(/(^| · )OSM (node|way|relation)\/\d+$/, "");

/** 표처럼 좁은 곳에 쓰는 짧은 제보 종류 이름 */
export const REPORT_TYPE_SHORT = {
  STEEP: "급경사",
  STAIRS: "계단",
  CURB: "단차",
  ELEVATOR_BROKEN: "엘리베이터 고장",
  CONSTRUCTION: "공사",
  ETC: "기타",
};

/** 제보 종류 → 등록할 이동장벽 종류 기본값 */
export const REPORT_TO_BARRIER = {
  STEEP: "ETC",
  STAIRS: "STAIRS",
  CURB: "CURB",
  ELEVATOR_BROKEN: "ELEVATOR",
  CONSTRUCTION: "CONSTRUCTION",
  ETC: "ETC",
};
