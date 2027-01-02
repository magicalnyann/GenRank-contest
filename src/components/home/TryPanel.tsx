import RankPlates from "@/components/duel/RankPlates";
import { RankSource } from "@/components/duel/SourceLine";
import SpeechBubble from "@/components/duel/SpeechBubble";
import { STAGE_STARTERS } from "@/data/starters";
import { assetUrl } from "@/lib/assetUrl";
import { getCharacterImagePath } from "@/lib/game/characterFiles";
import { CHARACTER_NAMES } from "@/lib/game/labels";
import { withJosa } from "@/lib/korean";
import { NO_WEEK_NOTICE } from "@/lib/notices";

import FirstLine from "./FirstLine";

import type { Duel } from "@/lib/genrank/weekly";

/* ========================================
   최애뺏기! - 첫 화면에서 바로 시작하는 한 판
======================================== */

export default function TryPanel({
  duel: { stage, matchup, opening },
}: {
  duel: Duel;
}) {
  const name = CHARACTER_NAMES[stage.id];

  return (
    <section
      aria-labelledby="try-title"
      className="
        overflow-hidden rounded-2xl border-4 border-game-black
        bg-game-navy text-white shadow-[0_6px_0_#100b19]
        [--focus:var(--game-mint)]
      "
    >
      <h2
        id="try-title"
        className="px-3 pb-1.5 pt-2 text-center text-lg font-black leading-tight lg:pb-2 lg:pt-2.5"
      >
        {name}의 최애를 {withJosa(stage.targetBrand, "으로/로")} 바꿔 보세요
      </h2>

      <div className="px-3 pb-3">
        <RankPlates stage={stage} matchup={matchup} compact />

        {!matchup && (
          <p className="mt-2 text-center text-[13px] font-bold leading-snug text-white/85">
            {NO_WEEK_NOTICE}
          </p>
        )}
      </div>

      <div
        className="relative h-[104px] overflow-hidden border-t-4 border-game-black bg-cover bg-[center_30%] lg:h-44"
        style={{ backgroundImage: `url("${assetUrl(stage.backgroundImage)}")` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={assetUrl(getCharacterImagePath(stage.id, opening.emotion))}
          alt={name}
          fetchPriority="high"
          className="absolute left-1/2 top-1 w-[258px] max-w-none -translate-x-1/2 lg:top-2 lg:w-[300px]"
        />
      </div>

      <div className="relative -mt-5 px-3 pb-3">
        <SpeechBubble
          speaker="opponent"
          name={name}
          tail="up"
          tailAt="left-1/2"
        >
          <p className="text-base font-bold leading-normal lg:leading-relaxed">
            {opening.message}
          </p>
        </SpeechBubble>

        <div className="mt-3">
          <FirstLine
            stageId={stage.id}
            npcName={name}
            starters={STAGE_STARTERS[stage.id]}
          />
        </div>

        {matchup && (
          <RankSource matchup={matchup} className="mt-3 text-white/80" />
        )}
      </div>
    </section>
  );
}
