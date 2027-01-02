"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";

import { buttonStyle } from "@/components/common/buttonStyle";
import GameDialog from "@/components/common/GameDialog";
import RecordError from "@/components/common/RecordError";
import { normalStages } from "@/data/stages";
import { ApiError, fetchApi } from "@/lib/client/api";
import { isUnlockedHere, rememberUnlock } from "@/lib/client/hiddenStage";
import { BROKEN_MESSAGE } from "@/lib/notices";

import type { ProgressResponse } from "@/lib/server/contracts";

/* ========================================
   최애뺏기! - 첫 화면에서 히든 보스 만나기

   누르면 내 기록을 보고, 열려 있으면 들어가고 잠겨 있으면 여는 방법을 알린다.
======================================== */

const HIDDEN_PATH = "/play/7";

/* 들여보내지 못한 까닭 */
type Refusal = { clearedCount: number } | { error: ApiError };

export default function HiddenBossButton() {
  const router = useRouter();

  const [isChecking, setIsChecking] = useState(false);
  const [isOpening, startOpening] = useTransition();
  const [refusal, setRefusal] = useState<Refusal | null>(null);

  const isBusy = isChecking || isOpening;

  /* 답을 기다리는 사이에 다른 화면으로 갔으면 그만둔다. 늦게 온 답이 그 화면에서 끌어내지 않게 한다. */
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  const open = () => startOpening(() => router.push(HIDDEN_PATH));

  const enter = async () => {
    if (isBusy) return;

    if (isUnlockedHere()) {
      open();

      return;
    }

    const controller = new AbortController();
    const { signal } = controller;

    request.current = controller;

    /* 팝업에서 다시 불러올 때는 팝업을 닫고, 새 결과로 다시 연다. */
    setRefusal(null);
    setIsChecking(true);

    try {
      const progress = await fetchApi<ProgressResponse>("/api/progress", signal);

      if (signal.aborted) return;

      if (progress.hiddenUnlocked) {
        /* 이미 만난 상대를 스테이지 선택에서 새로 열렸다고 알리지 않는다. */
        rememberUnlock();
        open();
      } else {
        setRefusal({ clearedCount: progress.normalClearedCount });
      }
    } catch (error) {
      if (signal.aborted) return;

      setRefusal({
        error:
          error instanceof ApiError
            ? error
            : new ApiError("UNKNOWN", BROKEN_MESSAGE),
      });
    } finally {
      setIsChecking(false);
    }
  };

  return (
    /* 팝업이 형제로 끼면 위아래 간격이 달라져 화면이 출렁이므로 한 칸으로 묶는다. */
    <div>
      {/* 확인하는 동안에도 disabled 로 바꾸지 않는다. 바꾸면 팝업을 닫았을 때
          키보드 위치가 이 버튼으로 돌아오지 못한다. */}
      <button
        type="button"
        onClick={enter}
        aria-disabled={isBusy}
        className={`${buttonStyle("yellow")} pixel-nav-button pixel-gold shrink-0 whitespace-nowrap`}
      >
        <Lock aria-hidden="true" size={17} strokeWidth={3} />
        {isOpening ? "여는 중..." : isChecking ? "확인 중..." : "히든 보스 만나기"}
      </button>

      {refusal && (
        <GameDialog
          title="HIDDEN BOSS"
          tone="paper"
          onClose={() => setRefusal(null)}
        >
          {"error" in refusal ? (
            <div className="mt-4">
              <RecordError error={refusal.error} onRetry={enter} />
            </div>
          ) : (
            <div className="mt-3 text-center">
              <Lock
                aria-hidden="true"
                size={56}
                strokeWidth={2.5}
                className="mx-auto"
              />

              <p className="mt-3 font-pixel text-xl font-bold leading-snug">
                마! 얼라한테는 아직 멀었다!
              </p>

              <p className="mt-2 text-base font-bold leading-relaxed">
                먼저{" "}
                <strong className="font-black text-game-rose">
                  {normalStages.length}명의 상대를 모두 설득
                </strong>
                하거나 <strong className="font-black text-game-rose">히든 미션</strong>
                을 찾아보세요! 지금까지 {refusal.clearedCount}명을 설득했습니다.
              </p>
            </div>
          )}

          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => setRefusal(null)}
              className={`${buttonStyle("white")} pixel-nav-button flex-1 whitespace-nowrap`}
            >
              닫기
            </button>

            <Link
              href="/stages"
              prefetch={false}
              className={`${buttonStyle("yellow")} pixel-nav-button is-active flex-1 whitespace-nowrap`}
            >
              스테이지 선택
            </Link>
          </div>
        </GameDialog>
      )}
    </div>
  );
}
