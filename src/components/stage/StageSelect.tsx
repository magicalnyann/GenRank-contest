"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Lock,
  MessageCircle,
  Star,
} from "lucide-react";

import { buttonStyle } from "@/components/common/buttonStyle";
import RecordError from "@/components/common/RecordError";
import RankPlates from "@/components/duel/RankPlates";
import { RankSource } from "@/components/duel/SourceLine";
import SpeechBubble from "@/components/duel/SpeechBubble";
import { stages, totalStages } from "@/data/stages";
import { useApi } from "@/lib/client/api";
import { playSound } from "@/lib/client/sound";
import {
  CHARACTER_NAMES,
  formatRate,
  MIN_PLAYS_FOR_RATE,
} from "@/lib/game/labels";
import { NO_WEEK_NOTICE } from "@/lib/notices";

import { SecretCodeDialog, UnlockedDialog } from "./SecretDialogs";
import StageCard from "./StageCard";

import type { Matchup } from "@/lib/genrank/matchup";
import type { ProgressResponse, StatsResponse } from "@/lib/server/contracts";
import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 스테이지 선택

   카드를 넘기면 그 상대의 이번 주 순위와 조건이 바로 아래에 나온다.
======================================== */

export type StagePreview = Pick<
  Matchup,
  "weekStart" | "category" | "current" | "target"
>;

/* 히든 스테이지를 여는 숨은 길. 오른쪽 화살표를 777번 누르면 암호를 묻는다. */
const SECRET_CLICK_COUNT = 777;

const HIDDEN_UNLOCK_KEY = "ntr_hidden_stage_07";
const SECRET_COUNT_KEY = "ntr_secret_click_count";

const HIDDEN_INDEX = stages.findIndex((stage) => stage.isHidden);

/* 다른 화면에 다녀와도 보던 카드에서 이어진다. */
let lastIndex = 0;

export default function StageSelect({
  previews,
}: {
  /* 이번 주 순위. 받아 둔 데이터가 없는 스테이지는 빠져 있다. */
  previews: Partial<Record<StageId, StagePreview>>;
}) {
  const router = useRouter();
  const [index, setIndex] = useState(lastIndex);

  /* ========================================
     내 진행 기록과 전체 이용자의 성공률
  ======================================== */

  const {
    data: progress,
    error: progressError,
    reload: reloadProgress,
  } = useApi<ProgressResponse>("/api/progress");

  const { data: stats } = useApi<StatsResponse>("/api/stats");

  /* ========================================
     히든 스테이지
  ======================================== */

  const secretClicks = useRef(0);

  const [secretUnlocked, setSecretUnlocked] = useState(false);
  const [dialog, setDialog] = useState<"code" | "unlocked" | null>(null);

  const allCleared = progress?.hiddenUnlocked ?? false;
  const hiddenUnlocked = allCleared || secretUnlocked;

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        if (localStorage.getItem(HIDDEN_UNLOCK_KEY) === "true") {
          setSecretUnlocked(true);
        }

        const saved = Number(localStorage.getItem(SECRET_COUNT_KEY) ?? "0");

        if (Number.isInteger(saved) && saved >= 0) {
          secretClicks.current = Math.min(saved, SECRET_CLICK_COUNT);
        }
      } catch {
        /* 저장소를 쓸 수 없으면 이번 방문 동안만 기억한다. */
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  /* 모두 이기고 처음 돌아왔을 때 한 번만 알린다. */
  useEffect(() => {
    if (!allCleared) return;

    const frame = window.requestAnimationFrame(() => {
      try {
        if (localStorage.getItem(HIDDEN_UNLOCK_KEY) === "true") return;

        localStorage.setItem(HIDDEN_UNLOCK_KEY, "true");
      } catch {
        /* 저장할 수 없으면 올 때마다 알린다. */
      }

      setDialog("unlocked");
    });

    return () => window.cancelAnimationFrame(frame);
  }, [allCleared]);

  const handleSecretClick = (event: MouseEvent<HTMLElement>) => {
    if (hiddenUnlocked || dialog || !(event.target instanceof Element)) return;
    if (!event.target.closest('button[aria-label="다음 상대"]')) return;

    secretClicks.current = Math.min(
      secretClicks.current + 1,
      SECRET_CLICK_COUNT
    );

    try {
      localStorage.setItem(SECRET_COUNT_KEY, String(secretClicks.current));
    } catch {
      /* 위와 같다. */
    }

    if (secretClicks.current >= SECRET_CLICK_COUNT) setDialog("code");
  };

  const handleUnlock = () => {
    try {
      localStorage.setItem(HIDDEN_UNLOCK_KEY, "true");
      localStorage.removeItem(SECRET_COUNT_KEY);
    } catch {
      /* 위와 같다. */
    }

    setSecretUnlocked(true);
    lastIndex = HIDDEN_INDEX;
    setIndex(HIDDEN_INDEX);
    setDialog("unlocked");
  };

  /* ========================================
     카드 넘기기
  ======================================== */

  const move = (next: number) => {
    if (next < 0 || next >= stages.length || next === index) return;

    lastIndex = next;
    setIndex(next);
    playSound("card");
  };

  const touchStart = useRef({ x: 0, y: 0 });
  const swiped = useRef(false);

  /* ========================================
     지금 고른 상대
  ======================================== */

  const stage = stages[index]!;
  const name = CHARACTER_NAMES[stage.id];
  const isLocked = stage.isHidden && !hiddenUnlocked;
  const preview = previews[stage.id];

  const mine = progress?.stages.find((item) => item.stageId === stage.id);
  const everyone = stats?.stages.find((item) => item.stageId === stage.id);

  /* 내 기록을 받기 전이거나 받지 못했으면 null. 0 이라고 적으면 지워진 줄 안다. */
  const clearedCount = progress?.clearedStageIds.length ?? null;

  const recordError = progressError && (
    <RecordError error={progressError} onRetry={reloadProgress} />
  );

  const arrow = (direction: "prev" | "next") => {
    const isPrev = direction === "prev";
    const isEnd = isPrev ? index === 0 : index === stages.length - 1;

    return (
      <button
        type="button"
        aria-label={isPrev ? "이전 상대" : "다음 상대"}
        /* 끝에서도 누를 수 있어야 숨은 길을 세므로 disabled 를 쓰지 않는다. */
        aria-disabled={isEnd}
        data-sound="off"
        onClick={() => move(index + (isPrev ? -1 : 1))}
        className={`
          pixel-stage-arrow
          flex h-16 w-11 shrink-0 select-none
          items-center justify-center
          ${isEnd ? "is-end" : ""}
        `}
      >
        <svg
          aria-hidden="true"
          width="40"
          height="48"
          viewBox="0 0 12 14"
          shapeRendering="crispEdges"
          className={isPrev ? "-scale-x-100" : ""}
        >
          <path
            fill="#100B19"
            d="M1 0 H4 V1 H5 V2 H6 V3 H7 V4 H8 V5 H9 V6 H10 V8 H9 V9 H8 V10 H7 V11 H6 V12 H5 V13 H4 V14 H1 Z"
          />

          <path
            className="pixel-arrow-face"
            d="M2 1 H3 V2 H4 V3 H5 V4 H6 V5 H7 V6 H8 V7 H9 V7 H8 V8 H7 V9 H6 V10 H5 V11 H4 V12 H3 V13 H2 Z"
          />

          <path
            fill="#FFFFFF"
            opacity="0.75"
            d="M2 1 H3 V2 H4 V3 H3 V4 H2 Z"
          />
        </svg>
      </button>
    );
  };

  return (
    <section
      aria-labelledby="select-title"
      onClickCapture={handleSecretClick}
      className="mx-auto max-w-5xl px-3 pb-7 pt-4 short:pt-2.5 lg:grid lg:grid-cols-2 lg:items-center lg:gap-10 lg:py-10"
    >
      <div>
        <div className="flex items-center justify-between gap-2 px-1 font-arcade text-[12px] leading-tight tracking-[-1px] text-[#2D1B4E] sm:text-[18px]">
          <h1 id="select-title">
            <span aria-hidden="true">CHOOSE YOUR TARGET</span>
            <span className="sr-only">스테이지 선택</span>
          </h1>

          <p className="shrink-0 rounded-full bg-white px-2 py-1.5 leading-none sm:text-[12px]">
            <span className="max-[350px]:sr-only">CLEAR </span>
            {clearedCount ?? "?"}/{totalStages}
          </p>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 short:mt-1.5">
          {arrow("prev")}

          <div
            /* 카드와 시작 버튼이 한 화면에 들어오게 높이에 맞춰 줄인다.
               --rest 는 카드 말고 위쪽 막대부터 시작 버튼까지가 쓰는 높이다.
               350px 보다 좁으면 상대의 말이 두 줄이 된다. */
            className="
              min-w-0 flex-1 touch-pan-y
              [--rest:385px] max-[350px]:[--rest:431px]
              short:[--rest:337px] short:max-[350px]:[--rest:383px]
            "
            style={{
              maxWidth:
                "clamp(120px, calc((100dvh - var(--rest)) * 0.75), 320px)",
            }}
            onTouchStart={(event) => {
              const touch = event.touches[0]!;

              touchStart.current = { x: touch.clientX, y: touch.clientY };
              swiped.current = false;
            }}
            onTouchEnd={(event) => {
              const touch = event.changedTouches[0]!;
              const x = touch.clientX - touchStart.current.x;
              const y = touch.clientY - touchStart.current.y;

              if (Math.abs(x) <= 50 || Math.abs(x) <= Math.abs(y)) return;

              swiped.current = true;
              move(index + (x < 0 ? 1 : -1));
            }}
            onClickCapture={(event) => {
              /* 옆으로 민 것을 누른 것으로 보지 않는다. */
              if (!swiped.current || event.detail === 0) return;

              event.preventDefault();
              event.stopPropagation();
              swiped.current = false;
            }}
          >
            <StageCard
              key={stage.id}
              stage={stage}
              isLocked={isLocked}
              progress={mine}
              onSelect={() => router.push(`/play/${stage.id}`)}
            />
          </div>

          {arrow("next")}
        </div>

        <div className="mt-1 flex justify-center short:mt-0">
          {stages.map((item, position) => (
            <button
              key={item.id}
              type="button"
              aria-label={
                item.isHidden ? "히든 스테이지" : CHARACTER_NAMES[item.id]
              }
              aria-current={position === index ? "true" : undefined}
              data-sound="off"
              onClick={() => move(position)}
              className="flex h-10 w-10 items-center justify-center"
            >
              <span
                className={`
                  block rounded-full border-[3px] border-game-black
                  ${position === index ? "h-5 w-5 bg-game-rose" : "h-4 w-4"}
                  ${
                    position === index
                      ? ""
                      : progress?.stages.some(
                            (record) =>
                              record.stageId === item.id && record.cleared
                          )
                        ? "bg-[#0B7A3E]"
                        : "bg-white"
                  }
                `}
              />
            </button>
          ))}
        </div>
      </div>

      {/* 고른 상대의 조건 */}

      <div className="mt-2 short:mt-1 lg:mt-0">
        {isLocked ? (
          <div className="rounded-2xl border-4 border-game-black bg-white px-4 py-5 text-game-black">
            <p className="flex items-center gap-2 text-xl font-black">
              <Lock aria-hidden="true" size={22} strokeWidth={3} />
              아직 만날 수 없습니다
            </p>

            <p className="mt-2 text-[15px] font-bold leading-relaxed">
              앞의 여섯 명을 모두 이기면 열립니다.
              {clearedCount !== null &&
                ` 지금까지 ${clearedCount}명을 이겼습니다.`}
            </p>

            {recordError && (
              <div className="mt-4 border-t-[3px] border-game-black pt-4">
                {recordError}
              </div>
            )}
          </div>
        ) : (
          <>
            <div
              style={
                { "--dialogue-color": stage.themeColor } as CSSProperties
              }
            >
              <SpeechBubble
                speaker="opponent"
                name={name}
                className="stage-rpg-dialogue"
              >
                <p className="text-base font-bold leading-relaxed">
                  {stage.quote}
                </p>
              </SpeechBubble>
            </div>

            {/* 시작 버튼은 상대의 말 바로 아래에 둔다. 순위 칸 아래에 두면
                작은 휴대폰에서 첫 화면 밖으로 밀려난다. */}
            <Link
              href={`/play/${stage.id}`}
              className={`${buttonStyle("pink", "large")} stage-talk-button mt-3 w-full short:min-h-12`}
            >
              {name}에게 말 걸기
            </Link>

            {recordError && (
              <div className="mt-4 rounded-2xl border-4 border-game-black bg-white px-4 py-3">
                {recordError}
              </div>
            )}

            {/* 히든 스테이지의 순위는 대결을 시작해야 알 수 있다. */}
            {!stage.isHidden && (
              <div className="mt-4">
                <RankPlates stage={stage} matchup={preview ?? null} />
              </div>
            )}

            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-[15px] font-black">
              <span className="flex items-center gap-1">
                <MessageCircle aria-hidden="true" size={17} strokeWidth={3} />
                대화 {stage.maxTurns}번
              </span>

              <span
                role="img"
                aria-label={`난이도 5단계 가운데 ${stage.difficulty}`}
                className="flex"
              >
                {Array.from({ length: 5 }, (_, position) => (
                  <Star
                    key={position}
                    aria-hidden="true"
                    size={18}
                    strokeWidth={2.5}
                    className={
                      position < stage.difficulty
                        ? "fill-game-rose"
                        : "fill-white"
                    }
                  />
                ))}
              </span>

              <span>
                역린{" "}
                {progress
                  ? `${mine?.discoveredTaboos ?? 0}/${mine?.totalTaboos ?? stage.tabooCount}`
                  : `${stage.tabooCount}가지`}
              </span>

              <span>
                엔딩{" "}
                {progress
                  ? `${mine?.unlockedEndings ?? 0}/${stage.endingCount}`
                  : `${stage.endingCount}가지`}
              </span>
            </p>

            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 px-1">
              {!stage.isHidden && (
                <Link
                  href={`/stages/${stage.id}`}
                  prefetch={false}
                  className="py-2.5 text-[15px] font-black underline decoration-2 underline-offset-4"
                >
                  AI마다 뭐라고 답했나
                </Link>
              )}

              {/* 몇 판 안 했을 때의 성공률은 뜻이 없어 보여 주지 않는다. */}
              {everyone &&
                everyone.clearRate !== null &&
                everyone.plays >= MIN_PLAYS_FOR_RATE && (
                  <p className="text-[15px] font-bold">
                    {everyone.plays.toLocaleString("ko-KR")}판 가운데{" "}
                    {formatRate(everyone.clearRate)} 성공
                  </p>
                )}
            </div>

            {preview ? (
              <RankSource matchup={preview} className="mt-2 px-1" />
            ) : (
              !stage.isHidden && (
                <p className="mt-2 px-1 text-[13px] font-bold leading-snug">
                  {NO_WEEK_NOTICE}
                </p>
              )
            )}
          </>
        )}
      </div>

      {dialog === "code" && (
        <SecretCodeDialog
          onClose={() => setDialog(null)}
          onUnlock={handleUnlock}
        />
      )}

      {dialog === "unlocked" && (
        <UnlockedDialog onClose={() => setDialog(null)} />
      )}
    </section>
  );
}

