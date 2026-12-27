import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import AppShell from "@/components/common/AppShell";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/site";

import "./globals.css";

/* 화면이 쓰는 두 굵기만 싣는다. 자주 쓰는 한글만 담은 파일이라
   드문 글자는 기기의 글꼴로 보인다. (SIL Open Font License, fonts/LICENSE) */
const pretendard = localFont({
  src: [
    { path: "./fonts/Pretendard-Bold.subset.woff2", weight: "700" },
    { path: "./fonts/Pretendard-Black.subset.woff2", weight: "900" },
  ],
  variable: "--font-pretendard",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },

  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,

  /* 제목과 설명은 화면마다 정한 title, description 을 따라간다. */
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: SITE_NAME,
    images: [
      {
        url: "/images/og/default.jpg",
        width: 1200,
        height: 630,
        alt: SITE_NAME,
      },
    ],
  },

  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#100d1a",

  /* 노치 옆까지 배경을 채운다. 여백은 .game-safe-area 가 맡는다. */
  viewportFit: "cover",

  /* 키보드가 올라오면 화면 높이(dvh)를 줄여 입력창이 가려지지 않게 한다. */
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${pretendard.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
