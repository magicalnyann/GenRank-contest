import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import SiteFooter from "@/components/common/SiteFooter";
import SiteNav from "@/components/common/SiteNav";
import StageSelect, { type StagePreview } from "@/components/stage/StageSelect";
import { assetUrl } from "@/lib/assetUrl";
import { CHARACTER_NAMES, stageLabel } from "@/lib/game/labels";
import { rankLabel, weekLabel } from "@/lib/genrank/format";
import { loadWeek, newestDuel } from "@/lib/genrank/weekly";
import { withJosa } from "@/lib/korean";
import { OLD_WEEK_NOTICE } from "@/lib/notices";
import { ogImage } from "@/lib/ogImage";

import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 스테이지 선택
   src/app/stages/page.tsx

   이번 주 순위를 담아 미리 만들어 두고 10분마다 새로 만든다.
   카드를 넘기는 일은 StageSelect 가 맡는다.
======================================== */

export const revalidate = 600;

const TITLE = "스테이지 선택";

const DESCRIPTION =
  "신라면, BBQ, 엽기떡볶이, 샤넬, PS5, 아이폰. 이번 주 AI 추천 순위를 들고 버티는 여섯 명 가운데 설득할 상대를 고르세요.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/stages" },
  openGraph: ogImage({ path: "/stages", file: "stages", title: TITLE }),
};

export default async function StagesPage() {
  const duels = await loadWeek();

  const previews: Partial<Record<StageId, StagePreview>> = {};

  for (const { stage, matchup } of duels) {
    if (!matchup) continue;

    const { weekStart, category, current, target } = matchup;

    previews[stage.id] = { weekStart, category, current, target };
  }

  const newest = newestDuel(duels);
  const week = newest?.matchup.weekStart;

  return (
    <main className="text-game-black [--focus:var(--game-black)]">
      <SiteNav />

      <div className="comic-rays border-b-4 border-game-black bg-game-yellow">
        <StageSelect previews={previews} />
      </div>

      {/* 대진표 */}

      <section className="bg-white px-3 py-9">
        <div className="mx-auto max-w-3xl">
          <h2 className="px-1 text-2xl font-black">이번 주 대진표</h2>

          {/* 받아 둔 순위가 없다는 안내는 바로 위 StageSelect 가 적는다. */}
          {newest && week && (
            <p className="mt-1 px-1 text-sm font-bold leading-snug">
              {weekLabel(week)} AI 추천 순위 · 출처 GenRank.com
              {newest.isOld && (
                <span className="mt-1 block">{OLD_WEEK_NOTICE}</span>
              )}
            </p>
          )}

          <ul className="mt-4 border-t-4 border-game-black">
            {duels.map(({ stage, matchup }) => (
              <li key={stage.id} className="border-b-[3px] border-game-black">
                <Link
                  href={`/stages/${stage.id}`}
                  prefetch={false}
                  className="flex items-center gap-3 px-1 py-2.5"
                >
                  <Image
                    src={assetUrl(stage.chibiImage)}
                    alt=""
                    width={384}
                    height={384}
                    className="h-16 w-16 shrink-0"
                  />

                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-bold">
                      {stageLabel(stage.id)} · {CHARACTER_NAMES[stage.id]} ·
                      대화 {stage.maxTurns}번
                    </span>

                    <span className="block text-base font-black leading-snug">
                      {matchup
                        ? `${matchup.current.label} ${rankLabel(matchup.current.rank)}에서 ${matchup.target.label} ${withJosa(rankLabel(matchup.target.rank), "으로/로")}`
                        : `${stage.currentBrand}에서 ${withJosa(stage.targetBrand, "으로/로")}`}
                    </span>

                    {matchup && matchup.weekStart !== week && (
                      <span className="block text-[13px] font-bold">
                        {weekLabel(matchup.weekStart)} 순위
                      </span>
                    )}
                  </span>

                  <ChevronRight
                    aria-hidden="true"
                    size={24}
                    strokeWidth={3.5}
                    className="shrink-0"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
