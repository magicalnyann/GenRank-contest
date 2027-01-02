import Link from "next/link";

import { buttonStyle } from "@/components/common/buttonStyle";
import CharacterHead from "@/components/duel/CharacterHead";
import { RankCat } from "@/components/duel/NoRankCats";
import RankPlates from "@/components/duel/RankPlates";
import { CHARACTER_NAMES, stageLabel } from "@/lib/game/labels";
import { weekLabel } from "@/lib/genrank/format";
import { withJosa } from "@/lib/korean";
import { NO_RANK_CATS } from "@/lib/notices";

import type { Duel } from "@/lib/genrank/weekly";

/* ========================================
   최애뺏기! - 이번 주 대결 한 칸

   얼굴은 바깥쪽 끝에 붙이고, 좌우를 번갈아 놓는다.
======================================== */

export default function DuelStrip({
  duel: { stage, matchup },
  week = null,
  side,
  eager = false,
}: {
  duel: Duel;

  /* 화면에 크게 적은 주간. 이 대결만 다른 주의 순위면 그 주를 적는다. */
  week?: string | null;

  /* 얼굴이 있는 쪽 */
  side: "left" | "right";

  /* 화면을 열자마자 보이는 자리에 있는지 */
  eager?: boolean;
}) {
  const name = CHARACTER_NAMES[stage.id];
  const isRight = side === "right";

  return (
    <li
      className="
        overflow-hidden rounded-2xl border-4 border-game-black
        bg-white text-game-black [--focus:var(--game-black)]
        lg:grid lg:grid-cols-2
      "
    >
      <div
        className={`
          comic-rays flex items-end border-game-black
          border-b-4 lg:border-b-0
          ${isRight ? "flex-row-reverse lg:order-2 lg:border-l-4" : "lg:border-r-4"}
        `}
        style={{ backgroundColor: stage.themeColor }}
      >
        <CharacterHead
          stageId={stage.id}
          side={side}
          eager={eager}
          /* 5번 그림은 얼굴이 작게 들어 있어 조금 크게 놓는다. */
          className={
            stage.id === 5 ? "h-[150px] lg:h-[205px]" : "h-[138px] lg:h-[190px]"
          }
        />

        <div className="min-w-0 flex-1 self-center px-3 py-4 lg:px-5">
          <p className="text-[13px] font-black">
            {stageLabel(stage.id)} · 대화 {stage.maxTurns}번
          </p>

          <h3 className="mt-1 text-[21px] font-black leading-[1.25] lg:text-2xl">
            {name}의 최애를 {withJosa(stage.targetBrand, "으로/로")}
          </h3>
        </div>
      </div>

      <div className="space-y-3 p-3 lg:self-center lg:p-5">
        <RankPlates stage={stage} matchup={matchup} />

        {matchup && week && matchup.weekStart !== week && (
          <p className="text-[13px] font-bold leading-snug">
            이 대결은 {weekLabel(matchup.weekStart)}의 순위입니다.
          </p>
        )}

        {!matchup && <RankCat stageId={stage.id}>{NO_RANK_CATS}</RankCat>}

        <p className="text-[15px] font-bold leading-relaxed">
          {matchup ? matchup.fact.headline : `“${stage.quote}”`}
        </p>

        <div className="flex items-center gap-4">
          <Link
            href={`/play/${stage.id}`}
            prefetch={false}
            className={`${buttonStyle("pink")} pixel-nav-button pixel-rose shrink-0 whitespace-nowrap`}
          >
            말 걸기
          </Link>

          <Link
            href={`/stages/${stage.id}`}
            prefetch={false}
            className="py-2.5 text-[15px] font-black underline decoration-2 underline-offset-4"
          >
            AI마다 뭐라고 답했나
          </Link>
        </div>
      </div>
    </li>
  );
}
