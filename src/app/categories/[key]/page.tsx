import type { Metadata } from "next";

import JsonLd from "@/components/common/JsonLd";
import SiteFooter from "@/components/common/SiteFooter";
import SiteNav from "@/components/common/SiteNav";
import {
  NoData,
  PageHero,
  RelatedPages,
  Section,
} from "@/components/duel/PageParts";
import { RankSource } from "@/components/duel/SourceLine";
import DuelStrip from "@/components/home/DuelStrip";
import { moveText } from "@/lib/game/weekStory";
import { nextWeekDay, rankLabel, weekLabel } from "@/lib/genrank/format";
import { CATEGORY_PAGES } from "@/lib/genrank/pages";
import { genRankCategoryUrl } from "@/lib/genrank/view";
import { loadDuel } from "@/lib/genrank/weekly";
import { countOf } from "@/lib/korean";
import { ogImage } from "@/lib/ogImage";
import { pageData } from "@/lib/structuredData";

/* ========================================
   최애뺏기! - 카테고리 하나의 대결
   src/app/categories/[key]/page.tsx
======================================== */

export const revalidate = 600;
export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORY_PAGES.map(({ key }) => ({ key }));
}

async function load(params: PageProps<"/categories/[key]">["params"]) {
  const { key } = await params;
  const page = CATEGORY_PAGES.find((item) => item.key === key)!;
  const duels = await Promise.all(
    page.stages.map((stage) => loadDuel(stage.id))
  );

  const matchup = duels.find((duel) => duel.matchup)?.matchup ?? null;

  return { page, duels, matchup, name: matchup?.category.name ?? page.name };
}

type Loaded = Awaited<ReturnType<typeof load>>;

function summary({ duels, matchup, name }: Loaded): string {
  const versus = duels
    .map(({ stage }) => `${stage.currentBrand} vs ${stage.targetBrand}`)
    .join(", ");

  if (!matchup) {
    return `${name} AI 추천 순위로 벌이는 말싸움 대결: ${versus}.`;
  }

  const ranks = duels
    .flatMap((duel) =>
      duel.matchup ? [duel.matchup.current, duel.matchup.target] : []
    )
    .map((item) => `${item.label} ${rankLabel(item.rank)}`)
    .join(", ");

  return `${weekLabel(matchup.weekStart)} ${name} AI 추천 순위 ${matchup.category.total.toLocaleString("ko-KR")}개 가운데 ${ranks}. 이 순위를 두고 벌이는 말싸움 대결 ${countOf(duels.length, "판")}.`;
}

export async function generateMetadata({
  params,
}: PageProps<"/categories/[key]">): Promise<Metadata> {
  const loaded = await load(params);
  const { page, name } = loaded;
  const path = `/categories/${page.key}`;
  const title = `${name} AI 추천 순위 대결`;

  return {
    title,
    description: summary(loaded),
    alternates: { canonical: path },
    openGraph: ogImage({ path, file: `categories/${page.key}`, title }),
  };
}

export default async function CategoryRoute({
  params,
}: PageProps<"/categories/[key]">) {
  const loaded = await load(params);
  const { page, duels, matchup, name } = loaded;

  const path = `/categories/${page.key}`;
  const first = duels[0]!.stage;

  return (
    <main className="bg-white text-game-black [--focus:var(--game-black)]">
      <JsonLd
        data={pageData({
          name: `${name} AI 추천 순위 대결`,
          path,
          description: summary(loaded),
          image: `categories/${page.key}`,
          citation: matchup?.category.url ?? null,
          trail: [{ name: "스테이지 선택", path: "/stages" }],
        })}
      />

      <SiteNav />

      <PageHero
        stage={first}
        kicker="AI 추천 순위로 벌이는 말싸움"
        title={name}
      >
        {matchup ? (
          <>
            <ul className="space-y-1.5 text-base font-bold leading-snug">
              {duels.flatMap((duel) =>
                duel.matchup
                  ? [duel.matchup.current, duel.matchup.target].map((item) => (
                      <li key={item.url}>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-black underline underline-offset-4"
                        >
                          {item.label}
                        </a>{" "}
                        {moveText(item)}
                      </li>
                    ))
                  : []
              )}
            </ul>

            <RankSource matchup={matchup} className="mt-3 text-white/85" />
          </>
        ) : (
          <NoData url={genRankCategoryUrl(page.key)} />
        )}
      </PageHero>

      <Section title={`이 순위를 두고 벌이는 대결 ${countOf(duels.length, "판")}`}>
        <ul className="mt-4 space-y-5">
          {duels.map((duel, index) => (
            <DuelStrip
              key={duel.stage.id}
              duel={duel}
              side={index % 2 === 0 ? "right" : "left"}
              eager={index === 0}
            />
          ))}
        </ul>

        {matchup && (
          <p className="mt-4 text-base font-bold leading-relaxed">
            순위는 {nextWeekDay(matchup.weekStart)}에 새로 나옵니다. 그때
            상대의 첫마디와 부를 수 있는 AI도 바뀝니다.
          </p>
        )}
      </Section>

      <Section title="더 보기">
        <div className="space-y-6">
          {duels.map((duel) => (
            <RelatedPages
              key={duel.stage.id}
              stage={duel.stage}
              current={path}
            />
          ))}
        </div>
      </Section>

      <div className="h-12" />

      <SiteFooter />
    </main>
  );
}
