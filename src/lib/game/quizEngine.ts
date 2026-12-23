import { randomUUID } from "node:crypto";

import type {
  QuizTrigger,
  QuizQuestion,
  QuizChoice,
  QuizAnswer,
  QuizReward,
  QuizResult,
  QuizCategory,
  PublicQuizQuestion,
} from "@/types/quiz";

import { drawWorldHistoryQuiz } from "@/data/quizzes/worldHistory";
import { drawAmericanHistoryQuiz } from "@/data/quizzes/americanHistory";
import { drawDrivingQuiz } from "@/data/quizzes/driving";
import { drawEconomicsQuiz } from "@/data/quizzes/economics";
import { drawRomanceQuiz } from "@/data/quizzes/romance";
import { drawMathematicsQuiz } from "@/data/quizzes/mathematics";
import { drawPsychologyQuiz } from "@/data/quizzes/psychology";
import { drawPoliticsQuiz } from "@/data/quizzes/politics";
import { drawCommonSenseQuiz } from "@/data/quizzes/commonSense";

/* ========================================
   최애뺏기! - 퀴즈 엔진
   서버 전용
======================================== */

type Item = QuizQuestion & {
  recommendedSeconds?: number;
  npcTaunt?: string;
};

/* 문제은행 연결 */

const draws: Record<QuizCategory, () => Item[]> = {
  worldHistory: drawWorldHistoryQuiz,
  americanHistory: drawAmericanHistoryQuiz,
  driving: drawDrivingQuiz,
  economics: drawEconomicsQuiz,
  romance: drawRomanceQuiz,
  mathematics: drawMathematicsQuiz,
  psychology: drawPsychologyQuiz,
  politics: drawPoliticsQuiz,
  commonSense: drawCommonSenseQuiz,
};

/* 기본 설정 */

export const QUESTION_COUNT = 5;
export const DEFAULT_SECONDS = 15;
export const PERFECT_BONUS = 10;

/* 퀴즈 진행 데이터 */

export interface QuizRun {
  sessionId: string;
  stageId: QuizTrigger["stageId"];
  triggerId: string;
  category: QuizCategory;
  items: Item[];
  answers: QuizAnswer[];
  expiresAt: number | null;
}

/* 제한시간 설정 */

function seconds(question: Item): number {
  return question.recommendedSeconds ?? DEFAULT_SECONDS;
}

/* ========================================
   역사 문제 보기 순서 랜덤
======================================== */

function shuffleHistory(item: Item): Item {
  const order = [0, 1, 2, 3];

  for (let i = 3; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [order[i], order[j]] = [order[j]!, order[i]!];
  }

  return {
    ...item,

    options: order.map(
      (i) => item.options[i]!
    ) as Item["options"],

    correctAnswer: (
      order.indexOf(item.correctAnswer - 1) + 1
    ) as QuizChoice,
  };
}

/* ========================================
   퀴즈 시작
======================================== */

export function startQuiz(
  trigger: QuizTrigger
): QuizRun {
  const { category, stageId, id } = trigger;

  const drawn = draws[category]();

  const items =
    category === "worldHistory" ||
    category === "americanHistory"
      ? drawn.map(shuffleHistory)
      : drawn;

  /* 문제 개수 및 중복 검사 */

  if (
    items.length !== QUESTION_COUNT ||
    new Set(items.map((q) => q.id)).size !==
      QUESTION_COUNT ||
    items.some(
      (q) =>
        q.category !== category ||
        q.options.length !== 4 ||
        ![1, 2, 3, 4].includes(q.correctAnswer)
    )
  ) {
    throw new Error("출제 데이터 오류: " + category);
  }

  return {
    sessionId: randomUUID(),
    stageId,
    triggerId: id,
    category,
    items,
    answers: [],
    expiresAt: Date.now() + seconds(items[0]!) * 1000,
  };
}

/* ========================================
   현재 문제 조회
   정답과 해설은 화면에 전달하지 않음
======================================== */

export function getCurrentQuestion(run: QuizRun) {
  const currentIndex = run.answers.length;

  const q = run.items[currentIndex];

  if (!q || run.expiresAt === null) {
    return null;
  }

  const question: PublicQuizQuestion = {
    id: q.id,
    category: q.category,
    difficulty: q.difficulty,
    question: q.question,
    options: [...q.options],
  };

  return {
    sessionId: run.sessionId,
    currentIndex,
    totalCount: run.items.length,
    timeLimit: seconds(q),
    expiresAt: run.expiresAt,
    question,
  };
}

/* ========================================
   정답 개수별 보상 및 페널티
======================================== */

function reward(count: number): QuizReward {
  return {
    turnChange: count === 0 ? 0 : count - 3,

    persuasionChange:
      count === 5 ? PERFECT_BONUS : 0,

    specialEnding: count === 0,

    ...(count === 0
      ? { endingId: "quiz_zero" }
      : {}),
  };
}

/* ========================================
   NPC 결과 대사
======================================== */

const reactions = [
  "훈수의 최후네요. 다음 판엔 검색창부터 켜세요.",

  "딱 하나요? 그 문제 출제자한테 감사하세요.",

  "두 개라… 아까 그 자신감은 어디 갔죠?",

  "세 개면 일단 얘기는 들어 볼게요.",

  "네 개? 잠깐, 틀린 거 하나만 다시 봐요.",

  "다 맞혔다고요? …그래서 아까 무슨 얘기 하셨죠?",
];

/* ========================================
   최종 결과 및 채점
======================================== */

export function getQuizResult(
  run: QuizRun
): QuizResult | null {
  if (run.answers.length !== QUESTION_COUNT) {
    return null;
  }

  const details = run.items.map((q, i) => {
    const selectedAnswer =
      run.answers[i]!.selectedAnswer;

    return {
      questionId: q.id,
      selectedAnswer,
      correctAnswer: q.correctAnswer,
      isCorrect: selectedAnswer === q.correctAnswer,
      explanation: q.explanation,
    };
  });

  const correctCount = details.filter(
    (d) => d.isCorrect
  ).length;

  return {
    sessionId: run.sessionId,
    category: run.category,
    totalCount: QUESTION_COUNT,
    correctCount,
    wrongCount: QUESTION_COUNT - correctCount,
    score: correctCount * 20,
    npcReaction: reactions[correctCount]!,
    reward: reward(correctCount),
    details,
  };
}

/* ========================================
   답안 제출
======================================== */

export function submitAnswer(
  run: QuizRun,
  answer: QuizAnswer
) {
  const q = run.items[run.answers.length];

  /* 종료된 퀴즈 검사 */

  if (!q || run.expiresAt === null) {
    throw new Error("이미 종료된 퀴즈입니다.");
  }

  /* 문제 순서 및 중복 제출 검사 */

  if (answer.questionId !== q.id) {
    throw new Error("현재 문제와 일치하지 않습니다.");
  }

  /* 시간 초과 검사 */

  const now = Date.now();

  const timedOut = now >= run.expiresAt;

  const selectedAnswer = timedOut
    ? null
    : answer.selectedAnswer;

  /* 유효한 답안인지 검사 */

  if (
    !timedOut &&
    (selectedAnswer == null ||
      ![1, 2, 3, 4].includes(selectedAnswer))
  ) {
    throw new Error("1~4번 중 하나를 선택하세요.");
  }

  /* 답안 저장 */

  run.answers.push({
    questionId: q.id,
    selectedAnswer,
  });

  /* 다음 문제 준비 */

  const next = run.items[run.answers.length];

  run.expiresAt = next
    ? now + seconds(next) * 1000
    : null;

  const isCorrect =
    selectedAnswer === q.correctAnswer;

  /* 제출 결과 반환 */

  return {
    timedOut,
    isCorrect,

    taunt: isCorrect
      ? null
      : q.npcTaunt ??
        "그 자신감은 어디서 나오신 거죠?",

    next: getCurrentQuestion(run),

    result: getQuizResult(run),
  };
}