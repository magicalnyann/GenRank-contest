"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { useParams, useRouter } from "next/navigation";

import {
  ArrowLeft,
  SendHorizontal,
  Heart,
  MessageCircle,
  TriangleAlert,
  LoaderCircle,
  Swords,
  RefreshCw,
  Trophy,
} from "lucide-react";

import type { StageId } from "@/types/game";

import { getStageById } from "@/data/stages";

import {
  isMuted,
  playSound,
  useBgm,
  useMuted,
} from "@/lib/client/sound";

import { CHARACTER_NAMES } from "@/lib/game/labels";

import {
  useGameStore,
  getCharacterImagePath,
  getCharacterImagePaths,
  getVoicePath,
  isGameFinished,
} from "@/store/gameStore";

import {
  ChatLogButton,
  SoundButton,
} from "@/components/common/IconButtons";
import ChatLog from "@/components/game/ChatLog";
import {
  ClueToast,
  ClueTracker,
} from "@/components/game/ClueTracker";
import TabooAlert from "@/components/game/TabooAlert";
import TypedText from "@/components/game/TypedText";
import QuizModal from "@/components/modal/QuizModal";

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
     01. 로컬 UI 상태
  ======================================== */

  const [message, setMessage] = useState("");

  const [showQuitModal, setShowQuitModal] =
    useState(false);

  const [showChatLog, setShowChatLog] =
    useState(false);

  const [failedImage, setFailedImage] =
    useState<string | null>(null);

  const inputRef =
    useRef<HTMLInputElement>(null);

  const voiceRef =
    useRef<HTMLAudioElement | null>(null);

  const muted = useMuted();

  /* ========================================
     02. 게임 상태 연결
  ======================================== */

  const {
    sessionId,
    stageId: activeStageId,

    gameStatus,

    persuasion,
    persuasionChange,
    repeatedArgument,

    remainingTurns,
    maxTurns,

    npcMessage,
    emotion,
    conversationHistory,

    voice,
    voiceSequence,

    /* 역린 및 속사정 */

    triggeredTaboo,
    isNewDiscovery,
    clues,
    newClueId,

    isLoading,
    isRestoring,
    isSessionExpired,
    isExpirationWarning,

    error,
    pendingMessage,

    /* 퀴즈 상태 */

    quizPhase,
    quizSession,
    quizResult,
    quizBusy,
    quizError,

    /* 게임 실행 함수 */

    startGame,
    restoreSession,
    sendMessage,
    retryMessage,
    checkSession,
    quitGame,
    resetGame,
    clearError,
    clearTabooEvent,
    clearNewClue,

    /* 퀴즈 실행 함수 */

    startQuiz,
    submitQuizAnswer,
    finishQuiz,
  } = useGameStore();

  /* ========================================
     03. 현재 게임 상태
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

  const totalTurns = hasSession
    ? maxTurns
    : stage?.maxTurns ?? 0;

  const turnsLeft = hasSession
    ? remainingTurns
    : totalTurns;

  const newClue =
    clues.found.find(
      (clue) => clue.id === newClueId
    ) ?? null;

  /* ========================================
     04. 퀴즈 상태
  ======================================== */

  const isQuiz =
    hasSession &&
    gameStatus === "quiz" &&
    !isSessionExpired;

  const isQuizReady =
    isQuiz &&
    quizPhase === "ready";

  const isQuizPlaying =
    isQuiz &&
    quizPhase === "playing";

  const isQuizFinished =
    isQuiz &&
    quizPhase === "finished";

  const showQuizModal =
    (isQuizPlaying || isQuizFinished) &&
    quizSession !== null;

  /* ========================================
     05. 캐릭터 이미지
  ======================================== */

  const characterImage =
    getCharacterImagePath(
      stageId,
      hasSession ? emotion : "normal"
    );

  const defaultImage =
    getCharacterImagePath(stageId, "normal");

  const displayImage =
    failedImage === characterImage
      ? defaultImage
      : characterImage;

  /* 표정을 미리 받아 둔다.
     바뀌는 순간에 받으면 느린 연결에서 캐릭터가 잠깐 사라진다. */

  useEffect(() => {
    if (!hasSession) return;

    const images = getCharacterImagePaths(
      stageId
    ).map((path) => {
      const image = new window.Image();

      image.src = path;

      return image;
    });

    return () => {
      images.length = 0;
    };
  }, [hasSession, stageId]);

  /* ========================================
     06. 메시지 전송 가능 여부
  ======================================== */

  const canSend =
    isPlaying &&
    !isLoading &&
    !quizBusy &&
    !isSessionExpired &&
    !showQuitModal &&
    !pendingMessage &&
    message.trim().length > 0;

  /* ========================================
     07. 스테이지별 BGM
  ======================================== */

  useBgm(
    stage ? `/audio/bgm/st${stageId}bgm.mp3` : null,
    { volume: 0.3 }
  );

  /* ========================================
     08. 캐릭터 감정별 보이스
  ======================================== */

  useEffect(() => {
    if (
      !hasSession ||
      !voice ||
      !voiceSequence ||
      isSessionExpired
    ) {
      return;
    }

    const audio = new Audio(
      getVoicePath(stageId, voice)
    );

    audio.volume = 0.8;
    audio.preload = "auto";
    audio.muted = isMuted();

    voiceRef.current = audio;

    void audio.play().catch(() => {
      // 미등록 음성 또는 자동 재생 제한
      // 게임 진행에는 영향 없음
    });

    return () => {
      audio.pause();
      audio.currentTime = 0;

      voiceRef.current = null;
    };
  }, [
    stageId,
    voice,
    voiceSequence,
    hasSession,
    isSessionExpired,
  ]);

  /* 재생 중에 음소거를 바꿔도 바로 반영 */

  useEffect(() => {
    if (voiceRef.current) {
      voiceRef.current.muted = muted;
    }
  }, [muted]);

  /* 승패가 정해졌을 때의 효과음.
     특수 엔딩은 역린 발동 소리로 대신한다. */

  useEffect(() => {
    if (!hasSession) return;

    if (
      gameStatus === "success" ||
      gameStatus === "failure"
    ) {
      playSound(gameStatus);
    }
  }, [hasSession, gameStatus]);

  /* ========================================
     09. 세션 시간 확인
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
  }, [
    hasSession,
    isFinished,
    checkSession,
  ]);

  /* ========================================
     10. 게임 시작 및 세션 복구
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

      const restored =
        await restoreSession(stageId);

      if (cancelled || restored) return;

      const current =
        useGameStore.getState();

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
     11. 메시지 전송
  ======================================== */

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!canSend) return;

    const text = message.trim();

    setMessage("");

    await sendMessage(text);

    const current =
      useGameStore.getState();

    if (current.error) {
      setMessage(text);
    }

    if (current.gameStatus === "quiz") {
      inputRef.current?.blur();
    }
  };

  /* ========================================
     12. 퀴즈 시작
  ======================================== */

  const handleStartQuiz = async () => {
    if (
      !isQuizReady ||
      quizBusy ||
      isLoading ||
      isSessionExpired
    ) {
      return;
    }

    inputRef.current?.blur();

    await startQuiz();
  };

  /* ========================================
     13. 퀴즈 종료 및 대화 복귀
  ======================================== */

  const handleFinishQuiz = async () => {
    if (
      !isQuizFinished ||
      quizBusy ||
      isSessionExpired
    ) {
      return;
    }

    await finishQuiz();
  };

  /* ========================================
     14. 오류 재시도
  ======================================== */

  const handleRetry = async () => {
    if (isLoading || quizBusy) return;

    if (isQuizReady && quizError) {
      await startQuiz();
      return;
    }

    if (isQuizFinished && quizError) {
      await finishQuiz();
      return;
    }

    if (pendingMessage) {
      await retryMessage();

      if (!useGameStore.getState().error) {
        setMessage("");
      }

      return;
    }

    window.location.reload();
  };

  /* ========================================
     15. 뒤로가기
  ======================================== */

  const handleBack = () => {
    if (
      isLoading ||
      quizBusy ||
      showQuizModal
    ) {
      return;
    }

    if (hasSession && !isFinished) {
      setShowQuitModal(true);
      return;
    }

    if (isFinished) {
      resetGame();
    }

    router.push("/stages");
  };

  /* ========================================
     결과 화면으로 이동

     뒤로가기를 눌렀을 때 새 게임이 시작되지 않도록
     플레이 화면을 결과 화면으로 바꿔 놓는다.
  ======================================== */

  const handleShowResult = () => {
    if (!sessionId) return;

    router.replace(`/result/${sessionId}`);
  };

  /* ========================================
     16. 게임 포기
  ======================================== */

  const handleQuit = async () => {
    if (isLoading || quizBusy) return;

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
     17. 존재하지 않는 스테이지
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
     18. 게임 화면
  ======================================== */

  return (
    <main
      className={`
        relative mx-auto flex h-dvh
        w-full max-w-[540px]
        flex-col overflow-hidden
        bg-[#100B25]
        ${triggeredTaboo ? "animate-game-shake" : ""}
      `}
    >
      {/* ====================================
          역린 발동 및 속사정 발견 연출
      ==================================== */}

      <TabooAlert
        taboo={hasSession ? triggeredTaboo : null}
        isNew={isNewDiscovery}
        onClose={clearTabooEvent}
      />

      <ClueToast
        clue={
          hasSession && !triggeredTaboo
            ? newClue
            : null
        }
        onClose={clearNewClue}
      />

      {/* ====================================
          서버 연결 오류 토스트
      ==================================== */}

      {(error ||
        (quizError && !isQuizPlaying)) &&
        !isSessionExpired && (
          <div
            role="alert"
            className="
              fixed left-1/2 z-[350]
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
            <div className="flex min-w-0 items-center gap-2 pr-2">
              <TriangleAlert
                size={22}
                color="#FF4060"
                className="shrink-0"
              />

              <span className="min-w-0 text-sm font-bold text-white">
                {quizError
                  ? "퀴즈 연결 실패"
                  : pendingMessage
                    ? "메시지 전송 실패"
                    : "서버 연결 불가"}

                {/* 서버가 알려 준 이유 */}

                <span className="mt-0.5 block text-xs text-white/75">
                  {quizError ?? error}
                </span>
              </span>
            </div>

            <button
              type="button"
              disabled={isLoading || quizBusy}
              onClick={handleRetry}
              className="
                game-button flex shrink-0
                items-center gap-1
                rounded-lg border-2 border-black
                bg-[#00E5FF] px-3 py-2
                text-xs font-black text-black
                disabled:opacity-50
              "
            >
              <RefreshCw size={15} />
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
            `url("${stage.backgroundImage}")`,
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

      {failedImage !== displayImage && (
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
            key={displayImage}
            src={displayImage}
            alt={CHARACTER_NAMES[stageId]}
            draggable={false}
            onError={() =>
              setFailedImage(displayImage)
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
          relative z-20 shrink-0 px-4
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
            disabled={
              isLoading ||
              quizBusy ||
              showQuizModal
            }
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
            설득력 게이지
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

              {/* 대사가 부드러워도 점수가 그대로인 까닭을 알린다. */}

              {hasSession && repeatedArgument && (
                <span className="text-sm font-black text-white/85">
                  이미 한 이야기 +0
                </span>
              )}

              {hasSession &&
                persuasionChange !== 0 && (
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

        {/* 속사정, 지난 대화, 소리 */}

        <div className="mt-3 flex items-start justify-between px-1">
          {hasSession ? (
            <ClueTracker
              clues={clues}
              onOpen={clearNewClue}
            />
          ) : (
            <span />
          )}

          <div className="flex gap-2">
            {hasSession && (
              <ChatLogButton
                onClick={() => setShowChatLog(true)}
              />
            )}

            <SoundButton size="small" />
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
          relative z-20 shrink-0 px-3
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
            {CHARACTER_NAMES[stageId]}
          </span>
        </div>

        {/* 역린 발동 표시 */}

        {isQuizReady && (
          <div
            className="
              relative z-10 ml-2
              inline-flex items-center gap-1
              rounded-lg border-[3px]
              border-black bg-[#FF1744]
              px-3 py-1
              text-sm font-black text-white
              shadow-[0_3px_0_#100b19]
            "
          >
            <TriangleAlert size={16} />
            역린 발동!
          </div>
        )}

        {/* NPC 대화 내용 */}

        <div
          className={`
            min-h-[132px]
            rounded-2xl border-[3px]
            px-5 pb-4 pt-6
            shadow-[0_5px_0_#100b19]
            backdrop-blur-sm
            ${
              isQuizReady
                ? "border-[#FF4060] bg-[#260C35]/80"
                : "border-white bg-[#100B25]/60"
            }
          `}
        >
          <div aria-live="polite">

            {isLoading ? (
              <div
                role="status"
                aria-label={
                  isRestoring
                    ? "대화 불러오는 중"
                    : "응답 기다리는 중"
                }
                className="
                  flex min-h-20 flex-col
                  items-center justify-center gap-2
                  text-cyan-300
                "
              >
                {/* 대답을 기다리는 동안 방금 한 말을 보여 준다. */}

                {pendingMessage && (
                  <p
                    aria-hidden="true"
                    className="
                      line-clamp-2 break-words
                      text-center text-sm
                      font-bold text-white/85
                    "
                  >
                    나: {pendingMessage}
                  </p>
                )}

                <LoaderCircle
                  size={30}
                  className="shrink-0 animate-spin"
                />
              </div>
            ) : hasSession && npcMessage ? (
              <p
                data-dialogue
                className="
                  max-h-32 overflow-y-auto
                  whitespace-pre-wrap
                  break-words
                  text-base font-bold
                  leading-7 text-white
                "
              >
                <TypedText
                  key={voiceSequence}
                  text={npcMessage}
                />
              </p>
            ) : null}

          </div>
        </div>

        {/* ==================================
            퀴즈 도전하기 버튼
        ================================== */}

        {isQuizReady ? (
          <button
            type="button"
            onClick={handleStartQuiz}
            disabled={
              quizBusy ||
              isLoading ||
              isSessionExpired ||
              showQuitModal
            }
            className="
              game-button mt-3
              flex h-14 w-full
              items-center justify-center
              gap-3 rounded-xl
              border-4 border-white
              bg-gradient-to-r
              from-[#FF006A] to-[#A100FF]
              text-xl font-black text-white
              shadow-[0_5px_0_#100b19]
              outline-[3px] outline-black
              disabled:opacity-60
            "
          >
            {quizBusy ? (
              <LoaderCircle
                size={28}
                className="animate-spin"
              />
            ) : (
              <>
                <Swords
                  size={27}
                  strokeWidth={3}
                />
                도전하기
              </>
            )}
          </button>
        ) : isFinished ? (

          /* ==================================
             게임 종료 상태
          ================================== */

          <button
            type="button"
            onClick={handleShowResult}
            className="
              game-button mt-3
              flex h-14 w-full
              items-center justify-center gap-2
              rounded-xl
              border-4 border-black
              bg-[#FFDF00]
              text-xl font-black text-black
              shadow-[0_4px_0_#100b19]
            "
          >
            <Trophy size={24} strokeWidth={3} />
            결과 보기
          </button>

        ) : !isQuiz ? (

          /* ==================================
             플레이어 채팅 입력창
          ================================== */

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
                  !isPlaying ||
                  isLoading ||
                  isFinished ||
                  isSessionExpired ||
                  showQuitModal ||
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
        ) : null}
      </section>

      {/* ====================================
          역린 퀴즈 팝업
      ==================================== */}

      {showQuizModal &&
        quizSession &&
        !isSessionExpired && (
          <QuizModal
            key={quizSession.sessionId}
            session={quizSession}
            result={quizResult}
            onAnswer={submitQuizAnswer}
            onContinue={() => {
              void handleFinishQuiz();
            }}
          />
        )}

      {/* 퀴즈 종료 처리 중 스피너 */}

      {isQuizFinished && quizBusy && (
        <div
          role="status"
          aria-label="게임 복귀 중"
          className="
            fixed inset-0 z-[300]
            flex items-center justify-center
            bg-black/40 backdrop-blur-sm
          "
        >
          <LoaderCircle
            size={48}
            strokeWidth={3}
            className="animate-spin text-[#00FFD5]"
          />
        </div>
      )}

      {/* ====================================
          지난 대화
      ==================================== */}

      {showChatLog && hasSession && (
        <ChatLog
          messages={conversationHistory}
          npcName={CHARACTER_NAMES[stageId]}
          onClose={() => setShowChatLog(false)}
        />
      )}

      {/* ====================================
          게임 포기 확인 팝업
      ==================================== */}

      {showQuitModal && !isSessionExpired && (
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
            fixed inset-0 z-[400]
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