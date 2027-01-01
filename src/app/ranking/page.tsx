import type { Metadata } from "next";

import SiteFooter from "@/components/common/SiteFooter";
import SiteNav from "@/components/common/SiteNav";
import RankingBoard from "@/components/ranking/RankingBoard";
import { MAX_TURN_BONUS, POINTS_PER_DIFFICULTY } from "@/lib/game/score";
import { ogImage } from "@/lib/ogImage";
import { getPlayerService } from "@/lib/server/playerService";

import type { RankingResponse } from "@/lib/server/contracts";

/* ========================================
   최애뺏기! - 랭킹
   src/app/ranking/page.tsx

   전체 랭킹을 담아 미리 만들어 두고 5분마다 새로 만든다.
======================================== */

export const revalidate = 300;

const TITLE = "명예의 전당";

const DESCRIPTION =
  "최애뺏기! 랭킹입니다. 어려운 상대를 적은 대화로 설득할수록 점수가 높습니다. 전체 순위와 상대별 순위를 볼 수 있습니다.";

export const metadata: Metadata = {
  title: `랭킹, ${TITLE}`,
  description: DESCRIPTION,
  alternates: { canonical: "/ranking" },
  openGraph: ogImage({ path: "/ranking", file: "ranking", title: TITLE }),
};

/* 읽지 못하면 비워 두고, 화면이 열린 뒤에 다시 받는다. */
async function loadRanking(): Promise<RankingResponse | null> {
  try {
    return await getPlayerService().ranking({ limit: 100, userId: null });
  } catch (error) {
    console.warn(
      `[ranking] 순위 없이 만듭니다. ${error instanceof Error ? error.message : String(error)}`
    );

    return null;
  }
}

export default async function RankingPage() {
  const initial = await loadRanking();

  return (
    <main className="bg-white text-game-black [--focus:var(--game-black)]">
      <SiteNav />

      <header className="comic-rays border-b-4 border-game-black bg-game-yellow px-4 py-7">
        <div className="mx-auto max-w-3xl">
          <h1
          className="text-[32px] font-bold leading-tight lg:text-5xl"
          style={{
          fontFamily: "Galmuri11, sans-serif",
          textShadow: "2px 2px 0 #FFFFFF",
        }}
>
            {TITLE}
          </h1>
          <p className="mt-2 text-base font-bold leading-relaxed">
          별 하나당 {POINTS_PER_DIFFICULTY.toLocaleString("ko-KR")}점 + 아낀 대화만큼 최대{" "}
          {MAX_TURN_BONUS.toLocaleString("ko-KR")}점 보너스. 상대별 최고 기록만 합산해 순위를 매깁니다.
          </p>
        </div>
      </header>

      <RankingBoard initial={initial} />

      <div className="h-12" />

      <SiteFooter />
    </main>
  );
}
