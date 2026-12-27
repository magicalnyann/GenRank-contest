import type { Metadata } from "next";

import PlayScreen from "@/components/play/PlayScreen";
import { getStageById, stages } from "@/data/stages";
import { STAGE_STARTERS } from "@/data/starters";
import { rankLabel, weekLabel } from "@/lib/genrank/format";
import { loadDuel } from "@/lib/genrank/weekly";
import { CHARACTER_NAMES } from "@/lib/game/labels";
import { withJosa } from "@/lib/korean";
import { ogImage } from "@/lib/ogImage";

import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 게임 플레이

   첫 대사와 이번 주 순위, AI 지원군을 담아 미리 만들어 두고 10분마다 새로 만든다.
   열자마자 읽고 말을 걸 수 있다. 진행은 PlayScreen 이 맡는다.
======================================== */

export const revalidate = 600;
export const dynamicParams = false;

export function generateStaticParams() {
  return stages.map((stage) => ({ id: String(stage.id) }));
}

export async function generateMetadata({
  params,
}: PageProps<"/play/[id]">): Promise<Metadata> {
  const { stage, matchup } = await loadDuel(
    Number((await params).id) as StageId
  );

  /* 히든 스테이지는 스스로 찾아내는 재미가 있으므로 검색에 내보내지 않는다. */
  if (stage.isHidden) {
    return { title: "히든 스테이지", robots: { index: false } };
  }

  const name = CHARACTER_NAMES[stage.id];

  const ranks = matchup
    ? `${weekLabel(matchup.weekStart)} AI 추천 순위는 ${matchup.current.label} ${rankLabel(matchup.current.rank)}, ${matchup.target.label} ${rankLabel(matchup.target.rank)}. `
    : "";

  const title = `${withJosa(name, "을/를")} ${withJosa(stage.targetBrand, "으로/로")} 설득하기`;

  return {
    title,
    description: `${ranks}대화 ${stage.maxTurns}번 안에 ${name}의 최애를 ${stage.currentBrand}에서 ${withJosa(stage.targetBrand, "으로/로")} 바꿔 보세요.`,
    alternates: { canonical: `/play/${stage.id}` },
    openGraph: ogImage({
      path: `/play/${stage.id}`,
      file: `stage0${stage.id}`,
      title,
      alt: `${stage.title} - ${stage.currentBrand} vs ${stage.targetBrand}`,
    }),
  };
}

export default async function PlayPage({ params }: PageProps<"/play/[id]">) {
  const stageId = Number((await params).id) as StageId;
  const { matchup, opening, persuasion, clueCount } = await loadDuel(stageId);

  return (
    <PlayScreen
      key={stageId}
      stage={getStageById(stageId)!}
      preview={{
        matchup,
        opening,
        persuasion,
        clueCount,
        starters: STAGE_STARTERS[stageId],
      }}
    />
  );
}
