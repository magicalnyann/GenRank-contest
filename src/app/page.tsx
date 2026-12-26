import type { Metadata } from "next";
import Link from "next/link";
import { ChartNoAxesColumn } from "lucide-react";

import { SoundButton } from "@/components/common/IconButtons";
import JsonLd from "@/components/common/JsonLd";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

/* ========================================
   최애뺏기! - 메인 화면
   src/app/page.tsx
======================================== */

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <main
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100dvh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#100d1a",
        overflow: "hidden",
      }}
    >
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "VideoGame",
          name: SITE_NAME,
          url: SITE_URL,
          image: `${SITE_URL}/images/og/default.jpg`,
          description: SITE_DESCRIPTION,
          inLanguage: "ko",
          genre: "설득 시뮬레이션",
          playMode: "https://schema.org/SinglePlayer",
          gamePlatform: "Web browser",
          applicationCategory: "Game",
          operatingSystem: "Any",
          offers: { "@type": "Offer", price: 0, priceCurrency: "KRW" },
        }}
      />

      {/* 9:16 그림이 닿지 않는 곳을 흐린 그림으로 채운다. */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: "-40px",
          backgroundImage:
            "url('/images/backgrounds/main.webp')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          filter: "blur(22px) brightness(0.55)",
        }}
      />

      {/* 게임 화면 */}
      <div
        style={{
          position: "relative",
          width: "min(100vw, 56.25dvh, 480px)",
          aspectRatio: "9 / 16",
          overflow: "hidden",
          backgroundColor: "#ffdf00",
        }}
      >
        {/* 메인 일러스트 */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "url('/images/backgrounds/main.webp')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            zIndex: 1,
          }}
        />

        {/* 상단 버튼 */}
        <div
          style={{
            position: "absolute",
            top: "max(12px, env(safe-area-inset-top))",
            left: 12,
            right: 12,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            zIndex: 3,
          }}
        >
          {/* 대부분 누르지 않고 게임을 시작하므로 그림까지 미리 받지 않는다. */}

          <Link
            href="/stages/1"
            prefetch={false}
            className="
              game-button flex h-9 items-center gap-1.5
              rounded-lg border-[3px] border-game-black
              bg-white px-2.5
              text-xs font-black text-game-black
              shadow-[0_3px_0_#100b19]
            "
          >
            <ChartNoAxesColumn size={17} strokeWidth={3} />
            GenRank AI 추천 데이터
          </Link>

          <SoundButton size="small" />
        </div>

        <p className="sr-only">{SITE_DESCRIPTION}</p>

        {/* 제목 로고 */}
        <h1
          style={{
            position: "absolute",
            bottom: "9%",
            left: "2%",
            width: "96%",
            height: "17%",
            backgroundImage:
              "url('/images/ui/main_title.webp')",
            backgroundSize: "contain",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            zIndex: 2,
          }}
        >
          <span className="sr-only">{SITE_NAME}</span>
        </h1>

        {/* 게임 시작 버튼 */}
        <Link
          href="/stages"
          aria-label="게임 시작"
          className="game-button"
          style={{
            position: "absolute",
            bottom: "1.5%",
            left: "20%",
            width: "60%",
            height: "7%",
            backgroundImage:
              "url('/images/ui/start_button.webp')",
            backgroundSize: "contain",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            cursor: "pointer",
            zIndex: 3,
          }}
        />
      </div>
    </main>
  );
}
