"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Check,
  LoaderCircle,
  RefreshCw,
  Timer,
  TriangleAlert,
  X,
} from "lucide-react";

import { buttonStyle } from "@/components/common/buttonStyle";
import { playSound } from "@/lib/client/sound";
import { QUIZ_CATEGORY_LABELS } from "@/lib/game/labels";
import { countOf } from "@/lib/korean";

import type {
  QuizChoice,
  QuizSession,
  QuizResult,
} from "@/types/quiz";

/* ========================================
   최애뺏기! - 역린 퀴즈 팝업

   콘솔 게이머의 "방구석 석학" 역린이 내는 네 문제.
======================================== */

interface QuizModalProps {
  session: QuizSession;
  result: QuizResult | null;

  /* 결과를 확인하고 대화로 돌아가는 중 */
  isLeaving: boolean;

  onAnswer: (
    answer: QuizChoice | null
  ) => Promise<void>;
  onContinue: () => void;
}

/* ========================================
   퀴즈 모달
======================================== */

export default function QuizModal({
  session,
  result,
  isLeaving,
  onAnswer,
  onContinue,
}: QuizModalProps) {
  const [selected, setSelected] =
    useState<QuizChoice | null>(null);

  const [remainingTime, setRemainingTime] =
    useState(session.timeLimit);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [error, setError] =
    useState(false);

  const submittedRef = useRef(false);

  const pendingAnswerRef =
    useRef<QuizChoice | null>(null);

  const question =
    session.questions[session.currentIndex];

  const totalQuestions =
    session.questions.length;

  const currentNumber =
    session.currentIndex + 1;

  /* ========================================
     문제 전환 초기화
  ======================================== */

  const [shownIndex, setShownIndex] =
    useState(session.currentIndex);

  if (shownIndex !== session.currentIndex) {
    setShownIndex(session.currentIndex);

    setSelected(null);
    setIsSubmitting(false);
    setError(false);
    setRemainingTime(session.timeLimit);
  }

  useEffect(() => {
    submittedRef.current = false;
    pendingAnswerRef.current = null;
  }, [
    session.sessionId,
    session.currentIndex,
  ]);

  /* ========================================
     답안 제출
  ======================================== */

  const submitAnswer = async (
    answer: QuizChoice | null,
    retry = false
  ) => {
    if (
      submittedRef.current ||
      result ||
      !question ||
      session.status !== "playing"
    ) {
      return;
    }

    submittedRef.current = true;

    const finalAnswer = retry
      ? pendingAnswerRef.current
      : session.expiresAt !== null &&
          Date.now() >= session.expiresAt
        ? null
        : answer;

    pendingAnswerRef.current = finalAnswer;

    setSelected(finalAnswer);
    setIsSubmitting(true);
    setError(false);

    try {
      await onAnswer(finalAnswer);
    } catch {
      submittedRef.current = false;
      setIsSubmitting(false);
      setError(true);
    }
  };

  const submitRef = useRef(submitAnswer);

  useEffect(() => {
    submitRef.current = submitAnswer;
  });

  /* ========================================
     제한 시간 및 자동 제출
  ======================================== */

  useEffect(() => {
    if (
      result ||
      error ||
      isSubmitting ||
      !question ||
      session.status !== "playing" ||
      session.expiresAt === null
    ) {
      return;
    }

    const expiresAt = session.expiresAt;

    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.ceil(
          (expiresAt - Date.now()) / 1000
        )
      );

      setRemainingTime(remaining);

      if (remaining <= 0) {
        void submitRef.current(null);
      }
    };

    updateTimer();

    const timer = window.setInterval(
      updateTimer,
      100
    );

    return () => {
      window.clearInterval(timer);
    };
  }, [
    session.expiresAt,
    session.currentIndex,
    session.status,
    question,
    result,
    error,
    isSubmitting,
  ]);

  const timePercent =
    session.timeLimit > 0
      ? Math.min(100, (remainingTime / session.timeLimit) * 100)
      : 0;

  const isHurry = timePercent <= 25;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end justify-center bg-black/70 px-3"
      style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="역린 퀴즈"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="
          relative max-h-[88dvh] w-full max-w-[480px]
          overflow-y-auto overscroll-contain
          rounded-2xl border-4 border-game-black
          bg-white p-4 text-game-black [--focus:var(--game-black)]
          shadow-[0_6px_0_#100b19]
        "
      >
        {result ? (
          <Result
            session={session}
            result={result}
            isLeaving={isLeaving}
            onContinue={onContinue}
          />
        ) : question && session.status === "playing" ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-black leading-tight">
                방구석 석학 퀴즈
              </h2>

              <p className="shrink-0 text-base font-black tabular-nums">
                {currentNumber}/{totalQuestions}
              </p>
            </div>

            <p className="mt-0.5 text-sm font-bold text-game-black/70">
              분야: {QUIZ_CATEGORY_LABELS[session.category]}
            </p>

            {/* 제한 시간 */}

            <div className="mt-3 flex items-center gap-2">
              <Timer aria-hidden="true" size={20} strokeWidth={3} />

              <div
                role="progressbar"
                aria-label="남은 시간"
                aria-valuemin={0}
                aria-valuemax={session.timeLimit}
                aria-valuenow={remainingTime}
                className="h-4 flex-1 overflow-hidden rounded-md border-[3px] border-game-black bg-game-black/15"
              >
                <div
                  className={`h-full origin-left transition-transform duration-200 ease-linear ${
                    isHurry ? "bg-game-rose" : "bg-game-mint"
                  }`}
                  style={{ transform: `scaleX(${timePercent / 100})` }}
                />
              </div>

              <span
                className={`w-11 text-right text-base font-black tabular-nums ${
                  isHurry ? "text-game-rose" : ""
                }`}
              >
                {remainingTime}초
              </span>
            </div>

            {/* 문제와 보기 */}

            <p className="mt-4 text-lg font-black leading-snug">
              {question.question}
            </p>

            <div className="mt-4 space-y-2.5">
              {question.options.map((option, index) => {
                const choice = (index + 1) as QuizChoice;
                const isSelected = selected === choice;

                return (
                  <button
                    key={`${question.id}-${choice}`}
                    type="button"
                    disabled={isSubmitting || error || remainingTime <= 0}
                    onClick={() => void submitAnswer(choice)}
                    className={`
                      game-button flex w-full items-center gap-3
                      rounded-xl border-[3px] border-game-black
                      px-3 py-2.5 text-left text-base font-bold leading-snug
                      shadow-[0_3px_0_#100b19]
                      ${isSelected ? "bg-game-yellow !filter-none" : "bg-white"}
                    `}
                  >
                    <span className="w-4 shrink-0 text-lg font-black tabular-nums">
                      {choice}
                    </span>

                    <span className="min-w-0 flex-1">{option}</span>

                    {isSelected && isSubmitting && (
                      <LoaderCircle
                        role="status"
                        aria-label="채점하는 중"
                        size={20}
                        strokeWidth={3}
                        className="shrink-0 animate-spin"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* 답안 전송 실패 */}

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-center gap-3 rounded-xl border-[3px] border-game-black bg-game-yellow px-3 py-2"
              >
                <TriangleAlert
                  aria-hidden="true"
                  size={22}
                  strokeWidth={3}
                  className="shrink-0"
                />

                <p className="flex-1 text-sm font-bold leading-snug">
                  답을 보내지 못했습니다. 고른 답은 그대로 남아 있습니다.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    void submitAnswer(pendingAnswerRef.current, true)
                  }
                  className={`${buttonStyle("mint", "small")} shrink-0`}
                >
                  <RefreshCw aria-hidden="true" size={15} strokeWidth={3} />
                  다시 보내기
                </button>
              </div>
            )}
          </>
        ) : (
          <p
            role="status"
            className="flex min-h-40 items-center justify-center gap-2 text-base font-black"
          >
            <LoaderCircle
              aria-hidden="true"
              size={24}
              strokeWidth={3}
              className="animate-spin"
            />
            문제를 받고 있습니다
          </p>
        )}
      </motion.div>
    </div>
  );
}

/* ========================================
   채점 결과
======================================== */

function signed(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}

function Result({
  session,
  result,
  isLeaving,
  onContinue,
}: {
  session: QuizSession;
  result: QuizResult;
  isLeaving: boolean;
  onContinue: () => void;
}) {
  const { reward } = result;
  const isWon = reward.persuasionChange > 0;

  useEffect(() => {
    playSound(isWon ? "quizWon" : "quizLost");
  }, [isWon]);

  return (
    <>
      <h2 className="text-2xl font-black leading-tight">
        {countOf(result.totalCount, "문제")} 가운데{" "}
        {result.correctCount === 0
          ? "하나도 못 맞혔습니다"
          : `${countOf(result.correctCount, "문제")} 맞혔습니다`}
      </h2>

      {result.npcReaction && (
        <p className="mt-3 text-base font-bold leading-relaxed">
          “{result.npcReaction}”
        </p>
      )}

      <p className="mt-3 flex flex-wrap gap-2 text-base font-black tabular-nums">
        <span
          className={`rounded-lg border-[3px] border-game-black px-2.5 py-1 ${
            reward.persuasionChange >= 0
              ? "bg-game-mint"
              : "bg-game-rose text-white"
          }`}
        >
          설득력 {signed(reward.persuasionChange)}
        </span>

        {reward.turnChange !== 0 && (
          <span
            className={`rounded-lg border-[3px] border-game-black px-2.5 py-1 ${
              reward.turnChange > 0 ? "bg-game-mint" : "bg-game-rose text-white"
            }`}
          >
            남은 대화 {signed(reward.turnChange)}
          </span>
        )}
      </p>

      <details className="mt-4 border-t-[3px] border-game-black pt-3">
        <summary className="cursor-pointer text-base font-black">
          정답과 해설 보기
        </summary>

        <ol className="mt-3 space-y-4">
          {result.details.map((item) => {
            const original = session.questions.find(
              (question) => question.id === item.questionId
            );

            return (
              <li key={item.questionId} className="text-[15px] leading-snug">
                <p className="flex gap-1.5 font-black">
                  {item.isCorrect ? (
                    <Check
                      role="img"
                      aria-label="맞힘"
                      size={20}
                      strokeWidth={4}
                      className="shrink-0 text-[#00807F]"
                    />
                  ) : (
                    <X
                      role="img"
                      aria-label={
                        item.selectedAnswer === null ? "시간 초과" : "틀림"
                      }
                      size={20}
                      strokeWidth={4}
                      className="shrink-0 text-game-rose"
                    />
                  )}
                  {original?.question}
                </p>

                <p className="mt-1 pl-6.5 font-bold">
                  정답은 {original?.options[item.correctAnswer - 1]}
                  {item.selectedAnswer === null && " (시간 초과)"}
                </p>

                <p className="mt-0.5 pl-6.5 text-sm font-bold text-game-black/70">
                  {item.explanation}
                </p>
              </li>
            );
          })}
        </ol>
      </details>

      <button
        type="button"
        disabled={isLeaving}
        onClick={onContinue}
        className={`${buttonStyle("yellow", "large")} mt-5 w-full`}
      >
        {isLeaving ? (
          <>
            <LoaderCircle
              aria-hidden="true"
              size={24}
              strokeWidth={3}
              className="animate-spin"
            />
            돌아가는 중
          </>
        ) : reward.specialEnding ? (
          "엔딩 보기"
        ) : (
          "대화로 돌아가기"
        )}
      </button>
    </>
  );
}
