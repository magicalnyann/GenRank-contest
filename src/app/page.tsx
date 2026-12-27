import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { buttonStyle } from "@/components/common/buttonStyle";
import JsonLd from "@/components/common/JsonLd";
import SiteFooter from "@/components/common/SiteFooter";
import SiteNav from "@/components/common/SiteNav";
import AllyAnswer from "@/components/duel/AllyAnswer";
import Caption from "@/components/duel/Caption";
import { QuestionSource } from "@/components/duel/SourceLine";
import SpeechBubble from "@/components/duel/SpeechBubble";
import DuelStrip from "@/components/home/DuelStrip";
import TryPanel from "@/components/home/TryPanel";
import { STAGE_STARTERS } from "@/data/starters";
import { assetUrl } from "@/lib/assetUrl";
import { PROOF_LIMIT } from "@/lib/game/allies";
import { moveText, startBonusReasons } from "@/lib/game/weekStory";
import { nextWeekDay, weekLabel } from "@/lib/genrank/format";
import { loadWeek, type Duel } from "@/lib/genrank/weekly";
import { withJosa } from "@/lib/korean";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/site";

import type { Matchup } from "@/lib/genrank/matchup";

/* ========================================
   최애뺏기! - 첫 화면

   열자마자 이 과장에게 말을 걸 수 있다.
   이번 주 GenRank 데이터를 담아 미리 만들어 두고 10분마다 새로 만든다.
======================================== */

export const revalidate = 600;

export const metadata: Metadata = {
  title: { absolute: SITE_TITLE },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

const SECTION_TITLE = "text-[26px] font-black leading-tight lg:text-4xl";

/* ========================================
   이기는 법. 이번 주에 실제로 있었던 답변으로 한 판을 보여 준다.
======================================== */

function HowToWin({ duel }: { duel: Duel & { matchup: Matchup } }) {
  const { stage, matchup } = duel;
  const ally = matchup.allies.find((item) => item.quote)!;

  return (
    <section className="border-b-4 border-game-black bg-white px-4 py-10 text-game-black">
      <div className="mx-auto max-w-xl">
        <h2 className={SECTION_TITLE}>이기는 법</h2>

        <div className="mt-5 space-y-4">
          <Caption>
            상대마다 먼저 꺼내지 않는 속사정이 두 가지 있습니다. 물어서
            알아내면 크게 흔들립니다.
          </Caption>

          <SpeechBubble speaker="me" name="나" className="ml-10">
            <p className="text-[15px] font-bold leading-relaxed">
              {STAGE_STARTERS[stage.id][0]}
            </p>
          </SpeechBubble>

          <Caption>
            말만으로는 설득력 {PROOF_LIMIT}%에서 멈춥니다. 이번 주에{" "}
            {withJosa(matchup.target.label, "을/를")} 꺼낸 AI의 답변을 증거로
            내밀어야 넘어갑니다.
          </Caption>

          <AllyAnswer
            ally={ally}
            className="mr-6"
          />

          <QuestionSource matchup={matchup} />

          <Caption>
            건드리면 안 되는 말, 역린이 있습니다. 밟으면 설득력이 깎이고,
            퀴즈로 맞서거나 그 자리에서 끝나기도 합니다.
          </Caption>
        </div>
      </div>
    </section>
  );
}

/* ========================================
   주마다 바뀌는 것
======================================== */

function WeeklyChange({ duels }: { duels: Array<Duel & { matchup: Matchup }> }) {
  return (
    <section
      className="comic-dots border-b-4 border-game-black bg-game-mint px-4 py-10 text-game-black"
    >
      <div className="mx-auto max-w-3xl">
        <h2 className={SECTION_TITLE}>일요일마다 판이 바뀝니다</h2>

        <p className="mt-2 text-base font-bold leading-relaxed">
          GenRank.com에 새 순위가 나오면 상대의 첫마디, 시작 설득력, 부를 수
          있는 AI가 함께 바뀝니다. 다음 순위는{" "}
          {nextWeekDay(duels[0]!.matchup.weekStart)}에 나옵니다.
        </p>

        <ul className="mt-5 border-t-4 border-game-black">
          {duels.map(({ stage, matchup }) => {
            const reasons = startBonusReasons(matchup);

            return (
              <li
                key={stage.id}
                className="flex items-start justify-between gap-3 border-b-[3px] border-game-black py-3"
              >
                <div className="min-w-0">
                  <p className="text-base font-bold leading-snug">
                    <a
                      href={matchup.target.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-black underline underline-offset-4"
                    >
                      {matchup.target.label}
                    </a>{" "}
                    {moveText(matchup.target)}
                  </p>

                  {reasons.map((item) => (
                    <p
                      key={item.text}
                      className="mt-0.5 text-[15px] font-bold leading-snug"
                    >
                      {item.text}, 시작 +{item.points}%
                    </p>
                  ))}
                </div>

                <p className="shrink-0 text-base font-black tabular-nums">
                  {matchup.startBonus.points}%에서 시작
                </p>
              </li>
            );
          })}
        </ul>

        <p className="mt-3 text-[13px] font-bold leading-snug">
          {weekLabel(duels[0]!.matchup.weekStart)} 순위 · 출처 GenRank.com.
          시작 설득력은 이 게임의 규칙입니다.
        </p>

        <Link
          href="/stages"
          prefetch={false}
          className={`${buttonStyle("yellow", "large")} mt-6 w-full sm:w-auto`}
        >
          상대 고르기
        </Link>
      </div>
    </section>
  );
}

export default async function Home() {
  const duels = await loadWeek();

  const ready = duels.filter(
    (duel): duel is Duel & { matchup: Matchup } => duel.matchup !== null
  );

  const example = ready.find((duel) =>
    duel.matchup.allies.some((ally) => ally.quote)
  );

  return (
    <main className="[--focus:var(--game-black)]">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "VideoGame",
          name: SITE_NAME,
          url: SITE_URL,
          image: `${SITE_URL}/images/og/default.jpg`,
          description: SITE_DESCRIPTION,
          inLanguage: "ko",
          genre: "설득 게임",
          playMode: "https://schema.org/SinglePlayer",
          gamePlatform: "Web browser",
          applicationCategory: "Game",
          operatingSystem: "Any",
          offers: { "@type": "Offer", price: 0, priceCurrency: "KRW" },
        }}
      />

      {/* ====================================
          무슨 게임인지와 바로 걸어 보는 첫마디
      ==================================== */}

      <SiteNav logo={false} />

      <section className="comic-rays border-b-4 border-game-black bg-game-yellow text-game-black">
        <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:items-center lg:gap-10 lg:px-8 lg:py-10">
          <div>
            <div
              aria-hidden="true"
              className="
                h-[122px] border-b-4 border-game-black
                bg-game-yellow bg-cover bg-[center_8%]
                lg:h-[330px] lg:rounded-2xl lg:border-4
              "
              style={{
                backgroundImage: `url("${assetUrl("/images/backgrounds/crowd.webp")}")`,
              }}
            />

            <h1 className="px-4 text-center lg:px-0">
              <Image
                src={assetUrl("/images/ui/main_title.webp")}
                alt={SITE_NAME}
                width={1100}
                height={367}
                preload
                fetchPriority="high"
                className="relative mx-auto -mt-[58px] w-[310px] lg:-mt-24 lg:w-[540px]"
              />

              <span className="mt-1 block text-[22px] font-black leading-[1.25] lg:mt-3 lg:text-[34px]">
                <span className="inline-block">
                  취향 확고한 상대를 말로 설득해
                </span>{" "}
                <span className="inline-block">최애를 바꾸는 게임</span>
              </span>
            </h1>

            <p className="mx-auto mt-2 max-w-md text-balance px-4 text-center text-[15px] font-bold leading-snug lg:mt-3 lg:text-lg">
              라면이나 새 폰을 두고 친구와 뭐가 나은지 말다툼한 날, 그 자리에서
              열어 보세요.
            </p>
          </div>

          <div className="mx-auto max-w-[520px] px-3 pb-6 pt-4 lg:p-0">
            <TryPanel duel={duels[0]!} />
          </div>
        </div>
      </section>

      {/* ====================================
          이번 주 대결
      ==================================== */}

      <section className="border-b-4 border-game-black bg-game-navy px-3 py-10 [--focus:var(--game-mint)]">
        <div className="mx-auto max-w-5xl">
          <h2 className={`${SECTION_TITLE} px-1 text-white`}>
            이번 주, 여섯 명이 버티고 있습니다
          </h2>

          <p className="mt-2 px-1 text-[15px] font-bold leading-relaxed text-white/85">
            {ready[0]
              ? `${weekLabel(ready[0].matchup.weekStart)} GenRank.com의 AI 추천 순위입니다. 순위를 누르면 원래 페이지가 열립니다.`
              : "이번 주 순위를 아직 받지 못했습니다. 대결은 지금도 할 수 있습니다."}
          </p>

          <ul className="mt-5 space-y-5">
            {duels.map((duel, index) => (
              <DuelStrip
                key={duel.stage.id}
                duel={duel}
                side={index % 2 === 0 ? "right" : "left"}
              />
            ))}
          </ul>
        </div>
      </section>

      {example && <HowToWin duel={example} />}

      {ready.length > 0 && <WeeklyChange duels={ready} />}

      <SiteFooter />
    </main>
  );
}
