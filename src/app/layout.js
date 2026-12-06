import { GeistSans } from "geist/font/sans";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import SiteHeader from "@/components/site-header";
import MobileTabBar from "@/components/mobile-tab-bar";
import SiteFooter from "@/components/site-footer";
import AppEffects from "@/components/app-effects";
import NetworkBanner from "@/components/network-banner";
import SyncNotice from "@/components/common/sync-notice";

export const metadata = {
  title: "길친구 · 교통약자 맞춤형 경로 안내",
  description: "경사와 계단을 피해서, 내 조건에 맞는 길을 찾아드려요.",
  applicationName: "길친구",
  appleWebApp: { capable: true, title: "길친구", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport = {
  themeColor: "#8b78d6",
};

/** 화면이 그려지기 전에 저장된 글자 크기를 적용해서, 작은 글씨가 잠깐 보였다가 커지는 깜빡임을 막는다 */
const FONT_SCRIPT = `try{var s=JSON.parse(localStorage.getItem("gilchingu:v1"));var f=s&&s.settings&&s.settings.fontSize;if(f)document.documentElement.dataset.font=f}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="ko" className={GeistSans.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: FONT_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col font-sans">
        <AppEffects />
        {/* 키보드·스크린리더 사용자가 메뉴를 건너뛰고 바로 본문으로 가는 링크 (Tab 을 처음 누르면 보임) */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-[60] focus:rounded-lg focus:bg-zinc-900 focus:px-4 focus:py-3 focus:text-[0.9375rem] focus:font-semibold focus:text-white"
        >
          본문 바로가기
        </a>
        <SiteHeader />
        <NetworkBanner />
        <div className="flex flex-1 flex-col pb-[4.5rem] md:pb-0">
          <div id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">{children}</div>
          <SiteFooter />
        </div>
        <MobileTabBar />
        <SyncNotice />
      </body>
    </html>
  );
}
