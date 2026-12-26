import { randomUUID } from "node:crypto";

import {
  applyTurn,
  finishQuiz,
  type GameState,
} from "./gameEngine";

import type { StageCharacterData } from "@/types/taboo";
import type { AIAnalysisResult } from "@/types/ai";

import {
  getQuizTriggerById,
} from "@/data/taboos/quizTriggers";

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
   최애뺏기! 퀴즈 엔진
   STAGE 05 - 방구석 석학
   서버 전용
======================================== */

/* ========================================
   01. 퀴즈 문제 타입
======================================== */

type Item = QuizQuestion & {
  recommendedSeconds?: number;
  npcTaunt?: string;
};

/* ========================================
   02. 분야별 문제은행 연결
======================================== */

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

/* ========================================
   03. 퀴즈 기본 설정
======================================== */

export const QUESTION_COUNT = 5;

export const DEFAULT_SECONDS = 15;

export const PERFECT_BONUS = 40;

/* ========================================
   04. 퀴즈 진행 상태
======================================== */

export interface QuizRun {
  sessionId: string;

  stageId: QuizTrigger["stageId"];

  triggerId: string;

  category: QuizCategory;

  items: Item[];

  answers: QuizAnswer[];

  expiresAt: number | null;
}

/* ========================================
   05. 문제별 제한 시간
======================================== */

function seconds(question: Item): number {
  return question.recommendedSeconds ?? DEFAULT_SECONDS;
}

/* ========================================
   06. 역사 문제 보기 순서 랜덤
======================================== */

function shuffleHistory(item: Item): Item {
  const order = [0, 1, 2, 3];

  for (let i = 3; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [order[i], order[j]] = [
      order[j]!,
      order[i]!,
    ];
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
   07. 퀴즈 시작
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

  /* 문제 데이터 검증 */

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
    throw new Error(
      "출제 데이터 오류: " + category
    );
  }

  return {
    sessionId: randomUUID(),

    stageId,

    triggerId: id,

    category,

    items,

    answers: [],

    expiresAt:
      Date.now() + seconds(items[0]!) * 1000,
  };
}

/* ========================================
   08. 현재 문제 조회
   정답과 해설은 클라이언트에 미전송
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
   09. 정답 개수별 설득 점수

   0개 : -30
   1개 : -20
   2개 : -10
   3개 : +15
   4개 : +30
   5개 : +40

   퀴즈 진행 중 추가 턴 차감 없음
======================================== */

function reward(count: number): QuizReward {
  const delta = [
    -30,
    -20,
    -10,
    15,
    30,
    PERFECT_BONUS,
  ];

  return {
    turnChange: 0,

    persuasionChange: delta[count]!,

    specialEnding: false,
  };
}

/* ========================================
   10. 최종 결과 및 채점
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

      isCorrect:
        selectedAnswer === q.correctAnswer,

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

    wrongCount:
      QUESTION_COUNT - correctCount,

    score: correctCount * 20,

    // 실제 NPC 결과 대사는 AI API에서 생성

    npcReaction: "",

    reward: reward(correctCount),

    details,
  };
}

/* ========================================
   11. 답안 제출 및 시간 초과 처리
======================================== */

export function submitAnswer(
  run: QuizRun,
  answer: QuizAnswer
) {
  const q = run.items[run.answers.length];

  if (!q || run.expiresAt === null) {
    throw new Error(
      "이미 종료된 퀴즈입니다."
    );
  }

  /* 현재 문제 ID 검증 */

  if (answer.questionId !== q.id) {
    throw new Error(
      "현재 문제와 일치하지 않습니다."
    );
  }

  /* 서버 시간 기준 제한 시간 검사 */

  const now = Date.now();

  const timedOut = now >= run.expiresAt;

  const selectedAnswer = timedOut
    ? null
    : answer.selectedAnswer;

  /* 객관식 답안 검증 */

  if (
    !timedOut &&
    (selectedAnswer == null ||
      ![1, 2, 3, 4].includes(selectedAnswer))
  ) {
    throw new Error(
      "1~4번 중 하나를 선택하세요."
    );
  }

  /* 답안 기록 */

  run.answers.push({
    questionId: q.id,
    selectedAnswer,
  });

  /* 다음 문제 */

  const next = run.items[run.answers.length];

  run.expiresAt = next
    ? now + seconds(next) * 1000
    : null;

  const isCorrect =
    selectedAnswer === q.correctAnswer;

  return {
    timedOut,

    isCorrect,

    // NPC 도발 대사는 추후 AI 생성

    taunt: null,

    next: getCurrentQuestion(run),

    result: getQuizResult(run),
  };
}

/* ========================================
   12. 게임 엔진 통합 상태

   정답이 포함되어 있으므로 서버 전용
======================================== */

export type QuizGameState = GameState & {
  quizRun?: QuizRun | null;
};

/* ========================================
   13. AI 판정 → 게임 엔진 → 퀴즈 발동

   일반 대화와 퀴즈 분기 통합
======================================== */

export function applyGameTurn(
  state: QuizGameState,
  character: StageCharacterData,
  requestId: string,
  playerMessage: string,
  analysis: AIAnalysisResult
) {
  /* 기존 게임 엔진 실행 */

  const next = applyTurn(
    state,
    character,
    requestId,
    playerMessage,
    analysis
  );

  let quizRun: QuizRun | null = null;

  /* 방구석 석학 역린 발동 */

  if (next.gameStatus === "quiz") {
    const trigger = getQuizTriggerById(
      next.quizTriggerId ?? ""
    );

    /* 트리거 및 스테이지 검증 */

    if (
      !trigger ||
      trigger.stageId !== next.stageId ||
      trigger.tabooId !== next.triggeredTabooId
    ) {
      throw new Error("INVALID_QUIZ_ID");
    }

    /* 해당 분야 문제 5개 출제 */

    quizRun = startQuiz(trigger);
  }

  return {
    state: {
      ...next,
      quizRun,
    },

    question: quizRun
      ? getCurrentQuestion(quizRun)
      : null,
  };
}

/* ========================================
   14. 퀴즈 답변 → 채점 → 보상 → 복귀

   quizSessionId는 게임 세션 ID와 별개
======================================== */

export function submitGameAnswer(
  state: QuizGameState,
  character: StageCharacterData,
  quizSessionId: string,
  answer: QuizAnswer
) {
  const run = state.quizRun;

  /* 퀴즈 세션 및 캐릭터 검증 */

  if (
    !run ||
    state.gameStatus !== "quiz" ||
    !state.quizUsed ||
    state.stageId !== character.strategy.stageId ||
    run.stageId !== state.stageId ||
    run.triggerId !== state.quizTriggerId ||
    run.sessionId !== quizSessionId
  ) {
    throw new Error("INVALID_QUIZ_ID");
  }

  /* 기존 상태 보호 */

  const copy: QuizRun = {
    ...run,

    answers: [...run.answers],
  };

  /* 답안 채점 */

  const graded = submitAnswer(copy, answer);

  const result = graded.result;

  /* ====================================
     퀴즈 종료 여부에 따른 분기
  ==================================== */

  const updated: QuizGameState = result
    ? {
        /* 5문제 완료 후 설득 점수 반영 */

        ...finishQuiz(
          state,
          character,
          run.triggerId,
          result.reward.persuasionChange
        ),

        quizRun: null,
      }
    : {
        /* 다음 문제 진행 */

        ...state,

        quizRun: copy,

        persuasionChange: 0,

        triggeredTabooId: null,

        isNewDiscovery: false,
      };

  return {
    state: updated,

    question: graded.next,

    timedOut: graded.timedOut,

    isCorrect: graded.isCorrect,

    result,
  };
}