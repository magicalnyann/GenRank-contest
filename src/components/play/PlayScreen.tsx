"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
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
import { recordSecretAction } from "@/lib/client/secretAction";
import { playSound, preloadSounds, useBgm } from "@/lib/client/sound";
import { useVoice } from "@/lib/client/voice";
import {
  getCharacterImagePath,
  getCharacterImagePaths,
  getVoicePath,
} from "@/lib/game/characterFiles";
import { firstLinePlan } from "@/lib/game/firstLine";
import { CHARACTER_NAMES } from "@/lib/game/labels";
import { testimonyLine } from "@/lib/game/testimony";
import { withJosa } from "@/lib/korean";
import { NO_RANK_NOTICE } from "@/lib/notices";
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

/* 마우스를 쓰는 기기인지. 휴대폰에서 입력창을 대신 고르면 자판이 올라와 화면을 가린다. */
function usesMouse() {
  return window.matchMedia("(pointer: fine)").matches;
}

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

  /* 방금 팝업에서 지원군의 답변을 붙였는지 */
  const attachedNowRef = useRef(false);

  /* 화면은 자바스크립트보다 먼저 보인다. 준비되기 전에 입력창에 쓴 글을 이어받는다.
     그대로 두면 글이 보이는데도 보낼 수 없고, 화면이 바뀔 때 지워진다. */
  useLayoutEffect(() => {
    const typed = inputRef.current?.value;

    if (typed) setMessage(typed);
  }, []);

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

  /* 답을 기다리는 동안 입력창이 잠겨 키보드 위치가 사라진다. 다시 쓸 수 있게 되면 돌려준다. */
  useEffect(() => {
    if (!canType || view.turn === 0) return;
    if (document.activeElement !== document.body || !usesMouse()) return;

    inputRef.current?.focus({ preventScroll: true });
  }, [canType, view.turn]);

  /* 지원군의 답변을 붙이면 이어서 쓸 수 있게 입력창으로 간다.
     팝업이 열려 있는 동안에는 뒤쪽 입력창을 고를 수 없어 닫힌 뒤에 한다.
     보내지 못해 되돌려 놓은 답변에는 하지 않는다. 입력창을 고르면 게임을
     새로 만들기 시작해, 방금 띄운 오류 알림이 사라진다. */
  useEffect(() => {
    if (openAllyId !== null || !attachedNowRef.current) return;

    attachedNowRef.current = false;

    if (usesMouse()) inputRef.current?.focus({ preventScroll: true });
  }, [openAllyId]);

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
      const queued = takeFirstMessage(stageId);

      /* 첫 화면에서 쓴 말은 주소에도 실려 온다. (?say=)
         읽고 나면 주소에서 지워, 새로 고쳐도 같은 말이 다시 채워지지 않게 한다.
         상태에 null 을 넘겨야 Next 의 라우터도 바뀐 주소를 안다. 지금 상태를 그대로
         넘기면 라우터는 옛 주소를 기억하고 있다가 화면을 새로 그릴 때 ?say= 를 되살린다. */
      const url = new URL(window.location.href);
      const said = url.searchParams.getAll("say").filter(Boolean).at(-1);

      if (url.searchParams.has("say")) {
        url.searchParams.delete("say");
        window.history.replaceState(null, "", url);
      }

      /* 기억해 둔 말은 주소에 같은 말이 실려 왔을 때만 보낸다. (firstLinePlan) */
      const { send: first, fill } = firstLinePlan(queued, said);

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

      /* 기억해 둔 말 없이 주소의 말만 온 경우다. 첫 화면의 자바스크립트가
         준비되기 전에 보냈거나, 연결이 나빠 화면을 통째로 다시 받았을 때다.
         남이 만든 링크로 말이 대신 나가지 않게, 채워 넣기만 한다.
         그사이 입력창에 쓰기 시작한 글이 있으면 덮어쓰지 않는다. */
      if (fill) setMessage((typed) => typed || fill);
    };
  });

  useEffect(() => {
    const timer = window.setTimeout(() => void openRef.current(), 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [stageId]);

  /* 사직구장을 여러 번 누르는 것이 STAGE 07 히든 엔딩의 조건이다.
     (src/lib/server/secretEndings.ts) */
  const handleBackgroundClick = () => {
    if (stageId !== 7 || !canType || !game.sessionId) return;

    recordSecretAction({ action: "stadiumClick", sessionId: game.sessionId });
  };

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
    <main
      className={`
        relative mx-auto h-dvh w-full max-w-[540px] min-[1024px]:max-w-none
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
            absolute inset-x-3 z-[60] mx-auto max-w-[936px]
            flex items-center gap-3
            rounded-xl border-4 border-game-black
            bg-white px-3 py-2.5 [--focus:var(--game-black)]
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

      {/* 휴대폰을 옆으로 눕히면 높이가 모자라 이 안쪽이 위아래로 움직인다.
          위에 띄운 알림은 함께 밀려나지 않는다. */}

      <div
        className="
          grid h-full
          grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto]
          overflow-hidden short:overflow-y-auto
        "
      >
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
            [background-image:var(--room)]
            min-[1024px]:[background-image:var(--wide-room)]
          "
          style={
            {
              "--room": `url("${assetUrl(stage.backgroundImage)}")`,

              /* 넓은 화면에서는 가로로 그린 방을 쓴다. 쓰는 쪽만 받는다. */
              "--wide-room": `url("${assetUrl(`/pc-scenes/stage${stageId}.webp`)}")`,
            } as CSSProperties
          }
          onClick={handleBackgroundClick}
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

        <div className="relative z-20 col-start-1 row-start-2 flex items-start justify-between self-start px-3 pt-2.5 [--focus-gap:0px]">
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
          className="relative z-20 col-start-1 row-start-3 min-w-0 px-3 [--focus-gap:0px] min-[1024px]:mx-auto min-[1024px]:w-full min-[1024px]:max-w-[960px]"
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
                    {NO_RANK_NOTICE}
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
                          px-3 py-2 text-left text-sm font-black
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
                  <p className="flex items-center justify-between gap-2 rounded-lg border-[3px] border-game-black bg-game-yellow pl-3 text-[13px] font-black text-game-black [--focus-gap:-3px] [--focus:var(--game-black)]">
                    <span className="min-w-0 truncate">
                      {withJosa(attached.label, "을/를")} 붙였습니다. 설득력 +
                      {attached.points}
                    </span>

                    <button
                      type="button"
                      aria-label={`${attached.label} 빼기`}
                      disabled={!canType}
                      onClick={() => setAttachedId(null)}
                      className="flex h-10 w-10 shrink-0 items-center justify-center"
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
                      outline-none placeholder:text-game-black/70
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
      </div>

      {/* AI 지원군의 답변 */}

      {matchup && openAllyId && (
        <AllySheet
          matchup={matchup}
          modelId={openAllyId}
          used={view.usedAllies}
          onClose={() => setOpenAllyId(null)}
          onAttach={(modelId) => {
            attachedNowRef.current = true;
            setAttachedId(modelId);
            setOpenAllyId(null);
            void ensureSession(stageId);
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
  );
}
