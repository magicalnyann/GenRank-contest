import type { Metadata } from "next";

import RankingScreen from "@/components/ranking/RankingScreen";
import { getStageById } from "@/data/stages";

/* ========================================
   최애뺏기! - 랭킹
   src/app/ranking/page.tsx

   /ranking?stage=5 로 열면 그 스테이지의 탭이 먼저 보인다.
======================================== */

export const metadata: Metadata = {
  title: "랭킹",
  description:
    "적은 대화로 설득할수록 점수가 높습니다. 전체 랭킹과 스테이지별 랭킹을 확인하세요.",
  alternates: { canonical: "/ranking" },
};

export default async function RankingPage({
  searchParams,
}: PageProps<"/ranking">) {
  const { stage } = await searchParams;

  return (
    <RankingScreen initialTab={getStageById(Number(stage))?.id ?? 0} />
  );
}
