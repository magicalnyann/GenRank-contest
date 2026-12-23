"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import type { StageId } from "@/types/game";

const characterNames: Record<number, string> = {
  1: "이 과장",
  2: "정 사원",
  3: "최 대리",
  4: "명품녀",
  5: "음침녀",
  6: "박 차장",
  7: "김 부장",
};


import { useParams, useRouter } from "next/navigation";

import {
  ArrowLeft,
  SendHorizontal,
  Heart,
  MessageCircle,
  TriangleAlert,
  LoaderCircle,
} from "lucide-react";

import { getStageById } from "@/data/stages";

import {
  useGameStore,
  getCharacterImagePath,
  isGameFinished,
} from "@/store/gameStore";


/* ========================================
   최애뺏기! 게임 플레이 화면
   src/app/play/[id]/page.tsx
======================================== */

export default function PlayPage() {
  const params = useParams<{ id: string }>();

  const router = useRouter();

  const stageId = Number(params.id) as StageId;

  const stage = getStageById(stageId);

  /* ========================================
     로컬 UI 상태
  ======================================== */

  const [message, setMessage] = useState("");

  const [showQuitModal, setShowQuitModal] =
    useState(false);

  const [failedImage, setFailedImage] =
    useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

    /* ========================================
     스테이지별 BGM 자동 재생
  ======================================== */

  useEffect(() => {
    if (!stage) return;

    const audio = new Audio(
      `/audio/bgm/st${stageId}bgm.mp3`
    );

    audio.loop = true;
    audio.volume = 0.3;
    audio.preload = "auto";

    let disposed = false;

    const removeListeners = () => {
      window.removeEventListener("click", playBGM);
      window.removeEventListener("touchend", playBGM);
      window.removeEventListener("keydown", playBGM);
    };

    const playBGM = async () => {
      if (disposed || !audio.paused) return;

      try {
        await audio.play();

        removeListeners();
      } catch {
        // 브라우저 자동 재생 제한 시
        // 사용자 입력 후 다시 재생
      }
    };

    const handleError = () => {
      removeListeners();

      console.warn(
        `STAGE ${stageId} BGM 파일을 확인하세요.`
      );
    };

    audio.addEventListener("error", handleError);

    window.addEventListener("click", playBGM);
    window.addEventListener("touchend", playBGM);
    window.addEventListener("keydown", playBGM);

    void playBGM();

    return () => {
      disposed = true;

      removeListeners();

      audio.removeEventListener("error", handleError);

      audio.pause();
      audio.currentTime = 0;
      audio.removeAttribute("src");
      audio.load();
    };
  }, [stageId, stage]);

  /* ========================================
     게임 상태 연결
  ======================================== */

  const {
    sessionId,
    stageId: activeStageId,
    gameStatus,
    persuasion,
    persuasionChange,
    remainingTurns,
    maxTurns,
    npcMessage,
    emotion,
    isLoading,
    isRestoring,
    isSessionExpired,
    isExpirationWarning,
    error,
    pendingMessage,

    startGame,
    restoreSession,
    sendMessage,
    retryMessage,
    checkSession,
    quitGame,
    resetGame,
    clearError,
  } = useGameStore();

  /* ========================================
     현재 스테이지 상태
  ======================================== */

  const hasSession =
    Boolean(sessionId) &&
    activeStageId === stageId;

  const isPlaying =
    hasSession &&
    gameStatus === "playing";

  const isFinished =
    hasSession &&
    isGameFinished(gameStatus);

  const currentPersuasion =
    hasSession ? persuasion : 0;

  const totalTurns =
    hasSession
      ? maxTurns
      : stage?.maxTurns ?? 0;

  const turnsLeft =
    hasSession
      ? remainingTurns
      : totalTurns;

  const characterImage = getCharacterImagePath(
    stageId,
    hasSession ? emotion : "normal"
  );

  const canSend =
    isPlaying &&
    !isLoading &&
    !isSessionExpired &&
    !showQuitModal &&
    !pendingMessage &&
    message.trim().length > 0;

  /* ========================================
     세션 시간 확인
  ======================================== */

  useEffect(() => {
    if (!hasSession || isFinished) return;

    checkSession();

    const timer = window.setInterval(() => {
      checkSession();
    }, 1000);

    const handleVisibility = () => {
      if (!document.hidden) {
        checkSession();
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    return () => {
      window.clearInterval(timer);

      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, [hasSession, isFinished, checkSession]);

   /* ========================================
     게임 진입 시 자동 시작 및 세션 복구
  ======================================== */

  useEffect(() => {
    if (!stage) return;

    let cancelled = false;

    const initializeGame = async () => {
      const state = useGameStore.getState();

      if (state.isLoading) return;

      if (
        state.sessionId &&
        state.stageId === stageId &&
        state.gameStatus !== "idle" &&
        !state.isSessionExpired
      ) {
        return;
      }

      clearError();

      const restored = await restoreSession(stageId);

      if (cancelled || restored) return;

      const current = useGameStore.getState();

      if (
        current.error ||
        current.isSessionExpired
      ) {
        return;
      }

      await startGame(stageId);
    };

    const timer = window.setTimeout(() => {
      void initializeGame();
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    stage,
    stageId,
    clearError,
    restoreSession,
    startGame,
  ]);

  /* ========================================
     메시지 전송
  ======================================== */

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!canSend) return;

    const text = message.trim();

    setMessage("");

    await sendMessage(text);

    const current = useGameStore.getState();

    if (current.error) {
      setMessage(text);
    }
  };

  /* ========================================
     뒤로가기
  ======================================== */

  const handleBack = () => {
    if (isLoading) return;

    if (hasSession && !isFinished) {
      setShowQuitModal(true);
      return;
    }

    router.push("/stages");
  };

  /* ========================================
     게임 포기
  ======================================== */

  const handleQuit = async () => {
    if (isLoading) return;

    if (hasSession) {
      await quitGame();

      if (useGameStore.getState().error) {
        setShowQuitModal(false);
        return;
      }
    }

    resetGame();

    router.push("/stages");
  };

  /* ========================================
     존재하지 않는 스테이지
  ======================================== */

  if (!stage) {
    return (
      <main
        className="
          flex min-h-dvh flex-col
          items-center justify-center
          gap-5 bg-[#100B25] text-white
        "
      >
        <p className="text-xl font-black">
          존재하지 않는 스테이지입니다.
        </p>

        <button
          type="button"
          onClick={() => router.push("/stages")}
          className="
            game-button rounded-xl
            bg-cyan-400 px-6 py-3
            font-black text-black
          "
        >
          스테이지 선택
        </button>
      </main>
    );
  }
    /* ========================================
     게임 화면
  ======================================== */

  return (
    <main
      className="
        relative mx-auto flex h-dvh
        w-full max-w-[540px]
        flex-col overflow-hidden
        bg-[#100B25]
      "
    >
      {/* 서버 연결 오류 토스트 */}

      {error && !isSessionExpired && (
        <div
          role="alert"
          className="
            fixed left-1/2 z-[150]
            flex w-[90%] max-w-[400px]
            -translate-x-1/2
            items-center justify-between
            rounded-xl border-2 border-red-400
            bg-[#100B25]/95
            px-4 py-3
            shadow-lg backdrop-blur-md
          "
          style={{
            top: "max(16px, env(safe-area-inset-top))",
          }}
        >
          <div className="flex items-center gap-2">
            <TriangleAlert size={22} color="#FF4060" />

            <span className="text-sm font-bold text-white">
              서버 연결 불가
            </span>
          </div>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="
              game-button rounded-lg
              border-2 border-black
              bg-[#00E5FF] px-3 py-2
              text-xs font-black text-black
            "
          >
            다시 연결
          </button>
        </div>
      )}

      {/* ====================================
          스테이지 배경
      ==================================== */}


      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            `url("/images/backgrounds/stage${stageId}backgraund.png")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      />

      {/* 상단 그라데이션 */}

      <div
        className="
          pointer-events-none
          absolute inset-x-0 top-0 z-10
          h-48 bg-gradient-to-b
          from-black/75 to-transparent
        "
      />

      {/* 하단 그라데이션 */}

      <div
        className="
          pointer-events-none
          absolute inset-x-0 bottom-0
          h-64 bg-gradient-to-t
          from-black/65 to-transparent
        "
      />

      {/* ====================================
          캐릭터 일러스트
      ==================================== */}

      {failedImage !== characterImage && (
        <div
          className="
            pointer-events-none
            absolute inset-x-0 bottom-0
            flex h-[87%]
            items-end justify-center
          "
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={characterImage}
            src={characterImage}
            alt={stage.title}
            draggable={false}
            onError={() =>
              setFailedImage(characterImage)
            }
            className="
              h-full w-full
              object-contain object-bottom
              select-none
            "
          />
        </div>
      )}

      {/* ====================================
          상단 HUD
      ==================================== */}

      <header
        className="
          relative z-20 shrink-0
          px-4
        "
        style={{
          paddingTop:
            "max(14px, env(safe-area-inset-top))",
        }}
      >
        <div className="flex items-center gap-3">

          {/* 뒤로가기 */}

          <button
            type="button"
            aria-label="뒤로가기"
            onClick={handleBack}
            disabled={isLoading}
            className="
              game-button
              flex h-12 w-12 shrink-0
              items-center justify-center
              rounded-xl
              border-4 border-black
              bg-[#00E5FF]
              shadow-[0_4px_0_#100b19]
              disabled:opacity-50
            "
          >
            <ArrowLeft
              size={27}
              strokeWidth={4}
              color="#100b19"
            />
          </button>

          {/* 미션 제목 */}

          <div className="min-w-0 flex-1">
            <p
              className="
                text-sm font-black italic
                tracking-wider text-yellow-300
              "
            >
              {stage.isHidden
                ? "HIDDEN STAGE"
                : `STAGE ${String(stageId).padStart(2, "0")}`}
            </p>

            <h1
              className="
                truncate text-lg
                font-black text-white
                drop-shadow-lg
              "
            >
              {stage.title}
            </h1>
          </div>

          {/* 남은 대화 횟수 */}

          <div
            className="
              flex shrink-0 items-center gap-2
              rounded-xl border-[3px]
              border-white bg-[#100B25]/95
              px-3 py-2
              shadow-[0_4px_0_#100b19]
            "
          >
            <MessageCircle
              size={20}
              strokeWidth={3}
              color="#00E5FF"
            />

            <span
              className={`
                text-lg font-black
                ${
                  turnsLeft <= 1
                    ? "text-red-400"
                    : "text-white"
                }
              `}
            >
              {turnsLeft}
            </span>

            <span className="text-sm font-bold text-white/60">
              / {totalTurns}
            </span>
          </div>
        </div>

        {/* ==================================
            설득 게이지
        ================================== */}

        <div
            className="
            mt-4 px-1
            drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]
            "
        >
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Heart
                size={20}
                fill="#FF176B"
                color="#FF176B"
              />

              <span className="text-sm font-black text-white">
                설득력
              </span>
            </div>

            <div className="flex items-center gap-2">
              {hasSession && persuasionChange !== 0 && (
                <span
                  className={`
                    text-sm font-black
                    ${
                      persuasionChange > 0
                        ? "text-emerald-300"
                        : "text-red-400"
                    }
                  `}
                >
                  {persuasionChange > 0 ? "+" : ""}
                  {persuasionChange}
                </span>
              )}

              <span className="text-sm font-black text-yellow-300">
                {currentPersuasion}%
              </span>
            </div>
          </div>

          <div
            role="progressbar"
            aria-label="설득력"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={currentPersuasion}
            className="
              h-4 overflow-hidden
              rounded-md border-2
              border-black bg-[#332A50]
            "
          >
            <div
              className="
                h-full rounded-sm
                bg-gradient-to-r
                from-[#FF006A] to-[#FF6DA7]
                transition-all duration-500
              "
              style={{
                width: `${Math.max(
                  0,
                  Math.min(100, currentPersuasion)
                )}%`,
              }}
            />
          </div>
        </div>

        {/* 세션 만료 경고 */}

        {isExpirationWarning && hasSession && (
          <div
            className="
              mt-3 flex items-center
              justify-center gap-2
              rounded-lg bg-yellow-300
              px-3 py-2
              text-xs font-black text-black
            "
          >
            <TriangleAlert size={16} />
            세션이 5분 이내에 만료됩니다.
          </div>
        )}
      </header>

      {/* 중앙 캐릭터 노출 영역 */}

      <div className="min-h-0 flex-1" />

      {/* ====================================
          하단 미연시 대화창
      ==================================== */}

      <section
        className="
          relative z-20 shrink-0
          px-3
        "
        style={{
          paddingBottom:
            "max(14px, env(safe-area-inset-bottom))",
        }}
      >
        {/* NPC 이름표 */}

        <div
          className="
            relative z-10
            ml-4 inline-block
            -mb-3 rounded-lg
            border-[3px] border-black
            bg-[#FFDF00]
            px-5 py-1
            shadow-[0_3px_0_#100b19]
          "
        >
          <span className="text-sm font-black text-black">
            {characterNames[stageId]}
          </span>
        </div>

     {/* NPC 대화 내용 */}

        <div
          className="
            min-h-[132px]
            rounded-2xl
            border-[3px] border-white
            bg-[#100B25]/60
            px-5 pb-4 pt-6
            shadow-[0_5px_0_#100b19]
            backdrop-blur-sm
          "
        >
          <div aria-live="polite">

            {isLoading ? (
              <div
                className="
                  flex items-center gap-3
                  text-cyan-300
                "
              >
                <LoaderCircle
                  size={22}
                  className="animate-spin"
                />

                <span className="font-bold">
                  {isRestoring
                    ? "대화 불러오는 중..."
                    : hasSession
                      ? "생각하는 중..."
                      : "상대방을 기다리는 중..."}
                </span>
              </div>
            ) : hasSession && npcMessage ? (
              <p
                className="
                  max-h-32 overflow-y-auto
                  whitespace-pre-wrap
                  break-words
                  text-base font-bold
                  leading-7 text-white
                "
              >
                {npcMessage}
              </p>
            ) : (
              <p
                className="
                  text-base font-bold
                  text-white/60
                "
              >
                {error
                  ? "대화를 시작하지 못했습니다."
                  : "상대방을 기다리는 중..."}
              </p>
            )}

          </div>
        </div>

        {/* ==================================
            플레이어 채팅 입력창
        ================================== */}

        <form
          onSubmit={handleSubmit}
          className="mt-3 flex items-center gap-2"
        >
          <div
            className="
              flex h-14 min-w-0 flex-1
              items-center
              rounded-xl border-[3px]
              border-black bg-white
              shadow-[0_4px_0_#100b19]
            "
          >
            <input
              ref={inputRef}
              type="text"
              value={message}
              maxLength={500}
              autoComplete="off"
              enterKeyHint="send"
              placeholder="설득할 내용을 입력하세요..."
              disabled={
                isLoading ||
                isFinished ||
                isSessionExpired ||
                Boolean(pendingMessage)
              }
              onChange={(event) =>
                setMessage(event.target.value)
              }
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                }
              }}
              className="
                h-full min-w-0 flex-1
                bg-transparent px-3
                text-base font-bold
                text-black outline-none
                placeholder:text-gray-400
              "
            />
          </div>

          {/* 전송 버튼 */}

          <button
            type="submit"
            aria-label="메시지 전송"
            disabled={!canSend}
            className="
              game-button
              flex h-14 w-14 shrink-0
              items-center justify-center
              rounded-xl
              border-[3px] border-black
              bg-[#00E5FF]
              shadow-[0_4px_0_#100b19]
              disabled:opacity-50
            "
          >
            <SendHorizontal
              size={25}
              strokeWidth={3}
              color="#100B25"
            />
          </button>
        </form>
        </section>

      {/* ====================================
          게임 포기 확인 팝업
      ==================================== */}

      {showQuitModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="
            fixed inset-0 z-[100]
            flex items-center justify-center
            bg-black/70 p-6
            backdrop-blur-sm
          "
        >
          <div
            className="
              w-full max-w-sm
              rounded-2xl
              border-4 border-white
              bg-[#100B25]/95
              p-6 text-center
            "
          >
            <h2 className="text-xl font-black text-yellow-300">
              게임을 포기하시겠습니까?
            </h2>

            <p className="mt-3 text-sm text-white/80">
              현재 진행 중인 설득 기록이 초기화됩니다.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                disabled={isLoading}
                onClick={() =>
                  setShowQuitModal(false)
                }
                className="
                  game-button flex-1
                  rounded-xl bg-cyan-400
                  py-3 font-black text-black
                "
              >
                계속하기
              </button>

              <button
                type="button"
                disabled={isLoading}
                onClick={handleQuit}
                className="
                  game-button flex-1
                  rounded-xl bg-red-500
                  py-3 font-black text-white
                "
              >
                포기하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================
          세션 만료 팝업
      ==================================== */}

      {isSessionExpired && (
        <div
          role="dialog"
          aria-modal="true"
          className="
            fixed inset-0 z-[110]
            flex items-center justify-center
            bg-black/75 p-6
            backdrop-blur-sm
          "
        >
          <div
            className="
              w-full max-w-sm
              rounded-2xl
              border-4 border-yellow-300
              bg-[#100B25]
              p-6 text-center
            "
          >
            <h2 className="text-xl font-black text-yellow-300">
              세션 만료
            </h2>

            <p className="mt-4 text-sm text-white">
              게임 세션이 만료되었습니다.
            </p>

            <button
              type="button"
              onClick={() => {
                resetGame();
                router.push("/stages");
              }}
              className="
                game-button mt-6 w-full
                rounded-xl bg-cyan-400
                py-3 font-black text-black
              "
            >
              스테이지 선택
            </button>
          </div>
        </div>
      )}
    </main>
  );
}