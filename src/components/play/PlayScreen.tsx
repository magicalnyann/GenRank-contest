"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  LoaderCircle,
  RefreshCw,
  SendHorizontal,
  Swords,
  TriangleAlert,
  Trophy,
  X,
} from "lucide-react";

import { buttonStyle } from "@/components/common/buttonStyle";
import GameDialog from "@/components/common/GameDialog";
import { ChatLogButton, SoundButton } from "@/components/common/IconButtons";
import SpeechBubble from "@/components/duel/SpeechBubble";
import ChatLog from "@/components/game/ChatLog";
import { ClueToast, ClueTracker } from "@/components/game/ClueTracker";
import TabooAlert from "@/components/game/TabooAlert";
import TypedText from "@/components/game/TypedText";
import QuizModal from "@/components/modal/QuizModal";
import { assetUrl } from "@/lib/assetUrl";
import { playSound, preloadSounds, useBgm } from "@/lib/client/sound";
import { useVoice } from "@/lib/client/voice";
import {
  getCharacterImagePath,
  getCharacterImagePaths,
  getVoicePath,
} from "@/lib/game/characterFiles";
import { CHARACTER_NAMES } from "@/lib/game/labels";
import { testimonyLine } from "@/lib/game/testimony";
import { withJosa } from "@/lib/korean";
import {
  isGameFinished,
  takeFirstMessage,
  useGameStore,
} from "@/store/gameStore";

import AllyBar from "./AllyBar";
import AllySheet from "./AllySheet";
import DuelHud from "./DuelHud";
import GainTag from "./GainTag";
import WaitingLine from "./WaitingLine";

import type { OpeningLine } from "@/lib/game/opening";
import type { Matchup } from "@/lib/genrank/matchup";
import type { Stage } from "@/types/game";

/* ========================================
   최애뺏기! - 게임 플레이 화면

   첫 대사, 이번 주 순위, AI 지원군은 서버가 미리 그려 둔다(preview).
   그래서 열자마자 읽고 말을 걸 수 있다.
   게임 세션은 입력창을 누르거나 첫마디를 보낼 때 만든다.
======================================== */

export interface PlayPreview {
  matchup: Matchup | null;
  opening: OpeningLine;
  persuasion: number;
  clueCount: number;
  starters: [string, string];
}

interface Outgoing {
  text: string;
  allyId: string | null;
}

/* 지원군이 필요하다고 알리기 시작하는 설득력 */
const PROOF_HINT_FROM = 75;

const EXPIRED_NOTICE =
  "지난 판은 60분이 지나 끝났습니다. 새 판으로 시작합니다.";

/* 방금 한 말로 설득력이 오르내린 소리.
   역린, 퀴즈, 승패는 저마다 소리가 따로 있다. */
function playChange() {
  const { error, gameStatus, triggeredTaboo, persuasionChange } =
    useGameStore.getState();

  if (error || gameStatus !== "playing" || triggeredTaboo) return;

  if (persuasionChange !== 0) playSound(persuasionChange > 0 ? "up" : "down");
}

export default function PlayScreen({
  stage,
  preview,
}: {
  stage: Stage;
  preview: PlayPreview;
}) {
  const router = useRouter();
  const game = useGameStore();

  const {
    ensureSession,
    restoreSession,
    sendMessage,
    retryMessage,
    checkSession,
    quitGame,
    resetGame,
    clearError,
    clearTabooEvent,
    clearNewClue,
    startQuiz,
    submitQuizAnswer,
    finishQuiz,
  } = game;

  const stageId = stage.id;
  const npcName = CHARACTER_NAMES[stageId];

  /* ========================================
     화면이 스스로 갖는 상태
  ======================================== */

  const [message, setMessage] = useState("");
  const [attachedId, setAttachedId] = useState<string | null>(null);
  const [openAllyId, setOpenAllyId] = useState<string | null>(null);

  /* 보내는 중인 말. 게임을 만드는 동안에도 보여 준다. */
  const [outgoing, setOutgoing] = useState<Outgoing | null>(null);

  const [notice, setNotice] = useState<string | null>(null);
  const [isQuitOpen, setIsQuitOpen] = useState(false);
  const [isLogOpen, setIsLogOpen] = useState(false);
  const [failedImage, setFailedImage] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const sendingRef = useRef(false);

  /* ========================================
     지금 보여 줄 값. 게임을 만들기 전에는 미리 그린 값을 쓴다.
  ======================================== */

  const hasSession =
    game.sessionId !== null &&
    game.stageId === stageId &&
    game.gameStatus !== "idle" &&
    game.gameStatus !== "expired";

  const view = hasSession
    ? {
        matchup: game.matchup,
        persuasion: game.persuasion,
        line: game.npcMessage,
        emotion: game.emotion,
        voice: game.voice,
        turn: game.currentTurn,
        turnsLeft: game.remainingTurns,
        totalTurns: game.maxTurns,
        clues: game.clues,
        usedAllies: game.usedAllies,
        proofLimit: game.proofLimit,
      }
    : {
        matchup: preview.matchup,
        persuasion: preview.persuasion,
        line: preview.opening.message,
        emotion: preview.opening.emotion,
        voice: preview.opening.voice,
        turn: 0,
        turnsLeft: stage.maxTurns,
        totalTurns: stage.maxTurns,
        clues: { total: preview.clueCount, found: [] },
        usedAllies: [],
        proofLimit: preview.matchup?.proofLimit ?? null,
      };

  const { matchup } = view;

  const isPlaying = !hasSession || game.gameStatus === "playing";
  const isFinished = hasSession && isGameFinished(game.gameStatus);

  const isQuiz =
    hasSession && game.gameStatus === "quiz" && !game.isSessionExpired;

  const isQuizReady = isQuiz && game.quizPhase === "ready";
  const isQuizFinished = isQuiz && game.quizPhase === "finished";

  const showQuiz =
    isQuiz &&
    (game.quizPhase === "playing" || game.quizPhase === "finished") &&
    game.quizSession !== null;

  /* 상대의 대답이나 지난 대화를 기다리는 중 */
  const isWaiting =
    outgoing !== null || (game.isLoading && !game.isStarting);

  const waitingText = outgoing?.text ?? game.pendingMessage;
  const waitingAllyId = outgoing?.allyId ?? game.pendingAllyId;

  const canType = isPlaying && !isWaiting && !game.pendingMessage;

  const allyOf = (modelId: string | null) =>
    matchup?.allies.find((ally) => ally.modelId === modelId) ?? null;

  const attached = allyOf(attachedId);
  const canSend = canType && (message.trim().length > 0 || attached !== null);

  /* 방금 부른 지원군 */
  const calledAlly = allyOf(
    view.usedAllies.find((item) => item.turn === view.turn)?.modelId ?? null
  );

  const needsProof =
    view.proofLimit !== null && view.persuasion >= PROOF_HINT_FROM;

  /* 대사가 바뀌면 글자와 목소리를 새로 낸다. 미리 그린 첫 대사와
     게임을 만든 뒤의 첫 대사는 같은 말이므로 다시 내지 않는다. */
  const lineKey = `${view.turn} ${view.line}`;

  const newClue =
    game.clues.found.find((clue) => clue.id === game.newClueId) ?? null;

  /* ========================================
     소리
  ======================================== */

  useBgm(isQuiz ? "/audio/bgm/quiz.mp3" : `/audio/bgm/st${stageId}bgm.mp3`, {
    volume: 0.3,
  });

  useVoice(
    view.voice && !game.isSessionExpired && !game.isRestoring
      ? getVoicePath(stageId, view.voice)
      : null,
    lineKey
  );

  useEffect(() => {
    if (hasSession) preloadSounds(["up", "down", "taboo"]);
  }, [hasSession]);

  useEffect(() => {
    if (isQuiz) preloadSounds(["quizWon", "quizLost"]);
  }, [isQuiz]);

  /* 승패가 정해졌을 때. 특수 엔딩은 역린 발동 소리로 대신한다. */
  useEffect(() => {
    if (!hasSession) return;

    if (game.gameStatus === "success" || game.gameStatus === "failure") {
      playSound(game.gameStatus);
    }
  }, [hasSession, game.gameStatus]);

  /* ========================================
     표정을 미리 받아 둔다. 바뀌는 순간에 받으면
     느린 연결에서 캐릭터가 잠깐 사라진다.
  ======================================== */

  useEffect(() => {
    if (!hasSession) return;

    const images = getCharacterImagePaths(stageId).map((path) => {
      const image = new window.Image();

      image.src = assetUrl(path);

      return image;
    });

    return () => {
      images.length = 0;
    };
  }, [hasSession, stageId]);

  /* ========================================
     세션 시간 확인
  ======================================== */

  useEffect(() => {
    if (!hasSession || isFinished) return;

    checkSession();

    const timer = window.setInterval(checkSession, 1000);

    const handleVisibility = () => {
      if (!document.hidden) checkSession();
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [hasSession, isFinished, checkSession]);

  /* ========================================
     말하기
  ======================================== */

  const say = async (text: string, allyId: string | null) => {
    if (sendingRef.current) return;

    sendingRef.current = true;

    setMessage("");
    setAttachedId(null);
    setNotice(null);
    setOutgoing({ text, allyId });

    if (await ensureSession(stageId)) {
      await sendMessage(text, allyId);
      playChange();
    }

    const { error, gameStatus } = useGameStore.getState();

    /* 보내지 못한 말은 입력창에 돌려준다. */
    if (error) {
      setMessage(text);
      setAttachedId(allyId);
    }

    if (gameStatus === "quiz") inputRef.current?.blur();

    setOutgoing(null);
    sendingRef.current = false;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!canSend) return;

    const text = message.trim();

    void say(
      text ||
        testimonyLine(attached!, matchup?.target.label ?? stage.targetBrand),
      attached?.modelId ?? null
    );
  };

  const handleRetry = async () => {
    if (game.isLoading || game.quizBusy) return;

    if (game.quizError) {
      if (isQuizReady) await startQuiz();
      if (isQuizFinished) await finishQuiz();

      return;
    }

    if (game.pendingMessage) {
      await retryMessage();
      playChange();

      if (!useGameStore.getState().error) {
        setMessage("");
        setAttachedId(null);
      }

      return;
    }

    clearError();

    if (message.trim()) void say(message.trim(), attachedId);
    else void ensureSession(stageId);
  };

  /* ========================================
     화면을 열 때: 하던 게임을 잇고, 첫 화면에서 쓴 말이 있으면 보낸다.
  ======================================== */

  const openRef = useRef(async () => {});

  useEffect(() => {
    openRef.current = async () => {
      const first = takeFirstMessage(stageId);

      if (first && isFinished) resetGame();

      if (!hasSession && !game.isLoading) {
        clearError();
        await restoreSession(stageId);

        if (useGameStore.getState().isSessionExpired) {
          resetGame();
          setNotice(EXPIRED_NOTICE);
        }
      }

      if (first) {
        await say(first, null);

        return;
      }

      /* 첫 화면의 자바스크립트가 준비되기 전에 보낸 말은 주소에 실려 온다.
         남이 만든 링크로 말이 대신 나가지 않게, 채워 넣기만 한다. */
      const url = new URL(window.location.href);
      const said = url.searchParams.getAll("say").filter(Boolean).at(-1);

      if (url.searchParams.has("say")) {
        if (said) setMessage(said.slice(0, 500));

        url.searchParams.delete("say");
        window.history.replaceState(window.history.state, "", url);
      }
    };
  });

  useEffect(() => {
    const timer = window.setTimeout(() => void openRef.current(), 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [stageId]);

  /* ========================================
     나가기
  ======================================== */

  const handleBack = () => {
    /* 아직 한마디도 하지 않은 판은 묻지 않고 나간다. */
    if (hasSession && !isFinished && view.turn > 0) {
      setIsQuitOpen(true);

      return;
    }

    if (isFinished) resetGame();

    router.push("/stages");
  };

  const handleQuit = async () => {
    await quitGame();

    if (useGameStore.getState().error) {
      setIsQuitOpen(false);

      return;
    }

    router.push("/stages");
  };

  /* ========================================
     캐릭터 그림
  ======================================== */

  const wanted = getCharacterImagePath(stageId, view.emotion);

  const image =
    failedImage === wanted ? getCharacterImagePath(stageId, "normal") : wanted;

  /* ========================================
     화면
  ======================================== */

  const errorText = game.quizError ?? game.error;
  const showError =
    Boolean(errorText) &&
    !game.isSessionExpired &&
    !(isQuiz && game.quizPhase === "playing");

  return (
    <>
    <main
      className={`
        relative mx-auto grid h-dvh w-full max-w-[540px] min-[1024px]:max-w-none
        grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto]
        overflow-hidden bg-game-navy
        ${game.triggeredTaboo ? "animate-game-shake" : ""}
      `}
    >
      <TabooAlert
        taboo={hasSession ? game.triggeredTaboo : null}
        isNew={game.isNewDiscovery}
        onClose={clearTabooEvent}
      />

      <ClueToast
        clue={hasSession && !game.triggeredTaboo ? newClue : null}
        onClose={clearNewClue}
      />

      {/* 연결 오류 */}

      {showError && (
        <div
          role="alert"
          className="
            absolute inset-x-3 z-[60]
            flex items-center gap-3
            rounded-xl border-4 border-game-black
            bg-white px-3 py-2.5
            text-game-black shadow-[0_5px_0_#100b19]
          "
          style={{ top: "max(12px, env(safe-area-inset-top))" }}
        >
          <TriangleAlert
            aria-hidden="true"
            size={24}
            strokeWidth={3}
            className="shrink-0 text-game-rose"
          />

          <p className="min-w-0 flex-1 text-sm font-bold leading-snug">
            {errorText}
          </p>

          <button
            type="button"
            disabled={game.isLoading || game.quizBusy}
            onClick={() => void handleRetry()}
            className={`${buttonStyle("yellow", "small")} shrink-0`}
          >
            <RefreshCw aria-hidden="true" size={15} strokeWidth={3} />
            {message.trim() || game.pendingMessage ? "다시 보내기" : "다시 시도"}
          </button>

          {!game.pendingMessage && !game.quizError && (
            <button
              type="button"
              aria-label="알림 닫기"
              onClick={clearError}
              className="-mr-1 flex h-10 w-7 shrink-0 items-center justify-center"
            >
              <X size={20} strokeWidth={3.5} />
            </button>
          )}
        </div>
      )}

      <DuelHud
        stage={stage}
        matchup={matchup}
        persuasion={view.persuasion}
        proofLimit={view.proofLimit}
        turnsLeft={view.turnsLeft}
        totalTurns={view.totalTurns}
        onBack={handleBack}
        backDisabled={isWaiting || game.quizBusy || showQuiz}
      />

      {/* 배경과 캐릭터. 말풍선 뒤까지 이어진다. */}

        <div
        className="
        relative col-start-1 row-span-2 row-start-2
        min-h-0 overflow-hidden bg-cover bg-center
        [background-image:var(--mobile-bg)]
        min-[1024px]:[background-image:var(--desktop-bg)]
        "
  style={{
    "--mobile-bg": `url("${assetUrl(stage.backgroundImage)}")`,
    "--desktop-bg": `url("/pc-scenes/stage${stageId}.webp")`,
  } as import("react").CSSProperties}
        onClick={(event) => {
          /* STAGE 07 — 부산 갈매기의 마지막 비행 */

          if (stageId !== 7) return;

          if (event.target !== event.currentTarget) return;

          if (!game.sessionId) return;

          if (game.gameStatus !== "playing") return;

          if (game.isSessionExpired) return;

          if (isWaiting || showQuiz) return;

          void fetch("/api/collection/taboos", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              action: "stadiumClick",
              sessionId: game.sessionId,
            }),
            keepalive: true,
          })
            .then((response) => {
              if (!response.ok) {
                console.warn(
                  "사직구장 클릭 기록 실패",
                  response.status
                );
              }
            })
            .catch(() => {
              console.warn("사직구장 클릭 기록 실패");
            });
        }}
      >
        {failedImage !== image && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            key={image}
            src={assetUrl(image)}
            alt={npcName}
            draggable={false}
            fetchPriority="high"
            onError={() => setFailedImage(image)}
            className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain object-bottom pt-3"
          />
        )}
      </div>

      {/* 속사정, 지난 대화, 소리 */}

      <div className="relative z-20 col-start-1 row-start-2 flex items-start justify-between self-start px-3 pt-2.5">
        <ClueTracker clues={view.clues} onOpen={clearNewClue} />

        <div className="flex gap-2">
          {hasSession && view.turn > 0 && (
            <ChatLogButton onClick={() => setIsLogOpen(true)} />
          )}

          <SoundButton />
        </div>
      </div>

      {/* 대화 */}

      <section
        aria-label="대화"
        className="relative z-20 col-start-1 row-start-3 min-w-0 px-3 min-[1024px]:mx-auto min-[1024px]:w-full min-[1024px]:max-w-[960px]"
        style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
      >
        {game.isExpirationWarning && hasSession && (
          <p className="mb-2 flex items-center justify-center gap-1.5 rounded-lg border-[3px] border-game-black bg-game-yellow px-3 py-1.5 text-[13px] font-black text-game-black">
            <TriangleAlert aria-hidden="true" size={16} strokeWidth={3} />5분
            안에 말을 걸지 않으면 이 판이 끝납니다.
          </p>
        )}

        <SpeechBubble
          speaker="opponent"
          name={npcName}
          tail="up"
          tailAt="left-1/2"
          aside={
            isQuizReady ? (
              <p className="rounded-lg border-[3px] border-game-black bg-game-rose px-2 py-0.5 text-[13px] font-black text-white">
                역린 발동!
              </p>
            ) : (
              hasSession &&
              !isWaiting && (
                <GainTag
                  change={game.persuasionChange}
                  gain={game.turnGain}
                  repeated={game.repeatedArgument}
                  allyLabel={calledAlly?.label ?? null}
                />
              )
            )
          }
        >
          <div aria-live="polite">
            {isWaiting ? (
              <WaitingLine
                npcName={npcName}
                message={game.isRestoring ? null : waitingText}
                allyLabel={allyOf(waitingAllyId)?.label ?? null}
              />
            ) : (
              <p
                data-dialogue
                className="
                  max-h-32 min-h-[72px] overflow-y-auto
                  whitespace-pre-wrap break-words
                  text-base font-bold leading-relaxed
                  short:max-h-20 short:min-h-0
                "
              >
                <TypedText
                  key={lineKey}
                  text={view.line}
                  instant={view.turn === 0}
                />
              </p>
            )}
          </div>
        </SpeechBubble>

        {isQuizReady ? (
          <button
            type="button"
            onClick={() => void startQuiz()}
            disabled={game.quizBusy || game.isLoading || isQuitOpen}
            className={`${buttonStyle("yellow", "large")} mt-4 w-full`}
          >
            {game.quizBusy ? (
              <LoaderCircle
                role="status"
                aria-label="문제를 받는 중"
                size={26}
                strokeWidth={3}
                className="animate-spin"
              />
            ) : (
              <>
                <Swords aria-hidden="true" size={26} strokeWidth={3} />
                퀴즈로 맞서기
              </>
            )}
          </button>
        ) : isFinished ? (
          /* 뒤로 갔을 때 끝난 판이 다시 나오지 않도록 결과 화면으로 바꿔 놓는다. */
          <button
            type="button"
            onClick={() => router.replace(`/result/${game.sessionId}`)}
            className={`${buttonStyle("yellow", "large")} mt-4 w-full`}
          >
            <Trophy aria-hidden="true" size={24} strokeWidth={3} />
            결과 보기
          </button>
        ) : (
          !isQuiz && (
            <div className="mt-3 space-y-2">
              {notice && (
                <p className="rounded-lg bg-game-black/85 px-3 py-2 text-[13px] font-bold text-white">
                  {notice}
                </p>
              )}

              {matchup ? (
                <>
                  {needsProof && (
                    <p className="rounded-lg border-[3px] border-game-black bg-game-yellow px-3 py-1.5 text-[13px] font-black leading-snug text-game-black">
                      마지막 10%는 AI 지원군의 답변이 있어야 채워집니다.
                    </p>
                  )}

                  <AllyBar
                    matchup={matchup}
                    used={view.usedAllies}
                    attachedId={attachedId}
                    disabled={!canType}
                    onOpen={setOpenAllyId}
                  />
                </>
              ) : (
                <p className="rounded-lg bg-game-black/85 px-3 py-2 text-[13px] font-bold leading-snug text-white">
                  이번 주 GenRank 순위를 받지 못했습니다. AI 지원군 없이 말로만
                  설득합니다.
                </p>
              )}

              {view.turn === 0 && canType && !attached && (
                <div className="space-y-1.5">
                  {preview.starters.map((line, index) => (
                    <button
                      key={line}
                      type="button"
                      onClick={() => void say(line, null)}
                      className={`
                        game-button block w-full rounded-lg
                        border-[3px] border-game-black bg-white
                        px-3 py-1.5 text-left text-sm font-black
                        text-game-black
                        ${index > 0 ? "short:hidden" : ""}
                      `}
                    >
                      {line}
                    </button>
                  ))}
                </div>
              )}

              {attached && (
                <p className="flex items-center justify-between gap-2 rounded-lg border-[3px] border-game-black bg-game-yellow py-1 pl-3 pr-1 text-[13px] font-black text-game-black">
                  <span className="min-w-0 truncate">
                    {withJosa(attached.label, "을/를")} 붙였습니다. 설득력 +
                    {attached.points}
                  </span>

                  <button
                    type="button"
                    aria-label={`${attached.label} 빼기`}
                    disabled={!canType}
                    onClick={() => setAttachedId(null)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center"
                  >
                    <X size={18} strokeWidth={4} />
                  </button>
                </p>
              )}

              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={message}
                  maxLength={500}
                  autoComplete="off"
                  enterKeyHint="send"
                  aria-label={`${npcName}에게 할 말`}
                  placeholder={
                    attached
                      ? "한마디 덧붙이기 (비워 둬도 됩니다)"
                      : `${npcName}에게 할 말`
                  }
                  disabled={!canType || isQuitOpen}
                  onFocus={() => void ensureSession(stageId)}
                  onChange={(event) => setMessage(event.target.value)}
                  onKeyDown={(event) => {
                    /* 한글을 조합하는 중의 엔터는 보내기가 아니다. */
                    if (
                      event.key === "Enter" &&
                      event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();
                    }
                  }}
                  className="
                    h-14 min-w-0 flex-1 rounded-xl
                    border-4 border-game-black bg-white px-3.5
                    text-base font-bold text-game-black
                    shadow-[0_4px_0_#100b19]
                    outline-none placeholder:text-game-black/55
                    focus:border-game-rose
                  "
                />

                <button
                  type="submit"
                  aria-label="보내기"
                  disabled={!canSend}
                  className={`${buttonStyle("yellow", "large")} w-14 shrink-0 !px-0`}
                >
                  <SendHorizontal size={25} strokeWidth={3} />
                </button>
              </form>
            </div>
          )
        )}
      </section>

      {/* AI 지원군의 답변 */}

      {matchup && openAllyId && (
        <AllySheet
          matchup={matchup}
          modelId={openAllyId}
          used={view.usedAllies}
          onClose={() => setOpenAllyId(null)}
          onAttach={(modelId) => {
            setAttachedId(modelId);
            setOpenAllyId(null);
            void ensureSession(stageId);
            inputRef.current?.focus();
          }}
        />
      )}

      {/* 역린 퀴즈 */}

      {showQuiz && game.quizSession && (
        <QuizModal
          key={game.quizSession.sessionId}
          session={game.quizSession}
          result={game.quizResult}
          isLeaving={isQuizFinished && game.quizBusy}
          onAnswer={submitQuizAnswer}
          onContinue={() => void finishQuiz()}
        />
      )}

      {isLogOpen && hasSession && (
        <ChatLog
          messages={game.conversationHistory}
          npcName={npcName}
          matchup={matchup}
          onClose={() => setIsLogOpen(false)}
        />
      )}

      {isQuitOpen && !game.isSessionExpired && (
        <GameDialog
          title="이 판을 그만둘까요?"
          onClose={() => setIsQuitOpen(false)}
        >
          <p className="mt-2 text-[15px] font-bold leading-relaxed text-white/85">
            지금까지 나눈 대화와 설득력 {view.persuasion}%가 사라집니다.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={game.isLoading}
              onClick={() => setIsQuitOpen(false)}
              className={buttonStyle("mint")}
            >
              계속하기
            </button>

            <button
              type="button"
              disabled={game.isLoading}
              onClick={() => void handleQuit()}
              className={buttonStyle("pink")}
            >
              그만두기
            </button>
          </div>
        </GameDialog>
      )}

      {game.isSessionExpired && (
        <GameDialog title="이 판은 끝났습니다" onClose={resetGame}>
          <p className="mt-2 text-[15px] font-bold leading-relaxed text-white/85">
            60분 동안 말을 걸지 않아 {withJosa(npcName, "이/가")} 자리를
            떴습니다.
          </p>

          <button
            type="button"
            onClick={resetGame}
            className={`${buttonStyle("yellow", "large")} mt-5 w-full`}
          >
            새 판 시작하기
          </button>
        </GameDialog>
      )}
    </main>
    </>
  );
}
