import { Accessibility, Bookmark, Navigation, UserRound } from "lucide-react";

/** 메뉴 구조도 v4의 대메뉴 4개 */
export const MENUS = [
  { href: "/", label: "길 찾기", icon: Navigation },
  { href: "/info", label: "경사·장벽 정보", icon: Accessibility },
  { href: "/saved", label: "저장", icon: Bookmark },
  { href: "/my", label: "마이페이지", icon: UserRound },
];

export function isActive(pathname, href) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
