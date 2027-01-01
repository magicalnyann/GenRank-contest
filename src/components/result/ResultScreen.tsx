"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, RotateCcw, Share2 } from "lucide-react";
import { assetUrl } from "@/lib/assetUrl";
import GameDialog from "@/components/common/GameDialog";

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
     주인공 엔딩 연출 관리
     - 엔딩별 최초 감상 기록 관리
     - 동시 해금 시 미감상 엔딩 유지
     - 기존 수집 기록 유지
  ======================================== */

  const [endingIndex, setEndingIndex] =
    useState<number | null>(null);

  const [showEndingPopup, setShowEndingPopup] =
    useState(false);

  const [viewedEndingIds, setViewedEndingIds] =
    useState<string[]>([]);

  const [endingStorageReady, setEndingStorageReady] =
    useState(false);

  const [popupDismissed, setPopupDismissed] =
    useState(false);

  /* 이번 판에서 최초 해금한 주인공 엔딩 */

  const extraEndings = (data?.extraEndings ?? []).filter(
    (ending) => ending.category === "player"
  );

  /* 아직 감상하지 않은 주인공 엔딩 */

  const unviewedEndings = extraEndings.filter(
    (ending) => !viewedEndingIds.includes(ending.id)
  );

  /* 현재 감상 중인 주인공 엔딩 */

  const currentEnding =
    endingIndex !== null
      ? extraEndings[endingIndex]
      : null;

  /* ========================================
     세션 변경 시 연출 상태 초기화
  ======================================== */

  useEffect(() => {
    setEndingIndex(null);
    setShowEndingPopup(false);
    setViewedEndingIds([]);
    setEndingStorageReady(false);
    setPopupDismissed(false);
  }, [sessionId]);

  /* ========================================
     엔딩별 감상 기록 불러오기
  ======================================== */

  useEffect(() => {
    if (!data || data.sessionId !== sessionId) {
      return;
    }

    const savedEndingIds: string[] = [];

    const playerEndings = (data.extraEndings ?? []).filter(
      (ending) => ending.category === "player"
    );

    for (const ending of playerEndings) {
      try {
        const storageKey =
          `player-ending-viewed:${sessionId}:${ending.id}`;

        const viewed =
          localStorage.getItem(storageKey);

        if (viewed === "1") {
          savedEndingIds.push(ending.id);
        }
      } catch {
        // 저장소 접근 제한 시에도 정상 진행
      }
    }

    setViewedEndingIds((previous) => {
      return Array.from(
        new Set([
          ...previous,
          ...savedEndingIds,
        ])
      );
    });

    setEndingStorageReady(true);
  }, [data, sessionId]);

  /* ========================================
     주인공 엔딩 최초 해금 팝업
  ======================================== */

  useEffect(() => {
    if (!data) {
      return;
    }

    if (progress.isLoading) {
      return;
    }

    if (!endingStorageReady) {
      return;
    }

    if (unviewedEndings.length === 0) {
      return;
    }

    if (endingIndex !== null) {
      return;
    }

    if (showEndingPopup) {
      return;
    }

    if (popupDismissed) {
      return;
    }

    const timer = window.setTimeout(() => {
      setShowEndingPopup(true);

      playSound("unlock");
    }, 2000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    data,
    sessionId,
    progress.isLoading,
    endingStorageReady,
    unviewedEndings.length,
    endingIndex,
    showEndingPopup,
    popupDismissed,
  ]);

  /* ========================================
     주인공 엔딩 열기
  ======================================== */

  const openPlayerEnding = (endingId: string) => {
    const index = extraEndings.findIndex(
      (ending) => ending.id === endingId
    );

    if (index === -1) {
      return;
    }

    setShowEndingPopup(false);
    setEndingIndex(index);

    window.scrollTo(0, 0);
  };

  /* ========================================
     팝업만 닫기
     감상 완료 처리하지 않음
  ======================================== */

  const closeEndingPopup = () => {
    setShowEndingPopup(false);
    setPopupDismissed(true);
  };

  /* ========================================
     미감상 엔딩 팝업 다시 열기
  ======================================== */

  const reopenEndingPopup = () => {
    setPopupDismissed(false);
    setShowEndingPopup(true);
  };

  /* ========================================
     주인공 엔딩 감상 완료
     현재 감상한 엔딩만 기록
  ======================================== */

  const returnToResult = () => {
    if (!currentEnding) {
      return;
    }

    const viewedId = currentEnding.id;

    /* 현재 엔딩만 감상 완료 저장 */

    try {
      const storageKey =
        `player-ending-viewed:${sessionId}:${viewedId}`;

      localStorage.setItem(
        storageKey,
        "1"
      );
    } catch {
      // 저장 제한 시에도 정상 복귀
    }

    /* 현재 화면의 감상 기록 갱신 */

    setViewedEndingIds((previous) => {
      if (previous.includes(viewedId)) {
        return previous;
      }

      return [
        ...previous,
        viewedId,
      ];
    });

    /* 아직 감상하지 않은 엔딩 확인 */

    const remainingEndings = unviewedEndings.filter(
      (ending) => ending.id !== viewedId
    );

    setEndingIndex(null);

    /* 남은 엔딩이 있다면 다시 팝업 표시 */

    if (remainingEndings.length > 0) {
      setPopupDismissed(false);
      setShowEndingPopup(true);
    } else {
      setPopupDismissed(true);
      setShowEndingPopup(false);
    }

    window.scrollTo(0, 0);
  };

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
            onClick={returnToResult}
            className={`${buttonStyle("yellow", "large")} w-full`}
          >
              결과 화면으로 돌아가기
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
      <>
        <Result
          result={data}
          clearedStageIds={
            progress.data?.clearedStageIds ?? NO_STAGES
          }
        />

        {/* 미감상 주인공 엔딩 다시 열기 */}

        {endingStorageReady &&
          popupDismissed &&
          !showEndingPopup &&
          unviewedEndings.length > 0 && (
            <div className="fixed bottom-6 left-1/2 z-40 w-full max-w-sm -translate-x-1/2 px-5">
              <button
                type="button"
                onClick={reopenEndingPopup}
                className={`${buttonStyle("yellow", "large")} w-full`}
              >
                미감상 엔딩 {unviewedEndings.length}개 확인하기
              </button>
            </div>
          )}

        {/* 주인공 엔딩 최초 해금 팝업 */}

        {showEndingPopup && unviewedEndings.length > 0 && (
          <GameDialog
            title="새로운 엔딩이 열렸습니다!"
            onClose={closeEndingPopup}
          >
            <div className="py-6 text-center">
              <p className="mb-3 text-sm font-black tracking-widest text-yellow-300">
                NEW ENDING
              </p>

              <p className="mb-6 text-lg font-black text-white">
                당신의 이야기가 새로운 결말을 맞이했습니다.
              </p>

              <div className="space-y-3">
                {unviewedEndings.map((ending) => (
                  <button
                    key={ending.id}
                    type="button"
                    onClick={() => openPlayerEnding(ending.id)}
                    className={`${buttonStyle("yellow", "large")} w-full`}
                  >
                    {unviewedEndings.length === 1
                      ? "엔딩 확인하기"
                      : `${ending.type} 확인하기`}
                  </button>
                ))}
              </div>
            </div>
          </GameDialog>
        )}
      </>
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
                스테이지 선택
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
}: {
  result: GameResultResponse;
  clearedStageIds: readonly StageId[];
}) {
  const router = useRouter();
  const [sharing, setSharing] = useState(false);

  const stage = getStageById(result.stageId)!;
  const isSuccess =
  result.endingType === "success"
  result.endingType === "hidden";
  const next = isSuccess ? nextOpponent(stage.id, clearedStageIds) : null;

  const retry = () => router.replace(`/play/${stage.id}`);

  return (
    <main className="bg-white text-game-black [--focus:var(--game-black)]">
      <SiteNav />

      <ResultHero result={result} stage={stage} />

      {/* 신규 엔딩 획득 */}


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
