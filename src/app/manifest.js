/** PWA 설정: 휴대폰 홈 화면에 앱처럼 추가할 수 있게 한다 */
export default function manifest() {
  return {
    name: "길친구 · 교통약자 맞춤형 경로 안내",
    short_name: "길친구",
    description: "경사와 계단을 피해서, 내 조건에 맞는 길을 찾아드려요.",
    lang: "ko",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#8b78d6",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "길 찾기", url: "/" },
      { name: "저장", url: "/saved" },
    ],
  };
}
