import { DEFAULT_SECONDS, getCurrentQuestion } from "@/lib/game/quizEngine";

import type { NpcLine } from "@/lib/ai/types";
import type { QuizRun } from "@/lib/game/quizEngine";
import type { AIEmotion } from "@/types/ai";
import type { PublicQuizQuestion, QuizResult, QuizSession } from "@/types/quiz";

/* ========================================
   최애뺏기! - 화면에 내보내는 퀴즈

   서버가 들고 있는 QuizRun 에는 정답과 해설이 들어 있다.
   화면(src/store/gameStore.ts, QuizModal)이 읽는 QuizSession 으로 바꿔 보낸다.
======================================== */

/* 글과 보기를 비워도 문제의 자리(id)와 보기 네 칸은 남긴다. */
function toPublicQuestion(
  item: QuizRun["items"][number],
  visible: boolean
): PublicQuizQuestion {
  return {
    id: item.id,
    category: item.category,
    difficulty: item.difficulty,
    question: visible ? item.question : "",
    options: visible ? [...item.options] : ["", "", "", ""],
  };
}

/* 정답과 해설은 싣지 않는다. 다 푼 뒤에 quizResult 로만 나간다.

   아직 차례가 아닌 문제는 내용을 비워 보낸다. 제한 시간이 흐르기 전에
   응답을 들여다보고 미리 찾아볼 수 없게 하기 위해서다.
   다 풀면 결과 화면의 해설에 쓰이므로 모두 채워 보낸다. */
export function toQuizSession(run: QuizRun): QuizSession {
  /* 다 풀었으면 null */
  const current = getCurrentQuestion(run);

  return {
    sessionId: run.sessionId,
    stageId: run.stageId,
    triggerId: run.triggerId,
    category: run.category,
    status: current ? "playing" : "finished",
    questions: run.items.map((item, index) =>
      toPublicQuestion(item, !current || index <= current.currentIndex)
    ),
    currentIndex: current?.currentIndex ?? run.items.length - 1,
    answers: run.answers,
    timeLimit: current?.timeLimit ?? DEFAULT_SECONDS,
    expiresAt: run.expiresAt,
  };
}

/* ========================================
   준비된 결과 반응

   AI 가 대사를 만들지 못했을 때 대신 쓰고,
   AI 에게는 말투를 맞출 참고용으로 넘긴다.
======================================== */

/* 맞힌 개수(0~5) 순서 */
const REACTION_LINES = [
  "전부 틀리셨네요. 훈수는 넣어 두시고, 하던 얘기나 마저 해 보세요.",
  "딱 하나요? 그 문제 출제자한테 감사하세요.",
  "두 개라… 아까 그 자신감은 어디 갔죠?",
  "세 개면 일단 얘기는 들어 볼게요.",
  "네 개? 잠깐, 틀린 거 하나만 다시 봐요.",
  "다 맞혔다고요? …그래서 아까 무슨 얘기 하셨죠?",
];

function reactionEmotion(correctCount: number, totalCount: number): AIEmotion {
  if (correctCount * 2 > totalCount + 1) return "surprised";
  if (correctCount * 2 >= totalCount) return "normal";

  return "smile";
}

export function preparedReaction(result: QuizResult): NpcLine {
  const { correctCount, totalCount } = result;

  return {
    npcMessage: REACTION_LINES[correctCount]!,
    emotion: reactionEmotion(correctCount, totalCount),
  };
}
