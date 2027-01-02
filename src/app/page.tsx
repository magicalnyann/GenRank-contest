import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CalendarPlus } from "lucide-react";

import { buttonStyle } from "@/components/common/buttonStyle";
import JsonLd from "@/components/common/JsonLd";
import SiteFooter from "@/components/common/SiteFooter";
import SiteNav from "@/components/common/SiteNav";
import AllyAnswer from "@/components/duel/AllyAnswer";
import Caption from "@/components/duel/Caption";
import { QuestionSource } from "@/components/duel/SourceLine";
import SpeechBubble from "@/components/duel/SpeechBubble";
import AfterResult from "@/components/home/AfterResult";
import DuelStrip from "@/components/home/DuelStrip";
import Faq, { faqItems } from "@/components/home/Faq";
import HiddenBossStrip from "@/components/home/HiddenBossStrip";
import RollingRank from "@/components/home/RollingRank";
import TryPanel from "@/components/home/TryPanel";
import WeekFindings from "@/components/home/WeekFindings";
import WeekFindingsFallback from "@/components/home/WeekFindingsFallback";
import { STAGE_STARTERS } from "@/data/starters";
import { assetUrl } from "@/lib/assetUrl";
import { PROOF_LIMIT } from "@/lib/game/allies";
import {
  HOOK_WITHOUT_RANK,
  hookRanks,
  moveText,
  startBonusReasons,
} from "@/lib/game/weekStory";
import { nextRankText, weekLabel } from "@/lib/genrank/format";
import {
  loadFindings,
  loadWeek,
  newestDuel,
  type ReadyDuel,
} from "@/lib/genrank/weekly";
import { withJosa } from "@/lib/korean";
import { OLD_WEEK_NOTICE } from "@/lib/notices";
import { googleCalendarUrl, reminderAfterWeek } from "@/lib/reminder";
import { endingCollectionOf, tabooCollectionOf } from "@/lib/server/collections";
import { isQuizEnabled } from "@/lib/server/config";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/site";

/* ========================================
   최애뺏기! - 첫 화면

   열자마자 이 과장에게 말을 걸 수 있다.
   이번 주 GenRank 데이터를 담아 미리 만들어 두고 10분마다 새로 만든다.

   위에서부터: 누가 언제 여는지와 바로 해 보는 한 판 → 이번 주 AI 답에서 찾은 것
   → 끝난 뒤 이어지는 것 → 주마다 바뀌는 것 → 이기는 법 → 여섯 대결 → 묻는 것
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

function HowToWin({ duel }: { duel: ReadyDuel }) {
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

function WeeklyChange({
  duels,
  newest,
}: {
  duels: ReadyDuel[];
  newest: ReadyDuel;
}) {
  const { weekStart } = newest.matchup;

  return (
    <section
      className="comic-dots border-b-4 border-game-black bg-game-mint px-4 py-10 text-game-black"
    >
      <div className="mx-auto max-w-3xl">
        <h2 className={SECTION_TITLE}>일요일마다 판이 바뀝니다</h2>

        <p className="mt-2 text-base font-bold leading-relaxed">
          GenRank.com에 새 순위가 나오면 상대의 첫마디, 시작 설득력, 부를 수
          있는 AI가 함께 바뀝니다. {nextRankText(weekStart, newest.isOld)}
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
                    {matchup.weekStart !== weekStart &&
                      ` (${weekLabel(matchup.weekStart)})`}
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
          {weekLabel(weekStart)} 순위 · 출처 GenRank.com. 시작 설득력은 이
          게임의 규칙입니다.
        </p>

        {/* ================================
            새 순위가 나오는 날 다시 오게 하는 알림
        ================================ */}

        <div className="mt-6 rounded-2xl border-4 border-game-black bg-white p-3.5 shadow-[0_5px_0_#100b19]">
          <h3 className="text-lg font-black leading-snug">
            새 순위가 나오는 일요일에 알림 받기
          </h3>

          <p className="mt-1 text-[15px] font-bold leading-relaxed">
            매주 일요일 오전 10시에 울리는 일정을 내 캘린더에 넣습니다.
            연락처는 받지 않습니다.
          </p>

          <p className="mt-3 flex flex-wrap gap-2">
            <a href="/reminder.ics" className={buttonStyle("mint", "small")}>
              <CalendarPlus aria-hidden="true" size={16} strokeWidth={3} />
              캘린더에 넣기
            </a>

            <a
              href={googleCalendarUrl(reminderAfterWeek(weekStart))}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonStyle("white", "small")}
            >
              구글 캘린더에 넣기
            </a>
          </p>
        </div>

        <Link
          href="/stages"
          prefetch={false}
          className={`${buttonStyle("yellow", "large")} mt-6 w-full sm:w-auto`}
        >
          스테이지 선택
        </Link>
      </div>
    </section>
  );
}

export default async function Home() {
  const [duels, findings] = await Promise.all([loadWeek(), loadFindings()]);

  const ready = duels.filter(
    (duel): duel is ReadyDuel => duel.matchup !== null
  );

  const newest = newestDuel(duels);

  const example = ready.find((duel) =>
    duel.matchup.allies.some((ally) => ally.quote)
  );

  const first = duels[0]!.stage;
  const ranks = hookRanks(duels.map((duel) => duel.matchup));

  const endingCount = endingCollectionOf([]).total;
  const tabooCount = tabooCollectionOf([], isQuizEnabled()).total;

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
        {/* 휴대폰에서는 제목 바로 아래에 말을 거는 칸이 오고, 소개는 그 아래로 간다.
            넓은 화면에서는 왼쪽에 제목과 소개, 오른쪽에 말을 거는 칸이 놓인다. */}
        <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-x-10 lg:px-8 lg:py-10">
          <h1 className="text-center lg:col-start-1 lg:row-start-1 lg:self-end">
            {/* 태블릿이나 옆으로 눕힌 휴대폰에서 그림이 화면을 다 차지하면
                아래의 대화 칸이 보이지 않는다. 폭과 높이에 맞춰 줄인다. */}
            <Image
              src={assetUrl("/images/backgrounds/main-visual.webp")}
              alt={SITE_NAME}
              width={1200}
              height={675}
              preload
              fetchPriority="high"
              className="
                mx-auto h-auto w-full max-w-[min(520px,100svh)]
                border-b-4 border-game-black min-[521px]:border-x-4
                lg:max-w-none lg:rounded-2xl lg:border-4
              "
            />

            <span className="mt-2 block px-4 text-[22px] font-black leading-[1.25] lg:mt-5 lg:px-0 lg:text-[34px]">
              {ranks.length > 0 ? (
                <RollingRank ranks={ranks} />
              ) : (
                <span className="block">{HOOK_WITHOUT_RANK}</span>
              )}{" "}
              <span className="block">그래도 바꾸게 할 수 있을까요?</span>
            </span>
          </h1>

          <div className="mx-auto max-w-[520px] px-3 pt-3 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center lg:p-0">
            <TryPanel duel={duels[0]!} />
          </div>

          <div className="pb-6 pt-2.5 lg:col-start-1 lg:row-start-2 lg:self-start lg:p-0">
            <p className="mx-auto mt-1.5 max-w-md text-balance px-4 text-center text-[15px] font-black leading-snug lg:mt-3 lg:text-lg">
              취향 확고한 상대를 말로 설득해 최애를 바꾸는 게임. “추천은 제가
              할 테니, 당신은 설득당해 주세요♡”
            </p>

            <p className="mx-auto mt-1.5 max-w-md text-balance px-4 text-center text-sm font-bold leading-snug lg:mt-2 lg:text-base">
              {`친구와 “${withJosa(first.currentBrand, "이/가")} 낫다, ${withJosa(first.targetBrand, "이/가")} 낫다”로 말다툼이 붙었을 때, 답장을 보내기 전에 열어 보세요.`}
            </p>
          </div>
        </div>
      </section>

      {findings ? (
        findings.items.length > 0 && (
          <WeekFindings findings={findings} titleClass={SECTION_TITLE} />
        )
      ) : (
        <WeekFindingsFallback titleClass={SECTION_TITLE} />
      )}

      {/* 끝나면 무엇을 들고 가는지, 언제 다시 오면 되는지, 이기는 법을
          여섯 대결을 고르기 전에 알린다. */}

      {ready[0] && (
        <AfterResult
          duel={ready[0]}
          next={duels[duels.indexOf(ready[0]) + 1] ?? null}
          endingCount={endingCount}
          tabooCount={tabooCount}
          titleClass={`${SECTION_TITLE} text-white`}
        />
      )}

      {newest && <WeeklyChange duels={ready} newest={newest} />}

      {example && <HowToWin duel={example} />}

      {/* ====================================
          이번 주 대결
      ==================================== */}

      <section className="border-b-4 border-game-black bg-game-navy px-3 py-10 [--focus:var(--game-mint)]">
        <div className="mx-auto max-w-5xl">
          <h2 className={`${SECTION_TITLE} px-1 text-white`}>
            데이터 vs 고집, 최후의 승자는?
          </h2>

          <p className="mt-2 px-1 text-[15px] font-bold leading-relaxed text-white/85">
            {newest
              ? `${weekLabel(newest.matchup.weekStart)} GenRank.com의 AI 추천 순위입니다. 순위를 누르면 원래 페이지가 열립니다.`
              : "순위를 받으면 여기에 함께 나옵니다."}
            {newest?.isOld && ` ${OLD_WEEK_NOTICE}`}
          </p>

          <ul className="mt-5 space-y-5">
            {duels.map((duel, index) => (
              <DuelStrip
                key={duel.stage.id}
                duel={duel}
                week={newest?.matchup.weekStart}
                side={index % 2 === 0 ? "right" : "left"}
              />
            ))}

            <HiddenBossStrip />
          </ul>
        </div>
      </section>

      <Faq
        items={faqItems({ endingCount, tabooCount })}
        titleClass={SECTION_TITLE}
      />

      <SiteFooter />
    </main>
  );
}
