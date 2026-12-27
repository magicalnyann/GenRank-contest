import type { Metadata } from "next";
import Link from "next/link";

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
import { QuestionSource } from "@/components/duel/SourceLine";
import { CHARACTER_NAMES } from "@/lib/game/labels";
import {
  serviceAnswers,
  type AnswerSide,
  type ServiceAnswer,
} from "@/lib/genrank/answers";
import { dayLabel } from "@/lib/genrank/format";
import { QUESTION_PAGES } from "@/lib/genrank/pages";
import { genRankQuestionUrl } from "@/lib/genrank/view";
import { loadDetail, loadDuel } from "@/lib/genrank/weekly";
import { countOf, withJosa } from "@/lib/korean";
import { ogImage } from "@/lib/ogImage";
import { pageData } from "@/lib/structuredData";

/* ========================================
   최애뺏기! - 측정 질문 하나와 AI들의 답변
   src/app/questions/[slug]/page.tsx

   같은 질문에 AI 서비스마다 누구 편을 들었는지 갈라서 보여 준다.
======================================== */

export const revalidate = 600;
export const dynamicParams = false;

export function generateStaticParams() {
  return QUESTION_PAGES.map(({ slug }) => ({ slug }));
}

async function load(params: PageProps<"/questions/[slug]">["params"]) {
  const { slug } = await params;
  const page = QUESTION_PAGES.find((item) => item.slug === slug)!;

  const [duel, detail] = await Promise.all([
    loadDuel(page.stageId),
    loadDetail(page.stageId),
  ]);

  return {
    page,
    stage: duel.stage,
    matchup: duel.matchup,
    question: detail?.question ?? null,
    text: detail?.question?.text ?? page.text,
    answers: detail?.question ? serviceAnswers(detail) : [],
  };
}

type Loaded = Awaited<ReturnType<typeof load>>;

function summary({ stage, matchup, text, answers }: Loaded): string {
  if (!matchup || answers.length === 0) {
    return `“${text}”라는 질문에 AI 서비스들이 ${withJosa(stage.currentBrand, "과/와")} ${withJosa(stage.targetBrand, "을/를")} 어떻게 꺼냈는지 봅니다.`;
  }

  return `“${text}” 같은 질문을 AI ${countOf(answers.length, "곳")}에 던졌습니다. ${matchup.fact.headline} ${matchup.fact.detail}`.trim();
}

export async function generateMetadata({
  params,
}: PageProps<"/questions/[slug]">): Promise<Metadata> {
  const loaded = await load(params);
  const { page, text } = loaded;
  const path = `/questions/${page.slug}`;
  const title = `“${text}” AI들의 답변 견줘 보기`;

  return {
    title,
    description: summary(loaded),
    alternates: { canonical: path },
    openGraph: ogImage({ path, file: `questions/${page.slug}`, title }),
  };
}

export default async function QuestionRoute({
  params,
}: PageProps<"/questions/[slug]">) {
  const loaded = await load(params);
  const { page, stage, matchup, question, text, answers } = loaded;

  const path = `/questions/${page.slug}`;
  const name = CHARACTER_NAMES[stage.id];

  const labels = {
    current: matchup?.current.label ?? stage.currentBrand,
    target: matchup?.target.label ?? stage.targetBrand,
  };

  const titles: Record<AnswerSide, (items: ServiceAnswer[]) => string> = {
    ally: (items) =>
      `${withJosa(labels.target, "을/를")} 꺼낸 AI ${countOf(items.length, "곳")}`,
    rival: (items) => `${labels.current}만 꺼낸 AI ${countOf(items.length, "곳")}`,
    silent: (items) => `둘 다 꺼내지 않은 AI ${countOf(items.length, "곳")}`,
  };

  const groups = (["ally", "rival", "silent"] as const)
    .map((side) => ({
      side,
      items: answers.filter((answer) => answer.side === side),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <main className="bg-white text-game-black [--focus:var(--game-black)]">
      <JsonLd
        data={pageData({
          name: `${text} AI들의 답변`,
          path,
          description: summary(loaded),
          image: `questions/${page.slug}`,
          citation: question?.url ?? null,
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
        kicker="AI들에게 물었습니다"
        title={`“${text}”`}
      >
        {matchup && question ? (
          <>
            <p className="text-lg font-black leading-snug">
              {matchup.fact.headline}
            </p>

            {matchup.fact.detail && (
              <p className="mt-1.5 text-base font-bold leading-relaxed">
                {matchup.fact.detail}
              </p>
            )}

            <p className="mt-3 text-[13px] font-bold leading-relaxed text-white/85">
              {dayLabel(question.fromWeek)} 주부터 {dayLabel(question.toWeek)}{" "}
              주까지 매주 한 번씩 물은 결과이고, 따온 글은{" "}
              {dayLabel(matchup.weekStart)} 주의 답변입니다.
            </p>

            <QuestionSource matchup={matchup} className="mt-1 text-white/85" />
          </>
        ) : (
          <NoData url={genRankQuestionUrl(page.slug)} />
        )}
      </PageHero>

      {groups.map((group) => (
        <Section key={group.side} title={titles[group.side](group.items)}>
          <ul className="mt-5 space-y-5">
            {group.items.map((answer) => (
              <li key={answer.modelId}>
                <ServiceAnswerCard answer={answer} labels={labels} />
              </li>
            ))}
          </ul>
        </Section>
      ))}

      <Section title="이 답변을 들고 말싸움하기">
        <p className="text-base font-bold leading-relaxed">
          {withJosa(name, "은/는")} {stage.currentBrand}만 고집합니다.{" "}
          {withJosa(stage.targetBrand, "을/를")} 꺼낸 AI의 답변을 증거로
          내밀며 설득해 보세요.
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
