"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, RotateCcw, Share2 } from "lucide-react";
import { assetUrl } from "@/lib/assetUrl";

import { buttonStyle } from "@/components/common/buttonStyle";
import SiteNav from "@/components/common/SiteNav";
import {
  Breakdown,
  Findings,
  LastScene,
  MoreLinks,
  Reasons,
  RetryTips,
} from "@/components/result/ResultDetails";
import ResultHero from "@/components/result/ResultHero";
import ShareDialog from "@/components/result/ShareDialog";
import { getStageById } from "@/data/stages";
import { useApi } from "@/lib/client/api";
import { playSound, useBgm } from "@/lib/client/sound";
import { CHARACTER_NAMES } from "@/lib/game/labels";
import { nextOpponent } from "@/lib/game/resultStory";
import { isGameFinished, useGameStore } from "@/store/gameStore";

import type {
  GameResultResponse,
  ProgressResponse,
} from "@/lib/server/contracts";
import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 결과 화면

   이긴 판은 다음 상대로, 진 판은 다시 도전으로 이어 준다.
======================================== */

const NO_STAGES: readonly StageId[] = [];

export default function ResultScreen({ sessionId }: { sessionId: string }) {
  const { data, error, reload } = useApi<GameResultResponse>(
    `/api/game/${encodeURIComponent(sessionId)}/result`
  );

  /* 다음 상대를 고를 때만 쓴다. 읽지 못해도 결과는 보여 준다. */
  const progress = useApi<ProgressResponse>("/api/progress");

  /* 끝난 게임을 비워 둔다. 다시 도전하면 새 게임이 시작된다. */
  useEffect(() => {
    const game = useGameStore.getState();

    if (isGameFinished(game.gameStatus)) game.resetGame();
  }, []);

    /* ========================================
     신규 엔딩 연출 관리
  ======================================== */

  const [endingIndex, setEndingIndex] =
    useState<number | null>(null);

  const [finishedExtras, setFinishedExtras] =
    useState(false);

  const extraEndings = data?.extraEndings ?? [];

  const currentEnding =
    endingIndex !== null
      ? extraEndings[endingIndex]
      : null;

  const hasNextEnding =
    endingIndex !== null &&
    endingIndex < extraEndings.length - 1;

  const openExtraEndings = () => {
    if (extraEndings.length === 0) return;

    setEndingIndex(0);
    playSound("unlock");

    window.scrollTo(0, 0);
  };

  const nextExtraEnding = () => {
    if (endingIndex === null) return;

    if (hasNextEnding) {
      setEndingIndex(endingIndex + 1);
      playSound("unlock");
    } else {
      setEndingIndex(null);
      setFinishedExtras(true);

      try {
        sessionStorage.setItem(
          `ending-viewed:${sessionId}`,
          "1"
        );
      } catch {
        // 브라우저 저장이 제한되어도 계속 진행
      }
    }

    window.scrollTo(0, 0);
  };

  useEffect(() => {
    try {
      setFinishedExtras(
        sessionStorage.getItem(
          `ending-viewed:${sessionId}`
        ) === "1"
      );
    } catch {
      setFinishedExtras(false);
    }

    setEndingIndex(null);
  }, [sessionId]);

  useBgm(
    currentEnding?.bgmPath ??
      data?.ending.bgmPath ??
      null,
    {
      volume: 0.45,
      loop: Boolean(currentEnding),
    }
  );

  const isNewEnding = data?.ending.isNew ?? false;

  /* 없는 판이거나 다른 사람의 판. 다시 불러와도 같다. */
  const isMissing = error?.code === "INVALID_SESSION";

  useEffect(() => {
    if (!isNewEnding) return;

    /* 결과 음악이 시작된 뒤에 들리도록 조금 늦춘다. */
    const timer = window.setTimeout(() => playSound("unlock"), 700);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isNewEnding]);

    /* ========================================
     캐릭터 히든엔딩
     기존 결과 화면 디자인 유지
  ======================================== */

  if (
    data &&
    currentEnding &&
    currentEnding.category === "character"
  ) {
    const stage = getStageById(data.stageId)!;

    const hiddenResult: GameResultResponse = {
      ...data,

      endingType: "hidden",

      ending: {
        ...data.ending,
        id: currentEnding.id,
        collectionNumber:
          currentEnding.collectionNumber,
        title: currentEnding.title,
        description: currentEnding.description,
        achievementTitle:
          currentEnding.achievementTitle,
        imagePath: currentEnding.imagePath,
        bgmPath: currentEnding.bgmPath,
        isNew: true,
      },
    };

    return (
      <main className="min-h-dvh bg-[#6422B8]">

        <SiteNav />

        <ResultHero
          result={hiddenResult}
          stage={stage}
        />

        <div className="mx-auto flex max-w-xl justify-center px-5 py-10">

          <button
            type="button"
            onClick={nextExtraEnding}
            className={`${buttonStyle("yellow", "large")} w-full`}
          >
            {hasNextEnding
              ? "다음 엔딩 보기 ▶"
              : "결과 화면으로"}
          </button>

        </div>

      </main>
    );
  }

  /* ========================================
     주인공 엔딩
     검은 화면 전용 연출
  ======================================== */

  if (
    currentEnding &&
    currentEnding.category === "player"
  ) {
    return (
      <main
        key={currentEnding.id}
        className="min-h-dvh bg-[#080611] text-white"
      >
        <style>{`
          @keyframes endingFadeIn {
            from {
              opacity: 0;
              transform: translateY(12px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
        `}</style>

        <div
          className="mx-auto flex min-h-dvh max-w-2xl flex-col items-center px-4 py-10"
          style={{
            animation: "endingFadeIn 1.2s ease-out both",
          }}
        >

          <p className="mb-3 text-sm font-black tracking-widest text-yellow-300">
            {currentEnding.type}
          </p>

          <h1 className="mb-7 text-center text-3xl font-black">
            {currentEnding.title}
          </h1>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={assetUrl(currentEnding.imagePath)}
            alt={currentEnding.title}
            width={1024}
            height={1536}
            className="max-h-[68dvh] w-full object-contain"
          />

          <div className="mt-8 w-full text-center">

            <p className="whitespace-pre-line text-base font-bold leading-8 text-white/95">
              {currentEnding.description}
            </p>

            {currentEnding.achievementTitle && (
              <p className="mt-8 text-lg font-black text-yellow-300">
                🏆 칭호 「{currentEnding.achievementTitle}」
              </p>
            )}

          </div>

          <div className="mt-10 w-full">

            <button
              type="button"
              onClick={nextExtraEnding}
              className={`${buttonStyle("yellow", "large")} w-full`}
            >
              {hasNextEnding
                ? "다음 엔딩 보기 ▶"
                : "결과 화면으로"}
            </button>

          </div>

        </div>
      </main>
    );
  }

  /* ========================================
     기존 결과 화면
  ======================================== */

  if (data && !progress.isLoading) {
    return (
      <Result
        result={data}
        clearedStageIds={
          progress.data?.clearedStageIds ?? NO_STAGES
        }
        onOpenExtra={
          extraEndings.length > 0 && !finishedExtras
            ? openExtraEndings
            : undefined
        }
      />
    );
  }

  return (
    <main className="flex min-h-dvh flex-col bg-game-navy [--focus:var(--game-mint)]">
      <SiteNav />

      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center text-white">
        {error ? (
          <>
            <h1 className="text-2xl font-black">결과를 불러오지 못했습니다</h1>

            <p className="mt-2 text-base font-bold leading-relaxed">
              {error.message}
              {isMissing && (
                <>
                  <br />
                  결과는 그 판을 한 브라우저에서만 볼 수 있습니다.
                </>
              )}
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {!isMissing && (
                <button
                  type="button"
                  onClick={reload}
                  className={buttonStyle("yellow")}
                >
                  다시 불러오기
                </button>
              )}

              <Link
                href="/stages"
                className={buttonStyle(isMissing ? "yellow" : "white")}
              >
                상대 고르기
              </Link>
            </div>
          </>
        ) : (
          <p role="status" className="flex items-center gap-2.5 text-lg font-black">
            <LoaderCircle
              aria-hidden="true"
              size={26}
              strokeWidth={3}
              className="animate-spin"
            />
            결과를 불러오는 중입니다
          </p>
        )}
      </div>
    </main>
  );
}

function Result({
  result,
  clearedStageIds,
  onOpenExtra,
}: {
  result: GameResultResponse;
  clearedStageIds: readonly StageId[];
  onOpenExtra?: () => void;
}) {
  const router = useRouter();
  const [sharing, setSharing] = useState(false);

  const stage = getStageById(result.stageId)!;
  const isSuccess = result.endingType === "success";
  const next = isSuccess ? nextOpponent(stage.id, clearedStageIds) : null;

  const retry = () => router.replace(`/play/${stage.id}`);

  return (
    <main className="bg-white text-game-black [--focus:var(--game-black)]">
      <SiteNav />

      <ResultHero result={result} stage={stage} />

      {/* 신규 엔딩 획득 */}

      {onOpenExtra && (
        <section className="border-b-4 border-game-black bg-[#6422B8] px-4 py-6">

          <div className="mx-auto max-w-xl text-center">

            <p className="mb-2 text-sm font-black tracking-widest text-yellow-300">
              NEW ENDING
            </p>

            <h2 className="mb-5 text-2xl font-black text-white">
              새로운 엔딩이 해금되었습니다!
            </h2>

            <button
              type="button"
              onClick={onOpenExtra}
              className={`${buttonStyle("yellow", "large")} w-full`}
            >
              새로운 엔딩 보기 ▶
            </button>

          </div>

        </section>
      )}

      <LastScene result={result} stage={stage} />

      <Reasons result={result} stage={stage} />
      <RetryTips result={result} />
      <Breakdown result={result} stage={stage} />
      <Findings result={result} />
      <MoreLinks result={result} stage={stage} />

      <div className="h-10" />

      {/* ====================================
          다음에 할 일
      ==================================== */}

      <footer className="sticky bottom-0 z-20 border-t-4 border-game-black bg-game-navy px-3 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 [--focus:var(--game-mint)]">
        <div className="mx-auto flex max-w-3xl gap-2">
          {isSuccess ? (
            <>
              <Link
                href={next ? `/play/${next.id}` : "/stages"}
                prefetch={false}
                className={`${buttonStyle("yellow", "large")} min-w-0 flex-1 whitespace-nowrap !px-2 max-[400px]:text-lg`}
              >
                {next
                  ? `다음 상대, ${CHARACTER_NAMES[next.id]}`
                  : "여섯 명을 모두 이겼습니다"}
              </Link>

              <button
                type="button"
                onClick={retry}
                aria-label="같은 상대와 한 번 더"
                className={`${buttonStyle("white", "large")} w-14 shrink-0 !px-0`}
              >
                <RotateCcw size={24} strokeWidth={3} />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={retry}
              className={`${buttonStyle("yellow", "large")} min-w-0 flex-1 !px-2`}
            >
              <RotateCcw size={22} strokeWidth={3} />
              다시 도전
            </button>
          )}

          <button
            type="button"
            onClick={() => setSharing(true)}
            aria-label="공유"
            className={`${buttonStyle("mint", "large")} shrink-0 ${
              isSuccess ? "max-[400px]:w-14 max-[400px]:!px-0" : ""
            }`}
          >
            <Share2 size={22} strokeWidth={3} />

            {/* 좁은 휴대폰에서는 다음 상대의 이름에 자리를 내준다. */}
            <span className={isSuccess ? "max-[400px]:hidden" : ""}>공유</span>
          </button>
        </div>
      </footer>

      {sharing && (
        <ShareDialog result={result} onClose={() => setSharing(false)} />
      )}
    </main>
  );
}
