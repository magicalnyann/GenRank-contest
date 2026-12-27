import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";

import { buttonStyle } from "@/components/common/buttonStyle";
import JsonLd from "@/components/common/JsonLd";
import SiteFooter from "@/components/common/SiteFooter";
import SiteNav from "@/components/common/SiteNav";
import {
  NoData,
  PageHero,
  RelatedPages,
  Section,
} from "@/components/duel/PageParts";
import ServiceAnswerCard from "@/components/duel/ServiceAnswers";
import { QuestionSource, RankSource } from "@/components/duel/SourceLine";
import { CHARACTER_NAMES } from "@/lib/game/labels";
import { serviceAnswers } from "@/lib/genrank/answers";
import { rankLabel, rankMove, weekLabel } from "@/lib/genrank/format";
import { BRAND_PAGES, type BrandPage } from "@/lib/genrank/pages";
import { GENRANK_STAGE_SOURCES } from "@/lib/genrank/stages";
import { genRankEntityUrl } from "@/lib/genrank/view";
import { loadDetail, loadDuel } from "@/lib/genrank/weekly";
import { countOf, josa, withJosa } from "@/lib/korean";
import { ogImage } from "@/lib/ogImage";
import { pageData } from "@/lib/structuredData";

/* ========================================
   최애뺏기! - 브랜드 하나의 이번 주
   src/app/brands/[slug]/page.tsx

   AI 추천 순위와, AI 서비스마다 그 브랜드를 꺼낸 까닭을 보여 주고
   그 브랜드를 두고 벌이는 대결로 이어 준다.
======================================== */

export const revalidate = 600;
export const dynamicParams = false;

export function generateStaticParams() {
  return BRAND_PAGES.map(({ slug }) => ({ slug }));
}

async function load(params: PageProps<"/brands/[slug]">["params"]) {
  const { slug } = await params;
  const page = BRAND_PAGES.find((item) => item.slug === slug)!;

  const [duel, detail] = await Promise.all([
    loadDuel(page.stageId),
    loadDetail(page.stageId),
  ]);

  const { stage, matchup } = duel;
  const isCurrent = page.side === "current";

  /* 게임에서 부르는 이름. 순위가 가리키는 대상은 item.label 이다. */
  const brand = isCurrent ? stage.currentBrand : stage.targetBrand;
  const rival = isCurrent ? stage.targetBrand : stage.currentBrand;
  const item = matchup?.[page.side] ?? null;

  const answers = detail ? serviceAnswers(detail) : [];

  const named = answers.filter((answer) => answer[page.side].mentions > 0);
  const unnamed = answers.filter((answer) => answer[page.side].mentions === 0);

  return { page, stage, matchup, brand, rival, item, named, unnamed };
}

type Loaded = Awaited<ReturnType<typeof load>>;

function summary({ matchup, brand, item, named, unnamed }: Loaded): string {
  if (!matchup || !item) {
    return `AI 서비스들이 ${withJosa(brand, "을/를")} 얼마나, 왜 추천하는지 GenRank.com 데이터로 봅니다.`;
  }

  const total = named.length + unnamed.length;

  const before =
    item.previousRank === null ? "" : `(지난주 ${rankLabel(item.previousRank)})`;

  const asked =
    total > 0
      ? ` “${matchup.question?.text ?? ""}”라고 물었더니 AI ${countOf(total, "곳")} 가운데 ${countOf(named.length, "곳")}이 ${withJosa(item.label, "을/를")} 꺼냈습니다.`
      : "";

  return `${weekLabel(matchup.weekStart)} ${matchup.category.name} AI 추천 순위에서 ${withJosa(item.label, "은/는")} ${rankLabel(item.rank)}${before}입니다.${asked}`;
}

const pathOf = (page: BrandPage) => `/brands/${page.slug}`;

export async function generateMetadata({
  params,
}: PageProps<"/brands/[slug]">): Promise<Metadata> {
  const loaded = await load(params);
  const { page, brand } = loaded;
  const title = `${brand} AI 추천 순위와 추천 이유`;

  return {
    title,
    description: summary(loaded),
    alternates: { canonical: pathOf(page) },
    openGraph: ogImage({
      path: pathOf(page),
      file: `brands/${page.slug}`,
      title,
    }),
  };
}

export default async function BrandRoute({
  params,
}: PageProps<"/brands/[slug]">) {
  const loaded = await load(params);
  const { page, stage, matchup, brand, rival, item, named, unnamed } = loaded;

  const path = pathOf(page);
  const name = CHARACTER_NAMES[stage.id];
  const isCurrent = page.side === "current";
  const move = item ? rankMove(item) : null;

  const labels = {
    current: matchup?.current.label ?? stage.currentBrand,
    target: matchup?.target.label ?? stage.targetBrand,
  };

  return (
    <main className="bg-white text-game-black [--focus:var(--game-black)]">
      <JsonLd
        data={pageData({
          name: `${brand} AI 추천 순위와 추천 이유`,
          path,
          description: summary(loaded),
          image: `brands/${page.slug}`,
          citation: item?.url ?? null,
          trail: [
            {
              name: `${stage.currentBrand} vs ${stage.targetBrand}`,
              path: `/stages/${stage.id}`,
            },
          ],
        })}
      />

      <SiteNav />

      <PageHero
        stage={stage}
        kicker={
          isCurrent ? `${name}의 최애` : `${name}에게 권할 브랜드`
        }
        title={
          item ? (
            <>
              {item.label},{" "}
              <span className="inline-block">
                이번 주 AI 추천 {rankLabel(item.rank)}
              </span>
            </>
          ) : (
            brand
          )
        }
      >
        {matchup && item ? (
          <>
            <p className="flex flex-wrap items-center gap-x-1.5 text-lg font-black">
              {move === "up" && (
                <ArrowUp aria-hidden="true" size={20} strokeWidth={4} />
              )}
              {move === "down" && (
                <ArrowDown aria-hidden="true" size={20} strokeWidth={4} />
              )}
              {item.previousRank === null
                ? "지난주 순위와 비교할 수 없습니다"
                : move === "same"
                  ? `지난주에도 ${rankLabel(item.previousRank)}였습니다`
                  : `지난주 ${rankLabel(item.previousRank)}에서 ${move === "up" ? "올라왔습니다" : "내려왔습니다"}`}
            </p>

            <RankSource matchup={matchup} className="mt-2 text-white/85" />

            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`${buttonStyle("white", "small")} mt-3`}
            >
              GenRank.com의 {item.label} 페이지
            </a>
          </>
        ) : (
          <NoData
            url={genRankEntityUrl(
              GENRANK_STAGE_SOURCES[stage.id][page.side].slug
            )}
          />
        )}
      </PageHero>

      {matchup && named.length + unnamed.length > 0 && (
        <Section
          title={
            named.length > 0
              ? `AI ${countOf(named.length, "곳")}이 꺼낸 까닭`
              : `${withJosa(labels[page.side], "을/를")} 꺼낸 AI가 없습니다`
          }
        >
          <QuestionSource matchup={matchup} />

          <ul className="mt-5 space-y-5">
            {named.map((answer) => (
              <li key={answer.modelId}>
                <ServiceAnswerCard
                  answer={answer}
                  labels={labels}
                  show={page.side}
                />
              </li>
            ))}
          </ul>

          {unnamed.length > 0 && (
            <p className="mt-5 text-base font-bold leading-relaxed">
              {unnamed.map((answer) => answer.label).join(", ")}
              {josa(unnamed.at(-1)!.label, "은/는")} 같은 질문에{" "}
              {withJosa(labels[page.side], "을/를")} 꺼내지 않았습니다.
            </p>
          )}
        </Section>
      )}

      <Section
        title={
          isCurrent
            ? `${name}에게서 빼앗아 보세요`
            : `${withJosa(name, "을/를")} 설득해 보세요`
        }
      >
        <p className="text-base font-bold leading-relaxed">
          {isCurrent
            ? `${withJosa(name, "은/는")} ${brand}만 고집합니다. 대화 ${stage.maxTurns}번 안에 ${withJosa(rival, "으로/로")} 바꾸면 이깁니다.`
            : `${withJosa(name, "은/는")} ${rival}만 고집합니다. ${named.length > 0 ? "위의 AI를 지원군으로 불러 " : ""}대화 ${stage.maxTurns}번 안에 ${withJosa(brand, "으로/로")} 바꾸면 이깁니다.`}
        </p>

        <Link
          href={`/play/${stage.id}`}
          prefetch={false}
          className={`${buttonStyle("yellow", "large")} mt-4 w-full`}
        >
          {name}에게 말 걸기
        </Link>
      </Section>

      <Section title="더 보기">
        <RelatedPages stage={stage} current={path} />
      </Section>

      <div className="h-12" />

      <SiteFooter />
    </main>
  );
}
