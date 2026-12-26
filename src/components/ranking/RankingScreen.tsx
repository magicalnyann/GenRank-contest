"use client";

import { useEffect, useRef, useState } from "react";

import {
  Trophy,
  Crown,
  LoaderCircle,
  Medal,
  UserRound,
} from "lucide-react";

import {
  BackLink,
  SoundButton,
} from "@/components/common/IconButtons";
import { stages } from "@/data/stages";
import { useApi } from "@/lib/client/api";
import {
  formatDuration,
  stageLabel,
} from "@/lib/game/labels";
import {
  MAX_TURN_BONUS,
  POINTS_PER_DIFFICULTY,
} from "@/lib/game/score";

import type {
  RankingEntry,
  RankingResponse,
} from "@/lib/server/contracts";
import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! 랭킹 화면
======================================== */

/* 전체 랭킹은 0 */
type RankingTab = 0 | StageId;

const PODIUM = [
  { rank: 2, color: "#CBD5E1", height: 90 },
  { rank: 1, color: "#FFDF00", height: 125 },
  { rank: 3, color: "#D97736", height: 70 },
];

/* 이름 아래에 적는 기록 */

function recordOf(
  entry: RankingEntry,
  tab: RankingTab
): string[] {
  if (tab !== 0) {
    return [
      `대화 ${entry.turnsUsed}번`,
      formatDuration(entry.durationMs),
    ];
  }

  return [
    ...(entry.title ? [entry.title] : []),
    `${entry.clearedCount}곳 클리어`,
  ];
}

export default function RankingScreen({
  initialTab,
}: {
  initialTab: RankingTab;
}) {
  const [selectedTab, setSelectedTab] =
    useState<RankingTab>(initialTab);

  const { data, error, isLoading, reload } =
    useApi<RankingResponse>(
      selectedTab === 0
        ? "/api/ranking?limit=100"
        : `/api/ranking?stageId=${selectedTab}&limit=100`
    );

  const rankings = data?.entries ?? [];
  const me = data?.me ?? null;

  const tabRef = useRef<HTMLButtonElement>(null);

  /* 고른 탭이 가려져 있으면 보이는 곳으로 옮긴다. */

  useEffect(() => {
    tabRef.current?.scrollIntoView({
      inline: "center",
      block: "nearest",
    });
  }, [selectedTab]);

  /* 새로고침하거나 주소를 복사해도 같은 탭이 열린다. */

  const handleSelectTab = (tab: RankingTab) => {
    setSelectedTab(tab);

    window.history.replaceState(
      null,
      "",
      tab === 0 ? "/ranking" : `/ranking?stage=${tab}`
    );
  };

  return (
    <main
      className="
        game-safe-area relative
        mx-auto flex h-dvh
        w-full max-w-[540px]
        flex-col overflow-hidden
        bg-[#100B25]
      "
    >
      {/* 배경 */}

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `
            linear-gradient(
              180deg,
              #FFDD00 0%,
              #F99500 25%,
              #451554 55%,
              #100B25 100%
            )
          `,
        }}
      />

      {/* 방사형 배경 */}

      <div
        className="
          pointer-events-none
          absolute inset-0 opacity-20
        "
        style={{
          background: `
            repeating-conic-gradient(
              from 0deg at 50% 25%,
              #FFFFFF 0deg 5deg,
              transparent 5deg 14deg
            )
          `,
        }}
      />

      {/* ====================================
          상단 헤더
      ==================================== */}

      <header
        className="
          relative z-20 flex shrink-0
          items-center justify-between
          px-4 py-4
        "
      >
        <BackLink
          href="/stages"
          label="스테이지 선택으로 돌아가기"
        />

        <h1
          className="
            text-3xl font-black italic
            tracking-wider text-white
          "
          style={{
            WebkitTextStroke: "1px #100B19",
            textShadow: "3px 4px 0 #100B19",
          }}
        >
          RANKING
        </h1>

        <SoundButton />
      </header>

      {/* ====================================
          랭킹 종류 선택
      ==================================== */}

      <div className="relative z-10 shrink-0 px-4 pb-4">
        <div
          className="
            flex gap-2 overflow-x-auto
            pb-2
          "
          style={{
            scrollbarWidth: "none",
          }}
        >
          {([0, ...stages.map((stage) => stage.id)] as RankingTab[]).map(
            (id) => (
              <button
                key={id}
                ref={id === selectedTab ? tabRef : undefined}
                type="button"
                aria-pressed={id === selectedTab}
                onClick={() => handleSelectTab(id)}
                className={`
                  game-button shrink-0
                  rounded-xl border-[3px]
                  border-black px-4 py-2
                  text-sm font-black
                  shadow-[0_3px_0_#100B19]
                  ${
                    selectedTab === id
                      ? "bg-[#FF176B] text-white"
                      : "bg-white text-[#100B25]"
                  }
                `}
              >
                {id === 0
                  ? "전체 랭킹"
                  : stageLabel(id)}
              </button>
            )
          )}
        </div>
      </div>

      {/* ====================================
          중앙 스크롤 영역
      ==================================== */}

      <section
        className="
          relative z-10 min-h-0 flex-1
          overflow-y-auto px-4 pb-6
        "
      >
        {/* TOP 3 시상대 */}

        <div
          className="
            mb-5 flex min-h-[220px]
            items-end justify-center gap-2
          "
        >
          {PODIUM.map(({ rank, color, height }) => {
            const user = rankings[rank - 1];

            return (
              <div
                key={rank}
                className="
                  flex min-w-0 flex-1
                  flex-col items-center
                "
              >
                {/* 왕관 및 메달 */}

                {rank === 1 ? (
                  <Crown
                    size={42}
                    fill="#FFDF00"
                    stroke="#100B25"
                    strokeWidth={2.5}
                  />
                ) : (
                  <Medal
                    size={32}
                    fill={color}
                    stroke="#100B25"
                    strokeWidth={2.5}
                  />
                )}

                {/* 닉네임 */}

                {/* 이름은 뒤쪽 번호로 구분하므로 자르지 않는다. */}

                <p
                  className="
                    mt-1.5 w-full
                    text-center text-sm
                    font-black leading-tight text-white
                  "
                  style={{
                    textShadow: "2px 2px 0 #100B25",
                  }}
                >
                  {user?.isMe && (
                    <span
                      className="
                        mr-1 rounded border-2
                        border-[#100B25] bg-[#00E5FF]
                        px-1 text-xs text-[#100B25]
                      "
                      style={{ textShadow: "none" }}
                    >
                      나
                    </span>
                  )}

                  {user?.name ?? "???"}
                </p>

                <p
                  className="
                    mb-2 mt-1 w-full
                    text-center text-xs
                    font-black leading-snug text-white
                  "
                  style={{
                    textShadow: "1px 1px 0 #100B25",
                  }}
                >
                  {user ? (
                    <>
                      <span className="block text-base">
                        {user.score.toLocaleString()} P
                      </span>

                      {recordOf(user, selectedTab).map((line) => (
                        <span key={line} className="block">
                          {line}
                        </span>
                      ))}
                    </>
                  ) : (
                    "---"
                  )}
                </p>

                {/* 시상대 */}

                <div
                  className="
                    flex w-full
                    items-center justify-center
                    rounded-t-xl
                    border-4 border-black
                    shadow-[0_5px_0_#100B19]
                  "
                  style={{
                    height,
                    backgroundColor: color,
                    backgroundImage: `
                      repeating-linear-gradient(
                        -45deg,
                        transparent 0px,
                        transparent 10px,
                        rgba(255,255,255,0.2) 10px,
                        rgba(255,255,255,0.2) 20px
                      )
                    `,
                  }}
                >
                  <span
                    className="
                      text-5xl font-black
                      italic text-white
                    "
                    style={{
                      WebkitTextStroke: "2px #100B19",
                      textShadow: "3px 3px 0 #100B19",
                    }}
                  >
                    {rank}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* ==================================
            랭킹 리스트
        ================================== */}

        <div
          className="
            overflow-hidden rounded-2xl
            border-4 border-white
            bg-[#100B25]/95
            shadow-[0_5px_0_#100B19]
          "
        >
          {/* 리스트 헤더 */}

          <div
            className="
              grid grid-cols-[48px_1fr_90px]
              items-center gap-2
              border-b-2 border-white/20
              bg-[#241C49]
              px-3 py-3
              text-sm font-black text-yellow-300
            "
          >
            <span className="text-center">순위</span>

            <span>플레이어</span>

            <span className="text-right">점수</span>
          </div>

          {/* 랭킹 데이터 없음 */}

          {rankings.length === 0 && (
            <div
              className="
                flex min-h-[180px]
                flex-col items-center
                justify-center gap-3
                px-3 py-8 text-center
              "
            >
              {isLoading ? (
                <LoaderCircle
                  size={40}
                  role="status"
                  aria-label="랭킹 불러오는 중"
                  className="animate-spin text-yellow-300"
                />
              ) : error ? (
                <>
                  <p className="text-base font-black text-white">
                    {error.message}
                  </p>

                  <button
                    type="button"
                    onClick={reload}
                    className="
                      game-button rounded-xl border-[3px]
                      border-black bg-[#00E5FF]
                      px-4 py-2 text-sm
                      font-black text-[#100B25]
                    "
                  >
                    다시 불러오기
                  </button>
                </>
              ) : (
                <>
                  <Trophy
                    size={48}
                    color="#FFDF00"
                    strokeWidth={2.5}
                  />

                  <p className="text-base font-black text-white">
                    첫 번째 랭커를 기다리고 있습니다!
                  </p>

                  <p className="text-sm text-white/70">
                    스테이지를 클리어하고 순위에 도전하세요.
                  </p>
                </>
              )}
            </div>
          )}

          {rankings.length > 0 && rankings.length <= 3 && (
            <p
              className="
                px-3 py-8 text-center
                text-sm font-bold text-white/70
              "
            >
              4위 자리가 비어 있습니다.
            </p>
          )}

          {/* 4위 이후 데이터 */}

          {rankings.slice(3).map((user) => (
            <div
              key={user.rank}
              className={`
                grid grid-cols-[48px_1fr_90px]
                items-center gap-2
                border-b border-white/10
                px-3 py-3
                ${user.isMe ? "bg-cyan-400/20" : ""}
              `}
            >
              <span
                className="
                  text-center text-lg
                  font-black text-white
                "
              >
                {user.rank}
              </span>

              <div className="min-w-0">
                <p
                  className="
                    truncate text-sm
                    font-black text-white
                  "
                >
                  {user.name}
                </p>

                <p className="truncate text-xs text-purple-200">
                  {recordOf(user, selectedTab).join(" · ")}
                </p>
              </div>

              <span
                className="
                  text-right text-sm
                  font-black text-yellow-300
                "
              >
                {user.score.toLocaleString()} P
              </span>
            </div>
          ))}
        </div>

        {/* 점수 규칙 */}

        <p
          className="
            mt-4 px-1 text-xs
            font-bold leading-relaxed text-white/80
          "
        >
          난이도 별 하나에{" "}
          {POINTS_PER_DIFFICULTY.toLocaleString()}점, 대화를
          남길수록 최대 {MAX_TURN_BONUS.toLocaleString()}점을
          더합니다.
          {selectedTab === 0 &&
            " 전체 랭킹은 스테이지마다 가장 높은 점수를 더한 값입니다."}
        </p>
      </section>

      {/* ====================================
          내 랭킹
      ==================================== */}

      <footer
        className="
          relative z-20 shrink-0
          border-t-4 border-yellow-300
          bg-[#100B25] px-4 pt-4
        "
        style={{
          paddingBottom:
            "max(16px, env(safe-area-inset-bottom))",
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="
              flex h-12 w-12
              shrink-0 items-center justify-center
              rounded-xl border-2
              border-cyan-300 bg-[#241C49]
            "
          >
            <UserRound size={28} color="#00E5FF" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-cyan-300">
              MY RANK{me && ` · ${me.name}`}
            </p>

            <p className="text-lg font-black text-white">
              {me ? `${me.rank}위` : "순위 없음"}
            </p>
          </div>

          <div className="text-right">
            <p className="text-xs text-white/70">
              {selectedTab === 0 ? "합계 점수" : "최고 점수"}
            </p>

            <p className="text-xl font-black text-yellow-300">
              {me ? `${me.score.toLocaleString()} P` : "---"}
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
