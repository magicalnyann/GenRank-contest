import Link from "next/link";

import { buttonStyle } from "@/components/common/buttonStyle";
import CharacterHead from "@/components/duel/CharacterHead";
import RankPlates from "@/components/duel/RankPlates";
import { CHARACTER_NAMES, stageLabel } from "@/lib/game/labels";
import { withJosa } from "@/lib/korean";

import type { Duel } from "@/lib/genrank/weekly";

/* ========================================
   최애뺏기! - 이번 주 대결 한 칸

   얼굴은 바깥쪽 끝에 붙이고, 좌우를 번갈아 놓는다.
======================================== */

export default function DuelStrip({
  duel: { stage, matchup },
  side,
  eager = false,
}: {
  duel: Duel;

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
        bg-white text-game-black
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
          className={
            stage.id === 5
              ? "h-[150px] lg:h-[205px]"
              : "h-[138px] lg:h-[190px]"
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

        {/* GenRank 데이터 및 미수신 안내 */}
        <div className="space-y-3 p-3 lg:self-center lg:p-5">
        {matchup ? (
          <>
            <RankPlates matchup={matchup} />

            <p className="mt-3 text-[15px] font-bold leading-relaxed">
              {matchup.fact.headline}
            </p>
          </>
        ) : (
          <>
            {/* 스테이지별 픽셀 고양이 */}

            <div
              role="status"
              className="
                flex min-h-[90px] w-full
                items-center gap-3
              "
            >
              <div
                aria-hidden="true"
                className="
                  h-[76px] w-[30%] shrink-0
                  bg-contain bg-center bg-no-repeat
                  lg:h-[90px]
                "
                style={{
                  backgroundImage: `url('/images/ui/genrank-cat-${stage.id}.png')`,
                }}
              />

              <p
                className="
                  flex-1 text-center
                  text-[14px] font-bold
                  leading-relaxed text-game-navy
                  lg:text-[17px]
                "
                style={{
                  fontFamily: "Galmuri11, sans-serif",
                }}
              >
                GenRank 데이터를
                <br />
                가져오지 못했다냥....
              </p>
            </div>

            {/* 기존 캐릭터 대사 유지 */}

            <p className="mt-3 text-[15px] font-bold leading-relaxed">
              “{stage.quote}”
            </p>
          </>
        )}

        <div className="flex items-center gap-4">
          <Link
            href={`/play/${stage.id}`}
            prefetch={false}
            className={`${buttonStyle("pink")} pixel-nav-button pixel-close shrink-0 whitespace-nowrap`}
          >
            말 걸기
          </Link>

          <Link
            href={`/stages/${stage.id}`}
            prefetch={false}
            className="py-2 text-[15px] font-black underline decoration-2 underline-offset-4"
          >
            AI마다 뭐라고 답했나
          </Link>
        </div>
      </div>
    </li>
  );
}
