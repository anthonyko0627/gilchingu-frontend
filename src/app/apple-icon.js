import { iconImage } from "@/lib/icon-image";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** 아이폰 홈 화면 아이콘 */
export default function AppleIcon() {
  return iconImage(180);
}
