"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, LoaderCircle, RotateCcw, Share2 } from "lucide-react";

import { buttonStyle } from "@/components/common/buttonStyle";
import SiteNav from "@/components/common/SiteNav";
import {
  PlayerEndingNotice,
  PlayerEndingScene,
  usePlayerEndings,
} from "@/components/result/PlayerEndings";
import {
  Breakdown,
  Findings,
  LastScene,
  MoreLinks,
  Reasons,
  RetryTips,
} from "@/components/result/ResultDetails";
import ResultHero from "@/components/result/ResultHero";
import SendToFriend from "@/components/result/SendToFriend";
import ShareDialog from "@/components/result/ShareDialog";
import { getStageById } from "@/data/stages";
import { useApi } from "@/lib/client/api";
import { playSound, useBgm } from "@/lib/client/sound";
import { CHARACTER_NAMES } from "@/lib/game/labels";
import { isWin, nextOpponent } from "@/lib/game/resultStory";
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

  /* 없는 판이거나 다른 사람의 판. 다시 불러와도 같다. */
  const isMissing = error?.code === "INVALID_SESSION";

  if (data && !progress.isLoading) {
    return (
      <Result
        key={data.sessionId}
        result={data}
        clearedStageIds={progress.data?.clearedStageIds ?? NO_STAGES}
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
  const isSuccess = isWin(result.endingType);
  const next = isSuccess ? nextOpponent(stage.id, clearedStageIds) : null;

  const { ending } = result;
  const player = usePlayerEndings(result.sessionId, result.playerEndings);

  /* 주인공 엔딩을 보는 동안에는 그 엔딩의 노래를 되풀이한다. */
  useBgm(player.watching?.bgmPath ?? ending.bgmPath, {
    volume: 0.45,
    loop: player.watching !== null,
  });

  useEffect(() => {
    if (!ending.isNew) return;

    /* 결과 음악이 시작된 뒤에 들리도록 조금 늦춘다. */
    const timer = window.setTimeout(() => playSound("unlock"), 700);

    return () => {
      window.clearTimeout(timer);
    };
  }, [ending.isNew]);

  const retry = () => router.replace(`/play/${stage.id}`);

  if (player.watching) {
    return (
      <PlayerEndingScene
        ending={player.watching}
        onBack={player.finishWatching}
      />
    );
  }

  return (
    <main className="bg-white text-game-black [--focus:var(--game-black)]">
      <SiteNav />

      <ResultHero result={result} stage={stage} />
      <LastScene result={result} stage={stage} />

      <Reasons result={result} stage={stage} />
      <RetryTips result={result} />
      <SendToFriend result={result} stage={stage} />
      <Breakdown result={result} stage={stage} />
      <Findings result={result} />
      <MoreLinks result={result} stage={stage} />

      <div className="h-10" />

      {/* ====================================
          다음에 할 일
      ==================================== */}

      <footer className="sticky bottom-0 z-20 border-t-4 border-game-black bg-game-navy px-3 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 [--focus:var(--game-mint)]">
        {player.hasReminder && (
          <button
            type="button"
            onClick={player.openNotice}
            className={`${buttonStyle("white")} mx-auto mb-3 !flex w-full max-w-3xl`}
          >
            <Award aria-hidden="true" size={20} strokeWidth={3} />
            미감상 엔딩 {player.unviewed.length}개 확인하기
          </button>
        )}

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

      {player.noticeOpen && (
        <PlayerEndingNotice
          unviewed={player.unviewed}
          onWatch={player.watch}
          onClose={player.closeNotice}
        />
      )}
    </main>
  );
}
