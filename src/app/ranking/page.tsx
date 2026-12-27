"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  Trophy,
  Crown,
  Medal,
  UserRound,
  Volume2,
  VolumeX,
} from "lucide-react";

import { stages } from "@/data/stages";

/* ========================================
   최애뺏기! 랭킹 화면
   src/app/ranking/page.tsx
======================================== */

interface RankingUser {
  id: string;
  nickname: string;
  title: string;
  score: number;
  clearedCount: number;
}

/* ========================================
   추후 Supabase 랭킹 데이터 연결
======================================== */

const rankingData: Record<number, RankingUser[]> = {};

const currentUser: RankingUser | null = null;

/* ========================================
   랭킹 페이지
======================================== */

export default function RankingPage() {
  const [selectedStage, setSelectedStage] =
    useState(0);

  const [isMuted, setIsMuted] =
    useState(false);
      useEffect(() => {
    const audio = document.getElementById(
      "menu-bgm"
    ) as HTMLAudioElement | null;

    if (!audio) return;

    const syncMute = () => {
      setIsMuted(audio.muted);
    };

    syncMute();

    audio.addEventListener("volumechange", syncMute);

    return () => {
      audio.removeEventListener("volumechange", syncMute);
    };
  }, []);

  const rankings = rankingData[selectedStage] ?? [];

  const myRanking = rankings.findIndex(
    (user) => user.id === currentUser?.id
  );

  const podium = [
    {
      rank: 2,
      color: "#CBD5E1",
      height: 90,
    },
    {
      rank: 1,
      color: "#FFDF00",
      height: 125,
    },
    {
      rank: 3,
      color: "#D97736",
      height: 70,
    },
  ];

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
        <Link
          href="/stages"
          aria-label="스테이지 선택으로 돌아가기"
          className="
            game-button flex h-12 w-12
            items-center justify-center
            rounded-xl border-4 border-black
            bg-[#00E5FF]
            shadow-[0_4px_0_#100b19]
          "
        >
          <ArrowLeft
            size={27}
            strokeWidth={4}
            color="#100B19"
          />
        </Link>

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

        <button
         type="button"
        aria-label={isMuted ? "소리 켜기" : "음소거"}
        aria-pressed={isMuted}
        onClick={() => {
            const audio = document.getElementById(
            "menu-bgm"
         ) as HTMLAudioElement | null;

    if (!audio) return;

    audio.muted = !audio.muted;

    setIsMuted(audio.muted);

    if (!audio.muted && audio.paused) {
      void audio.play().catch(() => {});
    }
  }}
  className="
    game-button flex h-12 w-12
    items-center justify-center
    rounded-xl border-4 border-black
    bg-[#00E5FF]
    shadow-[0_4px_0_#100b19]
  "
>
  {isMuted ? (
    <VolumeX
      size={25}
      color="#100B19"
      strokeWidth={3}
    />
  ) : (
    <Volume2
      size={25}
      color="#100B19"
      strokeWidth={3}
    />
  )}
</button>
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
          {[0, ...stages.map((stage) => stage.id)].map(
            (id) => (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedStage(id)}
                className={`
                  game-button shrink-0
                  rounded-xl border-[3px]
                  border-black px-4 py-2
                  text-sm font-black
                  shadow-[0_3px_0_#100B19]
                  ${
                    selectedStage === id
                      ? "bg-[#FF176B] text-white"
                      : "bg-white text-[#100B25]"
                  }
                `}
              >
                {id === 0
                  ? "전체 랭킹"
                  : `STAGE ${String(id).padStart(2, "0")}`}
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
          {podium.map(({ rank, color, height }) => {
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

                <p
                  className="
                    mt-2 w-full truncate
                    text-center text-sm
                    font-black text-white
                  "
                  style={{
                    textShadow: "2px 2px 0 #100B25",
                  }}
                >
                  {user?.nickname ?? "???"}
                </p>

                <p
                  className="
                    mb-2 text-xs
                    font-black text-white
                  "
                  style={{
                    textShadow: "1px 1px 0 #100B25",
                  }}
                >
                  {user
                    ? `${user.score.toLocaleString()} P`
                    : "---"}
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
              <Trophy
                size={48}
                color="#FFDF00"
                strokeWidth={2.5}
              />

              <p className="text-base font-black text-white">
                첫 번째 랭커를 기다리고 있습니다!
              </p>

              <p className="text-xs text-white/60">
                스테이지를 클리어하고 순위에 도전하세요.
              </p>
            </div>
          )}

          {/* 4위 이후 데이터 */}

          {rankings.slice(3, 100).map((user, index) => (
            <div
              key={user.id}
              className={`
                grid grid-cols-[48px_1fr_90px]
                items-center gap-2
                border-b border-white/10
                px-3 py-4
                ${
                  user.id === currentUser?.id
                    ? "bg-cyan-400/20"
                    : ""
                }
              `}
            >
              <span
                className="
                  text-center text-lg
                  font-black text-white
                "
              >
                {index + 4}
              </span>

              <div className="min-w-0">
                <p
                  className="
                    truncate text-sm
                    font-black text-white
                  "
                >
                  {user.nickname}
                </p>

                <p className="truncate text-xs text-purple-300">
                  {user.title}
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
              MY RANK
            </p>

            <p className="font-black text-white">
              {myRanking >= 0
                ? `${myRanking + 1}위`
                : "순위 없음"}
            </p>
          </div>

          <div className="text-right">
            <p className="text-xs text-white/60">
              최고 점수
            </p>

            <p className="text-xl font-black text-yellow-300">
              {myRanking >= 0
                ? `${rankings[myRanking].score.toLocaleString()} P`
                : "---"}
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}