"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Award,
  Brain,
  ChartNoAxesColumn,
  Clapperboard,
  Clock,
  Heart,
  KeyRound,
  List,
  LoaderCircle,
  LockKeyhole,
  MessageCircle,
  RotateCcw,
  Share2,
  Trophy,
  Zap,
} from "lucide-react";

import { SoundButton } from "@/components/common/IconButtons";
import ShareDialog from "@/components/result/ShareDialog";
import { getStageById } from "@/data/stages";
import { useApi } from "@/lib/client/api";
import { playSound, useBgm } from "@/lib/client/sound";
import {
  cardNumber,
  CHARACTER_NAMES,
  ENDING_TYPE_LABELS,
  formatDuration,
  QUIZ_CATEGORY_LABELS,
  stageLabel,
  TABOO_LEVEL_COLORS,
  TABOO_LEVEL_LABELS,
} from "@/lib/game/labels";
import { isGameFinished, useGameStore } from "@/store/gameStore";

import type { GameResultResponse } from "@/lib/server/contracts";
import type { EndingType } from "@/types/taboo";

/* ========================================
   최애뺏기! - 결과 화면
======================================== */

const THEMES: Record<
  EndingType,
  { headline: string; background: string; ray: string; accent: string }
> = {
  success: {
    headline: "설득 성공!",
    background:
      "linear-gradient(180deg, #FFDF00 0%, #FF9500 32%, #FF0074 72%, #4A0030 100%)",
    ray: "#FFFFFF",
    accent: "#FFDF00",
  },
  failure: {
    headline: "설득 실패",
    background:
      "linear-gradient(180deg, #53649C 0%, #28345F 40%, #0D1126 100%)",
    ray: "#B8C8FF",
    accent: "#A9BCF5",
  },
  special: {
    headline: "특수 엔딩!",
    background:
      "linear-gradient(180deg, #6B0088 0%, #C4004F 45%, #25002F 100%)",
    ray: "#FFDF00",
    accent: "#FFDF00",
  },
};

export default function ResultScreen({ sessionId }: { sessionId: string }) {
  const { data, error, reload } = useApi<GameResultResponse>(
    `/api/game/${encodeURIComponent(sessionId)}/result`
  );

  /* 끝난 게임을 비워 둔다. 다시 도전하면 새 게임이 시작된다. */
  useEffect(() => {
    const game = useGameStore.getState();

    if (isGameFinished(game.gameStatus)) game.resetGame();
  }, []);

  useBgm(data?.ending.bgmPath ?? null, { volume: 0.45, loop: false });

  const isNewEnding = data?.ending.isNew ?? false;

  useEffect(() => {
    if (!isNewEnding) return;

    /* 결과 음악이 시작된 뒤에 들리도록 조금 늦춘다. */
    const timer = window.setTimeout(() => playSound("achievement"), 700);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isNewEnding]);

  if (data) return <Result result={data} />;

  return (
    <main className="mx-auto flex h-dvh w-full max-w-[540px] flex-col items-center justify-center gap-5 bg-[#100B25] p-6 text-center">
      {error ? (
        <>
          <h1 className="text-xl font-black text-white">
            결과를 불러오지 못했습니다
          </h1>

          <p className="text-sm font-bold text-white/75">{error.message}</p>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={reload}
              className="game-button rounded-xl border-4 border-game-black bg-[#00E5FF] px-5 py-3 font-black text-game-black"
            >
              다시 불러오기
            </button>

            <Link
              href="/stages"
              className="game-button rounded-xl border-4 border-game-black bg-game-yellow px-5 py-3 font-black text-game-black"
            >
              스테이지 선택
            </Link>
          </div>
        </>
      ) : (
        <LoaderCircle
          size={42}
          role="status"
          aria-label="결과 불러오는 중"
          className="animate-spin text-cyan-300"
        />
      )}
    </main>
  );
}

function Result({ result }: { result: GameResultResponse }) {
  const router = useRouter();
  const [sharing, setSharing] = useState(false);

  const { ending, stageId } = result;
  const stage = getStageById(stageId)!;
  const theme = THEMES[result.endingType];
  const missedClues = Math.max(
    0,
    result.clues.total - result.clues.found.length
  );

  return (
    <main
      className="relative mx-auto flex h-dvh w-full max-w-[540px] flex-col overflow-hidden"
      style={{ background: theme.background }}
    >
      {/* 방사형 배경 */}

      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          background: `repeating-conic-gradient(from 0deg at 50% 30%, ${theme.ray} 0deg 6deg, transparent 6deg 15deg)`,
        }}
      />

      {/* ====================================
          스크롤 영역
      ==================================== */}

      <div
        className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6"
        style={{ paddingTop: "max(14px, env(safe-area-inset-top))" }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.6)]">
            <p className="text-sm font-black italic tracking-wider">
              {stage.isHidden ? "HIDDEN STAGE" : stageLabel(stageId)}
            </p>

            <p className="truncate text-lg font-black">{stage.title}</p>
          </div>

          <SoundButton size="small" />
        </div>

        {/* 승패 */}

        <motion.h1
          initial={{ scale: 1.7, opacity: 0, rotate: -7 }}
          animate={{ scale: 1, opacity: 1, rotate: -3 }}
          transition={{ type: "spring", stiffness: 320, damping: 17 }}
          className="relative z-20 mt-3 text-center text-[clamp(46px,15vw,72px)] font-black italic leading-none text-white"
          style={{
            WebkitTextStroke: "9px #100B19",
            textShadow: "0 7px 0 #100B19",
          }}
        >
          {theme.headline}
        </motion.h1>

        {/* 엔딩 일러스트 */}

        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.15, duration: 0.3 }}
          className="relative mx-auto -mt-3 w-[86%] max-w-[400px]"
        >
          <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border-[6px] border-white outline-4 outline-game-black shadow-[0_10px_0_#100b19]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ending.imagePath}
              alt={`${CHARACTER_NAMES[stageId]}의 ${ENDING_TYPE_LABELS[result.endingType]} 일러스트`}
              className="h-full w-full object-cover object-[50%_28%]"
            />
          </div>

          {ending.isNew && (
            <span className="absolute -right-3 top-4 rotate-6 rounded-lg border-[3px] border-game-black bg-[#00E5FF] px-3 py-1 text-base font-black italic text-game-black shadow-[0_3px_0_#100b19]">
              NEW
            </span>
          )}
        </motion.div>

        {/* 엔딩 제목 */}

        <section className="relative z-10 mx-1 -mt-8 rounded-2xl border-4 border-white bg-[#100B25]/95 px-4 pb-4 pt-3 text-center outline-4 outline-game-black">
          <p
            className="text-xs font-black tracking-wide"
            style={{ color: theme.accent }}
          >
            {cardNumber(ending.collectionNumber)} ·{" "}
            {ENDING_TYPE_LABELS[result.endingType]}
          </p>

          <h2 className="mt-1 text-2xl font-black leading-tight text-white">
            {ending.title}
          </h2>

          <p className="mt-2 text-sm font-bold leading-relaxed text-white/85">
            {ending.description}
          </p>

          {ending.achievementTitle && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg border-[3px] border-game-black bg-game-yellow px-3 py-1.5 text-sm font-black text-game-black">
              <Award size={18} strokeWidth={3} />
              칭호 「{ending.achievementTitle}」
            </p>
          )}
        </section>

        {/* 마지막 대사 */}

        <section className="mt-5 flex items-end gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={stage.chibiImage}
            alt=""
            className="h-20 w-20 shrink-0 object-contain"
          />

          <div className="min-w-0 flex-1 rounded-2xl rounded-bl-none border-4 border-game-black bg-white px-4 py-3 text-game-black shadow-[0_4px_0_#100b19]">
            <p className="text-xs font-black text-[#C4004F]">
              {CHARACTER_NAMES[stageId]}
            </p>

            <p className="mt-0.5 whitespace-pre-wrap break-words text-base font-bold leading-relaxed">
              {result.npcMessage}
            </p>
          </div>
        </section>

        {/* 엔딩 장면 */}

        {result.narration.length > 0 && (
          <section className="mt-5 space-y-2 border-l-4 border-white/70 pl-4 text-[15px] font-bold leading-relaxed text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]">
            {result.narration.map((line, index) => (
              <p key={index}>{line}</p>
            ))}
          </section>
        )}

        {/* 기록 */}

        <dl className="mt-5 grid grid-cols-2 gap-2.5">
          <Stat icon={<MessageCircle size={18} strokeWidth={3} />} label="사용한 대화">
            {result.turnsUsed}
            <small> / {result.maxTurns}번</small>
          </Stat>

          <Stat icon={<Heart size={18} strokeWidth={3} />} label="최종 설득력">
            {result.finalPersuasion}
            <small>%</small>
          </Stat>

          <Stat icon={<Clock size={18} strokeWidth={3} />} label="걸린 시간">
            {formatDuration(result.durationMs)}
          </Stat>

          <Stat icon={<Trophy size={18} strokeWidth={3} />} label="랭킹 점수">
            {result.score === null ? (
              <small>성공하면 기록됩니다</small>
            ) : (
              <>
                {result.score.toLocaleString()}
                <small> P</small>
              </>
            )}
          </Stat>
        </dl>

        {/* 속사정 */}

        {result.clues.total > 0 && (
          <Panel
            icon={<KeyRound size={19} strokeWidth={3} color="#67FFBB" />}
            title={`알아낸 속사정 ${result.clues.found.length}/${result.clues.total}`}
          >
            {result.clues.found.map((clue) => (
              <li key={clue.id}>
                <p className="font-black text-[#67FFBB]">{clue.title}</p>
                <p className="text-sm font-bold text-white/85">
                  {clue.description}
                </p>
              </li>
            ))}

            {missedClues > 0 && (
              <li className="flex items-start gap-2 text-sm font-bold text-white/70">
                <LockKeyhole size={16} strokeWidth={3} className="mt-0.5 shrink-0" />
                끝까지 듣지 못한 이야기가 {missedClues}개 있습니다. 속사정은 판마다
                바뀝니다.
              </li>
            )}
          </Panel>
        )}

        {/* 역린 */}

        {result.taboos.length > 0 && (
          <Panel
            icon={<Zap size={19} strokeWidth={3} color="#FF7A93" />}
            title={`건드린 역린 ${result.taboos.length}개`}
          >
            {result.taboos.map((taboo) => (
              <li key={taboo.id}>
                <p className="flex flex-wrap items-center gap-1.5 font-black text-white">
                  <span
                    className="rounded px-1.5 text-xs text-game-black"
                    style={{ backgroundColor: TABOO_LEVEL_COLORS[taboo.level] }}
                  >
                    {TABOO_LEVEL_LABELS[taboo.level]}
                  </span>

                  {taboo.title}

                  {taboo.isNew && (
                    <span className="rounded bg-[#00E5FF] px-1.5 text-xs text-game-black">
                      새로 발견
                    </span>
                  )}
                </p>

                <p className="mt-0.5 text-sm font-bold text-white/80">
                  {taboo.description}
                </p>
              </li>
            ))}
          </Panel>
        )}

        {/* 퀴즈 */}

        {result.quiz && (
          <Panel
            icon={<Brain size={19} strokeWidth={3} color="#C9A6FF" />}
            title="역린 퀴즈"
          >
            <li className="font-bold text-white">
              {QUIZ_CATEGORY_LABELS[result.quiz.category]} 분야{" "}
              {result.quiz.totalCount}문제 중 {result.quiz.correctCount}문제 정답
            </li>
          </Panel>
        )}

        {/* 다른 화면으로 */}

        <nav aria-label="기록 더 보기" className="mt-5 grid grid-cols-3 gap-2">
          <MoreLink href="/collection/endings" icon={<Clapperboard size={20} />}>
            엔딩 도감
          </MoreLink>

          <MoreLink
            href={`/ranking?stage=${stageId}`}
            icon={<Trophy size={20} />}
          >
            랭킹
          </MoreLink>

          {stage.isHidden ? (
            <MoreLink href="/collection/taboos" icon={<Zap size={20} />}>
              역린 도감
            </MoreLink>
          ) : (
            <MoreLink
              href={`/stages/${stageId}`}
              icon={<ChartNoAxesColumn size={20} />}
            >
              AI 추천 근거
            </MoreLink>
          )}
        </nav>
      </div>

      {/* ====================================
          하단 버튼
      ==================================== */}

      <footer
        className="relative z-20 flex shrink-0 gap-2 border-t-4 border-game-black bg-[#100B25] px-3 pt-3"
        style={{ paddingBottom: "max(14px, env(safe-area-inset-bottom))" }}
      >
        <ActionButton
          color="#00E5FF"
          onClick={() => router.replace(`/play/${stageId}`)}
        >
          <RotateCcw size={20} strokeWidth={3} />
          다시 도전
        </ActionButton>

        <ActionButton
          color="#FF5C93"
          onClick={() => setSharing(true)}
        >
          <Share2 size={20} strokeWidth={3} />
          공유
        </ActionButton>

        <ActionButton color="#FFDF00" onClick={() => router.push("/stages")}>
          <List size={20} strokeWidth={3} />
          스테이지
        </ActionButton>
      </footer>

      {sharing && (
        <ShareDialog result={result} onClose={() => setSharing(false)} />
      )}
    </main>
  );
}

/* ========================================
   작은 부품
======================================== */

function Stat({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border-[3px] border-game-black bg-white px-3 py-2.5 text-game-black shadow-[0_3px_0_#100b19]">
      <dt className="flex items-center gap-1.5 text-xs font-black text-game-black/70">
        {icon}
        {label}
      </dt>

      <dd className="mt-0.5 text-xl font-black [&_small]:text-sm">{children}</dd>
    </div>
  );
}

function Panel({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-3 rounded-xl border-[3px] border-game-black bg-[#100B25]/90 px-4 py-3 shadow-[0_3px_0_#100b19]">
      <h3 className="flex items-center gap-2 text-base font-black text-white">
        {icon}
        {title}
      </h3>

      <ul className="mt-2 space-y-2.5">{children}</ul>
    </section>
  );
}

function MoreLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="game-button flex flex-col items-center gap-1 rounded-xl border-[3px] border-white/80 bg-[#100B25]/70 py-2.5 text-xs font-black text-white"
    >
      {icon}
      {children}
    </Link>
  );
}

function ActionButton({
  color,
  onClick,
  children,
}: {
  color: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="game-button flex h-14 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border-4 border-game-black text-base font-black text-game-black"
      style={{ backgroundColor: color, boxShadow: "0 0 0 2px #FFFFFF" }}
    >
      {children}
    </button>
  );
}
