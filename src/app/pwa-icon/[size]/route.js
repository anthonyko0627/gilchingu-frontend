import { iconImage } from "@/lib/icon-image";

const SIZES = ["192", "512"];

export const dynamic = "force-static";
export function generateStaticParams() {
  return SIZES.map((size) => ({ size }));
}

/** 홈 화면 아이콘 PNG (manifest 에서 쓴다): /pwa-icon/192, /pwa-icon/512 */
export async function GET(_req, { params }) {
  const { size } = await params;
  if (!SIZES.includes(size)) return new Response("Not found", { status: 404 });
  return iconImage(Number(size));
}
