import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import { buttonStyle } from "@/components/common/buttonStyle";
import JsonLd from "@/components/common/JsonLd";
import SiteFooter from "@/components/common/SiteFooter";
import SiteNav from "@/components/common/SiteNav";
import AllyAnswer from "@/components/duel/AllyAnswer";
import {
  NoData,
  PageHero,
  RelatedPages,
  Section,
} from "@/components/duel/PageParts";
import RankPlates from "@/components/duel/RankPlates";
import {
  QuestionSource,
  RankSource,
  RuleNote,
} from "@/components/duel/SourceLine";
import SpeechBubble from "@/components/duel/SpeechBubble";
import { normalStages } from "@/data/stages";
import {
  CHARACTER_NAMES,
  formatRate,
  MIN_PLAYS_FOR_RATE,
  stageLabel,
} from "@/lib/game/labels";
import { startBonusReasons } from "@/lib/game/weekStory";
import { rankLabel, weekLabel } from "@/lib/genrank/format";
import { GENRANK_STAGE_SOURCES } from "@/lib/genrank/stages";
import { genRankCategoryUrl } from "@/lib/genrank/view";
import { loadDuel, type Duel } from "@/lib/genrank/weekly";
import { countOf, josa, withJosa } from "@/lib/korean";
import { ogImage } from "@/lib/ogImage";
import { getPlayerService } from "@/lib/server/playerService";
import { pageData } from "@/lib/structuredData";

import type { Matchup } from "@/lib/genrank/matchup";
import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 대결 소개
   src/app/stages/[id]/page.tsx

   검색과 공유 링크로 바로 들어오는 곳이다.
   이번 주에 누가 내 편이고 누가 상대 편인지 보여 주고 게임으로 이어 준다.

   미리 만들어 두고 10분마다 새로 만든다. 히든 스테이지는 소개하지 않는다.
======================================== */

export const revalidate = 600;
export const dynamicParams = false;

export function generateStaticParams() {
  return normalStages.map((stage) => ({ id: String(stage.id) }));
}

/* 사람들의 성공률. 읽지 못하면 빼고 만든다. */
const loadStats = cache(async (stageId: StageId) => {
  try {
    const { stages } = await getPlayerService().stats();

    return stages.find((item) => item.stageId === stageId) ?? null;
  } catch (error) {
    console.warn(
      `[stage page] 성공률 없이 만듭니다. ${error instanceof Error ? error.message : String(error)}`
    );

    return null;
  }
});

const loadFrom = async (params: PageProps<"/stages/[id]">["params"]) =>
  loadDuel(Number((await params).id) as StageId);

function summary({ stage, matchup }: Duel): string {
  const goal = `대화 ${stage.maxTurns}번 안에 ${CHARACTER_NAMES[stage.id]}의 최애를 ${withJosa(stage.targetBrand, "으로/로")} 바꾸는 대결입니다.`;

  if (!matchup) return goal;

  const { current, target, weekStart } = matchup;

  return `${weekLabel(weekStart)} AI 추천 순위는 ${current.label} ${rankLabel(current.rank)}, ${target.label} ${rankLabel(target.rank)}. ${matchup.fact.headline} ${goal}`;
}

export async function generateMetadata({
  params,
}: PageProps<"/stages/[id]">): Promise<Metadata> {
  const duel = await loadFrom(params);
  const { stage } = duel;
  const title = `${stage.currentBrand} vs ${stage.targetBrand}, AI들은 누구 편인가`;

  return {
    title,
    description: summary(duel),
    alternates: { canonical: `/stages/${stage.id}` },
    openGraph: ogImage({
      path: `/stages/${stage.id}`,
      file: `stage0${stage.id}`,
      title,
    }),
  };
}

/* 지원군으로 몇 곳을 부르고 무엇을 내밀 수 있는지.
   기준 주에 아무도 꺼내지 않았으면 옮길 답변이 없고, 꺼낸 횟수만 내민다. */
function callText({ allies, maxCalls }: Matchup): string {
  if (allies.length === 0) return "이번 주에는 말로만 이겨야 합니다.";

  const who =
    allies.length === 1
      ? "이곳을 지원군으로"
      : `이 가운데 ${countOf(Math.min(maxCalls, allies.length), "곳")}까지`;

  const proof = allies.some((ally) => ally.quote) ? "아래 답변" : "이 기록";

  return `게임에서는 ${who} 불러 ${proof}을 증거로 내밀 수 있습니다.`;
}

export default async function StagePage({ params }: PageProps<"/stages/[id]">) {
  const duel = await loadFrom(params);
  const { stage, matchup, persuasion, clueCount } = duel;
  const stats = await loadStats(stage.id);

  const name = CHARACTER_NAMES[stage.id];
  const path = `/stages/${stage.id}`;
  const reasons = matchup ? startBonusReasons(matchup) : [];

  const play = (
    <Link
      href={`/play/${stage.id}`}
      prefetch={false}
      className={`${buttonStyle("yellow", "large")} w-full`}
    >
      {name}에게 말 걸기
    </Link>
  );

  return (
    <main className="bg-white text-game-black [--focus:var(--game-black)]">
      <JsonLd
        data={pageData({
          name: `${stage.currentBrand} vs ${stage.targetBrand}`,
          path,
          description: summary(duel),
          image: `stage0${stage.id}`,
          citation: matchup?.question?.url ?? matchup?.category.url ?? null,
          trail: [{ name: "스테이지 선택", path: "/stages" }],
        })}
      />

      <SiteNav />

      <PageHero
        stage={stage}
        kicker={`${stageLabel(stage.id)} · ${stage.title}`}
        title={
          <>
            {stage.currentBrand} vs {stage.targetBrand},{" "}
            <span className="inline-block">AI들은 누구 편인가</span>
          </>
        }
      >
        {matchup ? (
          <>
            <div className="text-game-black">
              <RankPlates matchup={matchup} />
            </div>

            <RankSource matchup={matchup} className="mt-2.5 text-white/85" />
          </>
        ) : (
          <NoData
            url={genRankCategoryUrl(GENRANK_STAGE_SOURCES[stage.id].categoryKey)}
          />
        )}

        <p className="mt-4 text-base font-bold leading-relaxed">
          {name}의 최애는 {stage.currentBrand}입니다. 대화 {stage.maxTurns}번
          안에 {withJosa(stage.targetBrand, "으로/로")} 마음을 돌리면
          이깁니다.
        </p>

        <div className="mt-4">{play}</div>
      </PageHero>

      {/* 내 편 */}

      {matchup && (
        <Section
          title={
            matchup.allies.length > 0
              ? `${withJosa(matchup.target.label, "을/를")} 꺼낸 AI ${countOf(matchup.allies.length, "곳")}`
              : `${withJosa(matchup.target.label, "을/를")} 꺼낸 AI가 없습니다`
          }
        >
          <p className="text-base font-bold leading-relaxed">
            {matchup.fact.headline}{" "}
            {callText(matchup)}
          </p>

          <ul className="mt-5 space-y-5">
            {matchup.allies.map((ally) => (
              <li key={ally.modelId}>
                <AllyAnswer ally={ally}>
                  <p className="mt-1.5 text-[13px] font-black">
                    내밀면 설득력 +{ally.points}
                    {ally.ahead && ` · ${matchup.current.label}보다 먼저 꺼냄`}
                  </p>
                </AllyAnswer>
              </li>
            ))}
          </ul>

          <QuestionSource matchup={matchup} className="mt-4" />
          <RuleNote className="mt-1.5" />
        </Section>
      )}

      {/* 상대 편 */}

      {matchup && matchup.silent.length > 0 && (
        <Section title="등을 돌린 AI">
          <p className="text-base font-bold leading-relaxed">
            {matchup.silent.map((item) => item.label).join(", ")}
            {josa(matchup.silent.at(-1)!.label, "은/는")} 같은 질문에{" "}
            {withJosa(matchup.target.label, "을/를")} 한 번도 꺼내지 않았습니다.
            지원군으로 부를 수 없습니다.
          </p>
        </Section>
      )}

      {/* 싸움의 조건 */}

      <Section title={`${withJosa(name, "은/는")} 이렇게 버팁니다`}>
        <SpeechBubble speaker="opponent" name={name}>
          <p className="text-base font-bold leading-relaxed">
            {duel.opening.message}
          </p>
        </SpeechBubble>

        <ul className="mt-4 space-y-2 text-base font-bold leading-relaxed">
          <li>
            설득력 {persuasion}%에서 시작합니다.
            {reasons.length > 0 &&
              ` ${reasons.map((item) => `${item.text} +${item.points}`).join(", ")}.`}
          </li>

          <li>
            먼저 꺼내지 않는 속사정이 {countOf(clueCount, "가지")} 있습니다.
            알아내면 크게 흔들립니다.
          </li>

          <li>건드리면 안 되는 역린이 {stage.tabooCount}가지 있습니다.</li>

          {stats &&
            stats.clearRate !== null &&
            stats.plays >= MIN_PLAYS_FOR_RATE && (
              <li>
                지금까지 {stats.plays.toLocaleString("ko-KR")}판 가운데{" "}
                {formatRate(stats.clearRate)}가 성공했습니다.
              </li>
            )}
        </ul>

        <div className="mt-5">{play}</div>
      </Section>

      <Section title="더 보기">
        <RelatedPages stage={stage} current={path} />
      </Section>

      <div className="h-12" />

      <SiteFooter />
    </main>
  );
}
