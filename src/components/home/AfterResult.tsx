import Link from "next/link";

import { buttonStyle } from "@/components/common/buttonStyle";
import { evidenceLines, hasAnswer } from "@/lib/game/friendMessage";
import { CHARACTER_NAMES } from "@/lib/game/labels";
import { weekLabel } from "@/lib/genrank/format";
import { withJosa } from "@/lib/korean";

import type { Matchup } from "@/lib/genrank/matchup";
import type { Duel } from "@/lib/genrank/weekly";

/* ========================================
   최애뺏기! - 한 판이 끝난 뒤에 이어지는 것

   결과 화면이 다음에 할 일로 이어 준다는 것을 첫 화면에서 미리 보여 준다.
   "친구에게 보낼 글"은 결과 화면이 쓰는 것과 같은 코드로, 이번 주 데이터로 만든다.
======================================== */

export default function AfterResult({
  duel: { stage, matchup },
  next,
  endingCount,
  tabooCount,
  titleClass,
}: {
  duel: Duel & { matchup: Matchup };
  /* 이 상대를 이기면 이어지는 다음 상대 */
  next: Duel | null;
  endingCount: number;
  tabooCount: number;
  titleClass: string;
}) {
  const name = CHARACTER_NAMES[stage.id];
  const evidence = evidenceLines(matchup);

  return (
    <section className="border-b-4 border-game-black bg-game-navy px-4 py-10 text-white">
      <div className="mx-auto max-w-3xl">
        <h2 className={titleClass}>한 판이 끝나면</h2>

        <p className="mt-2 text-[15px] font-bold leading-relaxed text-white/85">
          결과 화면은 점수만 보여 주고 끝나지 않습니다. 이겼든 졌든 바로 할
          일이 이어집니다.
        </p>

        <ol className="mt-5 space-y-4">
          <li className="rounded-2xl border-4 border-game-black bg-white p-3.5 text-game-black shadow-[0_5px_0_#100b19]">
            <h3 className="text-lg font-black leading-snug">
              이기면: 말다툼하던 친구에게 보낼 글을 복사합니다
            </h3>

            {/* 그 브랜드를 꺼낸 AI 가 없는 주에는 순위만 붙는다. 없는 답을 붙인다고 적지 않는다. */}
            <p className="mt-1 text-[15px] font-bold leading-relaxed">
              {hasAnswer(matchup)
                ? `${withJosa(name, "을/를")} 넘긴 내 말에, 같은 질문에 AI가 실제로 한 답을 붙여 줍니다. 이번 주라면 이런 글이 붙습니다.`
                : evidence.length > 0
                  ? `${withJosa(name, "을/를")} 넘긴 내 말에 이번 주 AI 추천 순위를 붙여 줍니다. 이번 주라면 이런 글이 붙습니다.`
                  : `${withJosa(name, "을/를")} 넘긴 내 말을 한 번에 복사해 줍니다.`}
            </p>

            {evidence.length > 0 && (
              <blockquote className="mt-3 border-l-4 border-game-black bg-game-mint/40 px-3 py-2 text-[15px] font-bold leading-relaxed">
                {evidence.map((line) => (
                  <p key={line} className="break-words">
                    {line}
                  </p>
                ))}

                <p className="mt-1 text-[13px]">
                  {weekLabel(matchup.weekStart)} ·{" "}
                  <a
                    href={(matchup.question ?? matchup.category).url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4"
                  >
                    {matchup.question
                      ? "출처 GenRank.com의 이 질문 페이지"
                      : "출처 GenRank.com의 이 카테고리 순위"}
                  </a>
                </p>
              </blockquote>
            )}

            <p className="mt-3 text-[15px] font-bold leading-relaxed">
              글 아래의 ‘글 복사하기’ 단추로 대화방에 붙이고, 화면 맨 아래의 ‘
              {next ? `다음 상대, ${CHARACTER_NAMES[next.stage.id]}` : "다음 상대"}
              ’ 단추를 누르면 곧바로 다음 판이 시작됩니다. ‘일요일 알림을
              캘린더에 넣기’ 단추도 같은 화면에 있습니다.
            </p>
          </li>

          <li className="rounded-2xl border-4 border-game-black bg-white p-3.5 text-game-black shadow-[0_5px_0_#100b19]">
            <h3 className="text-lg font-black leading-snug">
              지면: 무엇을 놓쳤는지 짚어 주고 다시 도전합니다
            </h3>

            <p className="mt-1 text-[15px] font-bold leading-relaxed">
              부르지 않은 AI 지원군, 듣지 못한 속사정, 밟은 역린을 알려 줍니다.
              진 판에서도 엔딩 하나를 얻습니다.
            </p>
          </li>

          <li className="rounded-2xl border-4 border-game-black bg-white p-3.5 text-game-black shadow-[0_5px_0_#100b19]">
            <h3 className="text-lg font-black leading-snug">
              어느 쪽이든: 기록이 쌓이고 공유할 수 있습니다
            </h3>

            <p className="mt-1 text-[15px] font-bold leading-relaxed">
              결과를 이미지 한 장으로 공유합니다. 엔딩 {endingCount}개와 역린{" "}
              {tabooCount}가지가 도감에 모이고, 이긴 판은 적게 말할수록 랭킹
              위쪽에 오릅니다.
            </p>

            <p className="mt-3 flex flex-wrap gap-2">
              <Link
                href="/ranking"
                prefetch={false}
                className={buttonStyle("white", "small")}
              >
                랭킹
              </Link>
              <Link
                href="/collection/endings"
                prefetch={false}
                className={buttonStyle("white", "small")}
              >
                엔딩 도감
              </Link>
              <Link
                href="/collection/taboos"
                prefetch={false}
                className={buttonStyle("white", "small")}
              >
                역린 도감
              </Link>
            </p>
          </li>
        </ol>
      </div>
    </section>
  );
}
