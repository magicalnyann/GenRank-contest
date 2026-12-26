"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Timer,
  Trophy,
  Brain,
  CheckCircle2,
  XCircle,
  TriangleAlert,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import type {
  QuizChoice,
  QuizSession,
  QuizResult,
  QuizCategory,
} from "@/types/quiz";

/* ========================================
   최애뺏기! - 역린 퀴즈 팝업
   src/components/modal/QuizModal.tsx
======================================== */

interface QuizModalProps {
  session: QuizSession;
  result: QuizResult | null;
  onAnswer: (
    answer: QuizChoice | null
  ) => Promise<void>;
  onContinue: () => void;
}

/* ========================================
   퀴즈 분야
======================================== */

const CATEGORY_NAMES: Record<QuizCategory, string> = {
  worldHistory: "세계사",
  americanHistory: "미국 근현대사",
  driving: "운전면허",
  economics: "경제학",
  romance: "연애 및 일상 상식",
  mathematics: "건축 및 수학",
  psychology: "심리학 및 철학",
  politics: "국제정치",
  commonSense: "일반 상식",
};

/* ========================================
   퀴즈 모달
======================================== */

export default function QuizModal({
  session,
  result,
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

  useEffect(() => {
    submittedRef.current = false;
    pendingAnswerRef.current = null;

    setSelected(null);
    setIsSubmitting(false);
    setError(false);
    setRemainingTime(session.timeLimit);
  }, [
    session.sessionId,
    session.currentIndex,
    session.timeLimit,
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

  /* ========================================
     타이머 게이지
  ======================================== */

  const timePercent =
    session.timeLimit > 0
      ? Math.min(
          100,
          (remainingTime / session.timeLimit) * 100
        )
      : 0;

  const timerColor =
    timePercent <= 25
      ? "#FF1744"
      : timePercent <= 50
        ? "#FFDF00"
        : "#00FFD5";

  /* ========================================
     퀴즈 화면
  ======================================== */

  return (
    <div
      className="
        fixed inset-0 z-[200]
        flex items-end justify-center
        bg-black/45
        px-3
        backdrop-blur-[2px]
      "
      style={{
        paddingBottom:
          "max(20px, env(safe-area-inset-bottom))",
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="역린 퀴즈"
        initial={{
          opacity: 0,
          y: 80,
          scale: 0.95,
        }}
        animate={{
          opacity: 1,
          y: 0,
          scale: 1,
        }}
        transition={{
          type: "spring",
          stiffness: 260,
          damping: 22,
        }}
        className="
          relative w-full max-w-[480px]
          overflow-hidden rounded-3xl
          border-4 border-white
          bg-[#100B35]/90
          text-white
          shadow-[0_0_25px_#A100FF]
          outline-4 outline-[#250040]
          backdrop-blur-md
        "
      >
        <div className="max-h-[82dvh] overflow-y-auto p-4">

          {/* ====================================
              퀴즈 결과 화면
          ==================================== */}

          {result ? (
            <div className="flex flex-col items-center gap-4">

              {/* 트로피 */}

              <motion.div
                initial={{
                  scale: 0,
                  rotate: -20,
                }}
                animate={{
                  scale: 1,
                  rotate: 0,
                }}
                transition={{
                  type: "spring",
                  stiffness: 250,
                  damping: 12,
                }}
              >
                <Trophy
                  size={60}
                  color="#FFDF00"
                  fill="#FF9800"
                  strokeWidth={2.5}
                />
              </motion.div>

              <h2
                className="
                  text-3xl font-black italic
                  text-[#FFDF00]
                "
              >
                QUIZ RESULT
              </h2>

              {/* 최종 점수 */}

              <div className="text-5xl font-black">
                {result.score}
                <span className="ml-1 text-xl">
                  점
                </span>
              </div>

              {/* 정답 및 오답 */}

              <div className="flex w-full gap-3">

                <div
                  className="
                    flex flex-1 flex-col
                    items-center gap-1
                    rounded-xl bg-[#00FFD5]/15
                    p-3
                  "
                >
                  <CheckCircle2
                    size={28}
                    color="#00FFD5"
                  />

                  <span className="font-bold">
                    정답
                  </span>

                  <span className="text-2xl font-black text-[#00FFD5]">
                    {result.correctCount}
                  </span>
                </div>

                <div
                  className="
                    flex flex-1 flex-col
                    items-center gap-1
                    rounded-xl bg-[#FF1744]/15
                    p-3
                  "
                >
                  <XCircle
                    size={28}
                    color="#FF4060"
                  />

                  <span className="font-bold">
                    오답
                  </span>

                  <span className="text-2xl font-black text-[#FF4060]">
                    {result.wrongCount}
                  </span>
                </div>

              </div>

              {/* NPC 결과 반응 */}

              {result.npcReaction && (
                <div
                  className="
                    w-full rounded-xl
                    border-2 border-purple-400
                    bg-purple-900/50
                    p-3 text-center
                    font-bold leading-relaxed
                    break-keep
                  "
                >
                  “{result.npcReaction}”
                </div>
              )}

              {/* 보상 및 패널티 */}

              <div
                className="
                  flex w-full justify-around
                  rounded-xl bg-black/40
                  p-3 font-black
                "
              >
                <span
                  className={
                    result.reward.persuasionChange >= 0
                      ? "text-[#00FFD5]"
                      : "text-[#FF4060]"
                  }
                >
                  설득력{" "}
                  {result.reward.persuasionChange > 0
                    ? "+"
                    : ""}
                  {result.reward.persuasionChange}
                </span>

                <span
                  className={
                    result.reward.turnChange >= 0
                      ? "text-[#00FFD5]"
                      : "text-[#FF4060]"
                  }
                >
                  턴{" "}
                  {result.reward.turnChange > 0
                    ? "+"
                    : ""}
                  {result.reward.turnChange}
                </span>
              </div>

              {/* 정답 및 해설 */}

              <details className="w-full">
                <summary
                  className="
                    cursor-pointer rounded-xl
                    bg-white/10 p-3
                    text-center font-bold
                  "
                >
                  정답 및 해설 확인
                </summary>

                {result.details.map((item, index) => {
                  const originalQuestion =
                    session.questions.find(
                      (q) => q.id === item.questionId
                    );

                  return (
                    <div
                      key={item.questionId}
                      className="
                        mt-2 rounded-xl
                        bg-black/30 p-3
                      "
                    >
                      <p
                        className={
                          item.isCorrect
                            ? "font-bold text-[#00FFD5]"
                            : "font-bold text-[#FF4060]"
                        }
                      >
                        Q{index + 1}.{" "}
                        {item.isCorrect
                          ? "정답"
                          : item.selectedAnswer === null
                            ? "시간 초과"
                            : "오답"}
                      </p>

                      {originalQuestion && (
                        <p className="mt-2 font-bold">
                          {originalQuestion.question}
                        </p>
                      )}

                      <p className="mt-2 text-sm text-[#FFDF00]">
                        정답 {item.correctAnswer}번{" "}
                        {originalQuestion?.options[
                          item.correctAnswer - 1
                        ]}
                      </p>

                      <p className="mt-2 text-sm leading-relaxed text-white/80">
                        {item.explanation}
                      </p>
                    </div>
                  );
                })}
              </details>

              {/* 게임 복귀 */}

              <button
                type="button"
                onClick={onContinue}
                className="
                  game-button w-full
                  rounded-xl border-4
                  border-white bg-[#00E5CC]
                  py-3 text-xl font-black
                  text-black
                  shadow-[0_5px_0_#00665C]
                "
              >
                {result.reward.specialEnding
                  ? "엔딩 확인"
                  : "대화 계속하기"}
              </button>

            </div>
          ) : question &&
            session.status === "playing" ? (

            /* ====================================
               퀴즈 진행 화면
            ==================================== */

            <div className="flex flex-col gap-4">

              {/* 역린 발동 */}

              <div className="flex items-center justify-center gap-2">

                <TriangleAlert
                  size={24}
                  color="#FFDF00"
                />

                <span
                  className="
                    text-xl font-black italic
                    text-[#FFDF00]
                  "
                >
                  역린 발동!
                </span>

              </div>

              {/* 퀴즈 제목 */}

              <div
                className="
                  flex items-center justify-center
                  gap-2
                "
              >
                <Brain
                  size={30}
                  color="#FF66CC"
                />

                <h2 className="text-2xl font-black">
                  방구석 석학
                </h2>
              </div>

              {/* 분야 및 문제 번호 */}

              <div className="flex items-center justify-between">

                <span
                  className="
                    rounded-lg bg-[#A100FF]
                    px-3 py-1
                    text-sm font-black
                  "
                >
                  {CATEGORY_NAMES[session.category]}
                </span>

                <span className="font-black text-[#FFDF00]">
                  QUESTION {currentNumber} / {totalQuestions}
                </span>

              </div>

              {/* 제한 시간 */}

              <div className="flex items-center gap-3">

                <Timer
                  size={24}
                  color={timerColor}
                />

                <div
                  role="progressbar"
                  aria-label="남은 시간"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(timePercent)}
                  className="
                    h-4 flex-1 overflow-hidden
                    rounded-full border-2
                    border-white bg-black/60
                  "
                >
                  <motion.div
                    className="h-full rounded-full"
                    animate={{
                      width: `${timePercent}%`,
                      backgroundColor: timerColor,
                    }}
                    transition={{
                      duration: 0.2,
                    }}
                  />
                </div>

                <span
                  className="w-12 text-right font-black"
                  style={{
                    color: timerColor,
                  }}
                >
                  {remainingTime}초
                </span>

              </div>

              {/* 문제 및 선택지 전환 애니메이션 */}

              <motion.div
                key={question.id}
                initial={{
                  opacity: 0,
                  x: 15,
                }}
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                transition={{
                  duration: 0.18,
                }}
                className="flex flex-col gap-4"
              >
                {/* 문제 */}

                <div
                  className="
                    rounded-2xl
                    border-2 border-purple-400
                    bg-black/35
                    px-4 py-5
                    text-center text-lg
                    font-bold leading-relaxed
                    break-keep
                  "
                >
                  {question.question}
                </div>

                {/* 4지선다 */}

                <div className="flex flex-col gap-3">

                  {question.options.map((option, index) => {
                    const choice =
                      (index + 1) as QuizChoice;

                    return (
                      <button
                        key={`${question.id}-${choice}`}
                        type="button"
                        disabled={
                          isSubmitting ||
                          error ||
                          remainingTime <= 0
                        }
                        onClick={() => {
                          void submitAnswer(choice);
                        }}
                        className={`
                          game-button flex w-full
                          items-center gap-3
                          rounded-xl border-[3px]
                          px-3 py-3
                          text-left font-bold
                          shadow-[0_4px_0_#08051C]
                          transition-all
                          ${
                            selected === choice
                              ? "border-yellow-300 bg-purple-600"
                              : "border-purple-400 bg-[#302461]"
                          }
                        `}
                      >
                        <span
                          className="
                            flex h-8 w-8 shrink-0
                            items-center justify-center
                            rounded-lg bg-[#00FFD5]
                            text-lg font-black
                            text-black
                          "
                        >
                          {choice}
                        </span>

                        <span className="break-keep text-base">
                          {option}
                        </span>

                      </button>
                    );
                  })}

                </div>
              </motion.div>

              {/* 문제 진행 표시 */}

              <div className="flex justify-center gap-2">

                {session.questions.map((item, index) => (
                  <span
                    key={item.id}
                    className={`
                      h-3 w-3 rounded-full
                      border-2 border-white
                      ${
                        index === session.currentIndex
                          ? "bg-[#FFDF00]"
                          : index < session.currentIndex
                            ? "bg-[#00FFD5]"
                            : "bg-gray-600"
                      }
                    `}
                  />
                ))}

              </div>

            </div>
          ) : (

            /* ====================================
               문제 불러오기 스피너
            ==================================== */

            <div
              role="status"
              aria-label="문제 불러오는 중"
              className="
                flex min-h-[200px]
                items-center justify-center
              "
            >
              <LoaderCircle
                size={48}
                strokeWidth={3}
                className="
                  animate-spin
                  text-[#00FFD5]
                "
              />
            </div>

          )}

        </div>

        {/* ====================================
            답안 제출 및 채점 스피너
        ==================================== */}

        <AnimatePresence>
          {isSubmitting &&
            !result &&
            question &&
            session.status === "playing" && (
              <motion.div
                role="status"
                aria-label="채점 중"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="
                  absolute inset-0 z-40
                  flex items-center justify-center
                  bg-black/40
                  backdrop-blur-[2px]
                "
              >
                <LoaderCircle
                  size={48}
                  strokeWidth={3}
                  className="
                    animate-spin
                    text-[#00FFD5]
                  "
                />
              </motion.div>
            )}
        </AnimatePresence>

      </motion.div>

      {/* ========================================
          전송 실패 상단 토스트
      ======================================== */}

      <AnimatePresence>
        {error && !result && (
          <motion.div
            role="alert"
            initial={{
              opacity: 0,
              y: -30,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
              y: -30,
            }}
            transition={{
              duration: 0.2,
            }}
            className="
              fixed inset-x-0 z-[250]
              mx-auto flex
              w-[90%] max-w-[400px]
              items-center justify-between
              rounded-xl border-2
              border-red-400
              bg-[#100B25]/95
              px-4 py-3
              shadow-lg backdrop-blur-md
            "
            style={{
              top: "max(16px, env(safe-area-inset-top))",
            }}
          >
            <div className="flex items-center gap-2">

              <TriangleAlert
                size={22}
                color="#FF4060"
              />

              <span className="text-sm font-bold text-white">
                답안 전송 실패
              </span>

            </div>

            <button
              type="button"
              onClick={() => {
                void submitAnswer(
                  pendingAnswerRef.current,
                  true
                );
              }}
              className="
                game-button flex
                items-center gap-1
                rounded-lg border-2
                border-black
                bg-[#00E5FF] px-3 py-2
                text-xs font-black text-black
              "
            >
              <RefreshCw size={15} />
              다시 시도
            </button>

          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}