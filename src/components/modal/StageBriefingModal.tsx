"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  X,
  Star,
  Lock,
  Trophy,
  Bomb,
  Play,
  ExternalLink,
  ChevronDown,
  Users,
  KeyRound,
} from "lucide-react";
import { motion } from "motion/react";

import GenRankEvidence from "@/components/genrank/GenRankEvidence";
import { useApi } from "@/lib/client/api";
import { formatRate } from "@/lib/game/labels";

import type {
  StageGenRankResponse,
  StageProgressItem,
  StageStatsItem,
} from "@/lib/server/contracts";
import type { Stage } from "@/types/game";

interface StageBriefingModalProps {
  stage: Stage;
  onClose: () => void;
  onStart: () => void;

  /* 내 진행 기록과 전체 이용자의 성공률.
     불러오기 전이거나 실패하면 없다. */
  progress?: StageProgressItem;
  stats?: StageStatsItem;
}

export default function StageBriefingModal({
  stage,
  onClose,
  onStart,
  progress,
  stats,
}: StageBriefingModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [imageError, setImageError] = useState(false);

  /* 서버가 GenRank.com 에서 받아 둔 실제 추천 데이터.
     받아 오지 못하면 "연동 대기 중" 표시를 그대로 둔다. */
  const { data: live } = useApi<StageGenRankResponse>(
    `/api/genrank/${stage.id}`
  );

  const genRank = live?.genRank ?? stage.genRank;
  const detail = live?.detail ?? null;

  const discoveredTaboos = progress?.discoveredTaboos ?? 0;
  const discoveredEndings = progress?.unlockedEndings ?? 0;
  const tabooCount = progress?.totalTaboos ?? stage.tabooCount;

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="briefing-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="
        fixed inset-0 m-auto
        w-[92%] max-w-[440px]
        max-h-[95dvh]
        overflow-y-auto
        border-none bg-transparent
        px-2 pt-16 pb-3 text-white
        backdrop:bg-black/40
        backdrop:backdrop-blur-[3px]
      "
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="
          relative flex w-full flex-col
          items-center gap-3
          rounded-3xl border-4 border-white
          px-4 pt-5 pb-5
          outline-4 outline-game-black
        "
        style={{
          backgroundColor: "rgba(15, 18, 48, 0.72)",
          backdropFilter: "blur(6px)",
          WebkitBackdropFilter: "blur(6px)",
          boxShadow:
            "inset 0 0 0 3px #a78bfa, 0 8px 0 #100b19",
        }}
      >
        {/* NPC SD 캐릭터 */}
        {!imageError && (
          <div
            className="
              absolute -top-16 left-2 z-20
              h-24 w-24
              pointer-events-none
            "
          >
            <Image
              src={stage.chibiImage}
              alt=""
              fill
              sizes="96px"
              className="game-image object-contain"
              onError={() => setImageError(true)}
            />
          </div>
        )}

        {/* 닫기 버튼 */}
        <button
          type="button"
          onClick={onClose}
          aria-label="미션 브리핑 닫기"
          className="
            game-button absolute top-3 right-3 z-30
            flex h-10 w-10
            items-center justify-center
            rounded-xl border-[3px] border-game-black
            bg-[#FF1744]
            shadow-[0_4px_0_#100b19]
          "
        >
          <X size={26} strokeWidth={4} />
        </button>

        {/* 스테이지 번호 */}
        <span
          className="
            text-xl font-black italic
            tracking-wider text-game-yellow
          "
          style={{
            textShadow: "2px 3px 0px #000000",
          }}
        >
          STAGE {String(stage.id).padStart(2, "0")}
        </span>

        {/* 미션 이름 */}
        <h2
          id="briefing-title"
          className="
            text-center text-3xl
            font-black tracking-tight
          "
          style={{
            textShadow: "3px 4px 0px #000000",
          }}
        >
          {stage.title}
        </h2>

        {/* 난이도 */}
        <div
          className="flex justify-center gap-1"
          aria-label={`난이도 ${stage.difficulty}점`}
        >
          {Array.from({ length: 5 }, (_, index) => (
            <Star
              key={index}
              size={30}
              stroke="#100b19"
              strokeWidth={2}
              fill={
                index < stage.difficulty
                  ? "#FFDF00"
                  : "#A1A1AA"
              }
            />
          ))}
        </div>

        {/* NPC 대표 대사 */}
        <div
          className="
            rounded-xl border-2 border-purple-200
            bg-purple-300 px-4 py-2
            text-center text-base
            font-black italic text-[#211137]
          "
        >
          “{stage.quote}”
        </div>

        {/* 미션 설명 */}
        <div className="text-center text-base font-bold leading-relaxed">
          <p>
            <span className="text-game-yellow">
              {stage.maxTurns}번
            </span>
            의 대화 안에
          </p>

          <p>{stage.description}</p>
        </div>

        {/* 게임 방법 */}
        <ul className="space-y-1 text-sm font-bold text-purple-100">
          <li className="flex items-center gap-2">
            <KeyRound size={17} color="#67FFBB" className="shrink-0" />
            생활과 고민을 물어 속사정을 알아내세요.
          </li>

          <li className="flex items-center gap-2">
            <Bomb size={17} color="#C084FC" className="shrink-0" />
            깔보는 말을 하면 역린이 터집니다.
          </li>
        </ul>

        {/* 구분선 */}
        <div className="flex w-full items-center gap-3">
          <div className="h-0.5 flex-1 bg-purple-400" />

          <span className="text-purple-300">◆</span>

          <div className="h-0.5 flex-1 bg-purple-400" />
        </div>

        {/* GenRank 데이터 패널 */}
        <section
          className="
            w-full rounded-2xl
            border-[3px] border-purple-400
            bg-indigo-950/40 p-3
          "
        >
          <h3
            className="
              text-center text-xl
              font-black text-[#67FFBB]
            "
          >
            GenRank AI 추천 데이터
          </h3>

          <p className="mt-1 text-center text-xs text-purple-100">
            {genRank?.category ?? "추천 데이터 연동 대기 중"}
          </p>

          {/* 브랜드 비교표 */}
          <div className="mt-3 overflow-hidden rounded-lg border border-purple-200">
            <table className="w-full table-fixed border-collapse text-center text-sm">

              <thead>
                <tr>
                  <th className="w-[30%] bg-indigo-950/50 p-2">
                    구분
                  </th>

                  <th className="border-l border-purple-200 bg-[#005BFF] p-2 font-black">
                    {stage.currentBrand}
                  </th>

                  <th className="border-l border-purple-200 bg-[#A8FF00] p-2 font-black text-black">
                    {stage.targetBrand}
                  </th>
                </tr>
              </thead>

              <tbody>
                <tr className="border-t border-purple-200">
                  <th className="p-2">추천 순위</th>

                  <td className="border-l border-purple-200 p-2 font-bold">
                    {genRank?.currentBrand.rank != null
                      ? `${genRank.currentBrand.rank}위`
                      : "-"}
                  </td>

                  <td className="border-l border-purple-200 p-2 font-bold">
                    {genRank?.targetBrand.rank != null
                      ? `${genRank.targetBrand.rank}위`
                      : "-"}
                  </td>
                </tr>

                {detail && (
                  <tr className="border-t border-purple-200">
                    <th className="p-2">지난주</th>

                    <td className="border-l border-purple-200 p-2 text-purple-100">
                      {detail.current.previousRank !== null
                        ? `${detail.current.previousRank}위`
                        : "-"}
                    </td>

                    <td className="border-l border-purple-200 p-2 text-purple-100">
                      {detail.target.previousRank !== null
                        ? `${detail.target.previousRank}위`
                        : "-"}
                    </td>
                  </tr>
                )}

                <tr className="border-t border-purple-200">
                  <th className="p-2">추천 점수</th>

                  <td className="border-l border-purple-200 p-2 font-bold">
                    {genRank?.currentBrand.score ?? "-"}
                  </td>

                  <td className="border-l border-purple-200 p-2 font-bold">
                    {genRank?.targetBrand.score ?? "-"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 데이터 기준일 및 출처 */}
          <div
            className="
              mt-2 flex flex-wrap
              items-center justify-center
              gap-2 text-xs text-purple-200
            "
          >
            {genRank?.referenceDate && (
              <span>{genRank.referenceDate} ·</span>
            )}

            <a
              href={genRank?.sourceUrl || "https://www.genrank.com/"}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 underline"
            >
              출처: GenRank.com
              <ExternalLink size={13} />
            </a>
          </div>

          {/* AI별 추천 근거 */}
          {detail && live && (
            <details className="group/evidence mt-3 rounded-lg border-2 border-[#67FFBB]/70 bg-black/30">
              <summary
                className="
                  flex cursor-pointer list-none
                  items-center justify-center gap-1.5
                  px-3 py-2.5
                  text-sm font-black text-[#67FFBB]
                  [&::-webkit-details-marker]:hidden
                "
              >
                AI별 추천 근거 보기
                <ChevronDown
                  size={18}
                  strokeWidth={3}
                  className="transition-transform group-open/evidence:rotate-180"
                />
              </summary>

              <div className="px-1.5 pb-2 pt-1">
                <GenRankEvidence
                  detail={detail}
                  attribution={live.attribution}
                />
              </div>
            </details>
          )}
        </section>

        {/* 역린 및 엔딩 수집 현황 */}
        <section
          className="
            flex w-full flex-wrap items-center
            justify-center gap-x-4 gap-y-2
            rounded-xl border-2 border-purple-400
            bg-black/30 px-2 py-3
          "
        >
          <div className="flex items-center gap-1">
            <Bomb size={20} color="#C084FC" />

            <span className="text-sm font-black">
              역린 {discoveredTaboos}/{tabooCount}
            </span>

            <span aria-hidden="true" className="ml-1 flex gap-0.5">
              {Array.from(
                { length: tabooCount },
                (_, index) => (
                  <Lock
                    key={index}
                    size={14}
                    color={
                      index < discoveredTaboos
                        ? "#FFDF00"
                        : "#D1D5DB"
                    }
                  />
                )
              )}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <Trophy size={20} color="#FFDF00" />

            <span className="text-sm font-black">
              엔딩 {discoveredEndings}/{stage.endingCount}
            </span>
          </div>

          {/* 전체 이용자의 성공률 */}
          {stats && (
            <p
              className="
                flex w-full items-center
                justify-center gap-1.5
                border-t border-purple-400/60 pt-2
                text-sm font-bold text-purple-100
              "
            >
              <Users size={17} />

              {stats.clearRate === null
                ? "아직 아무도 도전하지 않았습니다"
                : `전체 성공률 ${formatRate(stats.clearRate)} · 도전 ${stats.plays.toLocaleString()}회`}
            </p>
          )}
        </section>

        {/* 설득 시작 버튼. 내용이 길어도 항상 보이게 아래에 붙여 둔다. */}
        <div
          className="
            sticky -bottom-3 z-20 -mb-5
            flex w-[calc(100%+2rem)] justify-center
            rounded-b-[20px]
            bg-gradient-to-t from-[#17132F] from-70% to-transparent
            px-4 pb-5 pt-6
          "
        >
          <button
            type="button"
            onClick={onStart}
            className="
              game-button
              flex w-[92%] items-center
              justify-center gap-3
              rounded-2xl border-4 border-white
              bg-[#00F5D4] py-3
              text-2xl font-black text-game-black
              outline-4 outline-game-black
            "
            style={{
              boxShadow:
                "0 6px 0 #100b19, 0 0 20px #00F5D480",
            }}
          >
            <Play
              size={30}
              fill="#FFFFFF"
              stroke="#100b19"
              strokeWidth={3}
            />

            설득 시작
          </button>
        </div>
      </motion.div>
    </dialog>
  );
}