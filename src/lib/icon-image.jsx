import { ImageResponse } from "next/og";

const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9147F0"/><stop offset="1" stop-color="#4A12C4"/></linearGradient></defs><path d="M256 24C143 24 64 106 64 212c0 120 128 216 168 266a30 30 0 0 0 48 0c40-50 168-146 168-266C448 106 369 24 256 24z" fill="url(#g)"/><circle cx="256" cy="212" r="118" fill="#FFFFFF"/><path d="M318 152c10-5 20 5 15 15l-62 128c-6 12-23 10-26-3l-14-52-52-14c-13-3-15-20-3-26z" fill="#5B21C8" stroke="#5B21C8" stroke-width="6" stroke-linejoin="round"/></svg>`;
const LOGO_SRC = `data:image/svg+xml;base64,${Buffer.from(LOGO_SVG).toString("base64")}`;

/**
 * 흰 바탕 가운데에 핀 로고를 놓은 PNG 아이콘.
 * 로고를 72% 크기로 두어서 안드로이드가 동그랗게 잘라도(maskable) 핀이 잘리지 않는다.
 */
export function iconImage(size) {
  const logo = Math.round(size * 0.72);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#ffffff" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO_SRC} width={logo} height={logo} alt="" />
      </div>
    ),
    { width: size, height: size },
  );
}
