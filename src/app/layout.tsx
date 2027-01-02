import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import AppShell from "@/components/common/AppShell";
import DesignTokens from "@/components/common/DesignTokens";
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

/* 메뉴와 제목에 쓰는 도트 글꼴. 쓰는 화면에서만 받는다.
   한글은 본문 글꼴과 같은 글자만 담았다. (SIL Open Font License, fonts/LICENSE-*.txt) */
const galmuri = localFont({
  src: "./fonts/Galmuri11-Bold.subset.woff2",
  weight: "700",
  variable: "--font-galmuri",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const pressStart = localFont({
  src: "./fonts/PressStart2P-Regular.woff2",
  weight: "400",
  variable: "--font-press-start",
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

  /* 노치 옆까지 배경을 채운다. 옆 여백은 designTokens.ts 의 body 가 맡는다. */
  viewportFit: "cover",

  /* 키보드가 올라오면 화면 높이(dvh)를 줄여 입력창이 가려지지 않게 한다. */
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${pretendard.variable} ${galmuri.variable} ${pressStart.variable} h-full antialiased`}
    >
      <head>
        <DesignTokens />
      </head>

      <body className="min-h-full flex flex-col">
        {/* 대화는 자바스크립트로 주고받는다. 꺼져 있으면 그 사실과 할 일을 알린다. */}
        <noscript>
          <p className="border-b-4 border-game-black bg-game-yellow px-4 py-3 text-[15px] font-bold leading-snug text-game-black">
            자바스크립트가 꺼져 있어 대화를 시작할 수 없습니다. 브라우저
            설정에서 켠 뒤 다시 열어 주세요. 순위와 AI 답변은 지금도 읽을 수
            있습니다.
          </p>
        </noscript>

        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
