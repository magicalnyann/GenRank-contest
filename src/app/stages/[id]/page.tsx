import { cache, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Play, Star } from "lucide-react";

import { BackLink, SoundButton } from "@/components/common/IconButtons";
import JsonLd from "@/components/common/JsonLd";
import GenRankEvidence from "@/components/genrank/GenRankEvidence";
import { getStageById, normalStages } from "@/data/stages";
import { CHARACTER_NAMES, formatRate, stageLabel } from "@/lib/game/labels";
import { getGenRankService } from "@/lib/genrank/service";
import { toStageGenRankResponse } from "@/lib/genrank/view";
import { getPlayerService } from "@/lib/server/playerService";
import { SITE_NAME, SITE_URL } from "@/lib/site";

import type { GenRankData, Stage, StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 스테이지 소개 (공개 페이지)
   src/app/stages/[id]/page.tsx

   검색과 공유 링크로 바로 들어오는 곳이다.
   두 브랜드의 GenRank 순위와 AI별 추천 근거를 보여 주고 게임으로 이어 준다.

   미리 만들어 두고 10분마다 새로 만든다. 보관해 둔 GenRank 데이터만 읽으므로
   몇 명이 열어도 GenRank 를 부르지 않는다. 새 주간을 받아 오면
   /api/internal/genrank/sync 가 바로 다시 만들게 한다.

   히든 스테이지는 소개하지 않는다.
======================================== */

export const revalidate = 600;
export const dynamicParams = false;

export function generateStaticParams() {
  return normalStages.map((stage) => ({ id: String(stage.id) }));
}

/* 데이터를 읽지 못해도 페이지는 열린다. (예: DB 설정 없이 빌드할 때) */
async function orNull<T>(read: () => Promise<T>): Promise<T | null> {
  try {
    return await read();
  } catch (error) {
    console.warn(
      `[stage page] 데이터를 읽지 못해 빼고 만듭니다. ${error instanceof Error ? error.message : String(error)}`
    );

    return null;
  }
}

/* 제목과 본문이 같은 데이터를 쓴다. */
const loadStage = cache(async (stageId: StageId) => {
  const stage = getStageById(stageId)!;

  const [snapshot, stats] = await Promise.all([
    orNull(() => getGenRankService().getStoredSnapshot(stageId)),
    orNull(() => getPlayerService().stats()),
  ]);

  return {
    stage,
    ...toStageGenRankResponse(stageId, stage, snapshot),
    stats: stats?.stages.find((item) => item.stageId === stageId) ?? null,
  };
});

async function loadFrom(params: PageProps<"/stages/[id]">["params"]) {
  return loadStage(Number((await params).id) as StageId);
}

/* 순위가 있으면 순위를, 없으면 무엇을 비교하는지를 적는다. */
function summary(stage: Stage, genRank: GenRankData | null): string {
  const { currentBrand, targetBrand } = stage;

  const ranks =
    genRank &&
    genRank.currentBrand.rank !== null &&
    genRank.targetBrand.rank !== null
      ? `${genRank.category} 부문 AI 추천 순위는 ${currentBrand} ${genRank.currentBrand.rank}위, ${targetBrand} ${genRank.targetBrand.rank}위입니다. `
      : "";

  return `${ranks}AI 서비스들이 두 브랜드를 얼마나, 왜 추천하는지 보고 대화 ${stage.maxTurns}번 안에 상대의 마음을 ${targetBrand} 쪽으로 돌려 보세요.`;
}

export async function generateMetadata({
  params,
}: PageProps<"/stages/[id]">): Promise<Metadata> {
  const { stage, genRank } = await loadFrom(params);

  return {
    title: `${stage.currentBrand} vs ${stage.targetBrand}, AI의 추천은? - ${stage.title}`,
    description: summary(stage, genRank),
    alternates: { canonical: `/stages/${stage.id}` },
    openGraph: {
      type: "website",
      locale: "ko_KR",
      siteName: SITE_NAME,
      url: `/stages/${stage.id}`,
      images: [
        {
          url: `/images/og/stage0${stage.id}.jpg`,
          width: 1200,
          height: 630,
          alt: `${stage.title} - ${stage.currentBrand} vs ${stage.targetBrand}`,
        },
      ],
    },
  };
}

export default async function StagePage({ params }: PageProps<"/stages/[id]">) {
  const { stage, genRank, detail, attribution, stats } = await loadFrom(params);

  const url = `${SITE_URL}/stages/${stage.id}`;

  return (
    <main
      className="game-safe-area mx-auto w-full max-w-[540px] text-white"
      style={{
        background: `linear-gradient(180deg, ${stage.themeColor} 0, #2A1450 420px, #100B25 900px)`,
      }}
    >
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebPage",
              name: `${stage.currentBrand} vs ${stage.targetBrand}: ${stage.title}`,
              url,
              description: summary(stage, genRank),
              inLanguage: "ko",
              primaryImageOfPage: `${SITE_URL}/images/og/stage0${stage.id}.jpg`,
              isPartOf: {
                "@type": "VideoGame",
                name: SITE_NAME,
                url: SITE_URL,
              },
              ...(detail && {
                citation: {
                  "@type": "CreativeWork",
                  name: "GenRank.com",
                  url: detail.question?.url ?? detail.category.url,
                },
              }),
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: SITE_NAME,
                  item: SITE_URL,
                },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: stage.title,
                  item: url,
                },
              ],
            },
          ],
        }}
      />

      <header className="flex items-center justify-between gap-3 px-4 pt-4">
        <BackLink href="/stages" label="스테이지 선택으로 가기" />

        <p
          className="text-xl font-black italic"
          style={{ textShadow: "2px 3px 0 #100b19" }}
        >
          {stageLabel(stage.id)}
        </p>

        <SoundButton />
      </header>

      <div className="space-y-5 px-4 pb-8 pt-4">
        {/* 대결 소개 */}

        <section>
          <div className="flex items-end gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={stage.chibiImage}
              alt={CHARACTER_NAMES[stage.id]}
              className="h-32 w-32 shrink-0"
            />

            <p className="mb-6 rounded-2xl rounded-bl-none border-4 border-game-black bg-white px-4 py-3 text-base font-black leading-snug text-game-black shadow-[0_4px_0_#100b19]">
              “{stage.quote}”
            </p>
          </div>

          <h1
            className="mt-1 text-[32px] font-black leading-tight"
            style={{ textShadow: "3px 4px 0 #100b19" }}
          >
            {stage.title}
          </h1>

          <p
            className="mt-1 text-lg font-black leading-snug"
            style={{ textShadow: "1px 2px 0 #100b19" }}
          >
            {stage.currentBrand} vs {stage.targetBrand}, AI의 추천은?
          </p>

          <p className="mt-3 text-base font-bold leading-relaxed">
            {CHARACTER_NAMES[stage.id]}의 최애는 {stage.currentBrand}입니다.
            대화 {stage.maxTurns}번 안에 {stage.targetBrand} 쪽으로 마음을 돌리면
            성공입니다.
          </p>

          <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm font-bold">
            <Fact label="난이도">
              <span
                role="img"
                aria-label={`5점 만점에 ${stage.difficulty}점`}
                className="flex"
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={18}
                    stroke="#100b19"
                    fill={star <= stage.difficulty ? "#FFDF00" : "#8B86A3"}
                  />
                ))}
              </span>
            </Fact>

            {stats && stats.clearRate !== null && (
              <Fact label="성공률">
                {formatRate(stats.clearRate)} (도전{" "}
                {stats.plays.toLocaleString()}회)
              </Fact>
            )}
          </dl>
        </section>

        <PlayLink stageId={stage.id} />

        {/* GenRank 순위 */}

        <Panel title="GenRank AI 추천 순위">
          {genRank ? (
            <>
              <p className="text-sm font-bold text-white/80">
                {genRank.category} 부문 · {genRank.referenceDate} 주
              </p>

              <table className="mt-3 w-full table-fixed border-collapse text-center">
                <thead>
                  <tr className="text-sm">
                    <th scope="col" className="w-[28%]">
                      <span className="sr-only">항목</span>
                    </th>

                    <th scope="col" className="rounded-tl-lg bg-[#005BFF] p-2 font-black">
                      {stage.currentBrand}
                    </th>

                    <th
                      scope="col"
                      className="rounded-tr-lg bg-[#A8FF00] p-2 font-black text-game-black"
                    >
                      {stage.targetBrand}
                    </th>
                  </tr>
                </thead>

                <tbody>
                  <Row label="추천 순위" strong>
                    {[genRank.currentBrand, genRank.targetBrand].map((brand) =>
                      brand.rank === null ? "순위 없음" : `${brand.rank}위`
                    )}
                  </Row>

                  {detail && (
                    <Row label="지난주">
                      {[detail.current, detail.target].map((brand) =>
                        brand.previousRank === null
                          ? "-"
                          : `${brand.previousRank}위`
                      )}
                    </Row>
                  )}

                  <Row label="추천 점수">
                    {[genRank.currentBrand, genRank.targetBrand].map((brand) =>
                      brand.score === null ? "-" : String(brand.score)
                    )}
                  </Row>
                </tbody>
              </table>
            </>
          ) : (
            <p className="text-base font-bold text-white/85">
              이번 주 데이터를 준비하고 있습니다. GenRank.com 에서 먼저 볼 수
              있습니다.
            </p>
          )}

          <a
            href={genRank?.sourceUrl ?? attribution.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1 text-sm font-bold underline"
          >
            {attribution.text}
            <ExternalLink size={14} />
          </a>
        </Panel>

        {/* AI별 추천 근거 */}

        {detail && (
          <Panel title="AI별 추천 근거와 출처">
            <GenRankEvidence detail={detail} attribution={attribution} />
          </Panel>
        )}

        <PlayLink stageId={stage.id} />

        {/* 다른 대결 */}

        <nav aria-label="다른 대결">
          <h2 className="text-lg font-black">다른 대결의 AI 추천</h2>

          <ul className="mt-2 grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
            {normalStages
              .filter((other) => other.id !== stage.id)
              .map((other) => (
                <li key={other.id}>
                  <Link
                    href={`/stages/${other.id}`}
                    className="game-button flex items-center gap-2 rounded-xl border-[3px] border-white/70 bg-game-black/60 p-2"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={other.chibiImage}
                      alt=""
                      loading="lazy"
                      className="h-12 w-12 shrink-0"
                    />

                    <span className="min-w-0 text-sm font-black leading-tight">
                      <span className="block text-game-yellow">
                        {other.title}
                      </span>
                      {other.currentBrand} vs {other.targetBrand}
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </nav>

        <p className="text-xs leading-relaxed text-white/70">
          순위와 점수, AI 답변은 GenRank.com 이 매주 발표하는 데이터입니다. 이
          게임은 특정 브랜드를 추천하지 않으며, 등장인물과 대화는 모두
          허구입니다.
        </p>
      </div>
    </main>
  );
}

/* ========================================
   작은 부품
======================================== */

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border-4 border-white bg-[#100B25]/90 p-4 shadow-[0_5px_0_#100b19]">
      <h2 className="text-xl font-black text-[#67FFBB]">{title}</h2>

      <div className="mt-2">{children}</div>
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-1.5">
      <dt className="text-white/80">{label}</dt>
      <dd className="font-black">{children}</dd>
    </div>
  );
}

function Row({
  label,
  strong = false,
  children,
}: {
  label: string;
  strong?: boolean;
  children: string[];
}) {
  return (
    <tr className="border-b border-white/25">
      <th scope="row" className="py-2.5 text-left text-sm font-bold">
        {label}
      </th>

      {children.map((value, index) => (
        <td
          key={index}
          className={strong ? "py-2.5 text-2xl font-black" : "py-2.5 font-bold"}
        >
          {value}
        </td>
      ))}
    </tr>
  );
}

function PlayLink({ stageId }: { stageId: StageId }) {
  return (
    <Link
      href={`/play/${stageId}`}
      prefetch={false}
      className="game-button flex items-center justify-center gap-3 rounded-2xl border-4 border-white bg-[#00F5D4] py-3 text-2xl font-black text-game-black shadow-[0_6px_0_#100b19] outline-4 outline-game-black"
    >
      <Play size={28} fill="#FFFFFF" strokeWidth={3} />
      설득 시작
    </Link>
  );
}
