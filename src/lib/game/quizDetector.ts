import { getQuizTriggersByStage } from "@/data/taboos/quizTriggers";

import type { StageId } from "@/types/game";
import type {
  QuizTrigger,
  QuizTriggerResult,
} from "@/types/quiz";

/* ========================================
   최애뺏기! - 퀴즈 역린 감지 시스템
======================================== */

/* 채팅 문자열 정규화 */
export function normalizeMessage(message: string): string {
  return message
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

/* 키워드 포함 여부 확인 */
function containsKeyword(
  message: string,
  keywords: string[]
): boolean {
  return keywords.some((keyword) => {
    const normalized = normalizeMessage(keyword);

    return normalized.length > 0 &&
      message.includes(normalized);
  });
}

/* ========================================
   개별 퀴즈 발동 조건 검사
======================================== */

function matchesTrigger(
  message: string,
  trigger: QuizTrigger
): boolean {
  const hasKeyword = containsKeyword(
    message,
    trigger.keywords
  );

  const hasTopic = containsKeyword(
    message,
    trigger.topicKeywords
  );

  const hasProvocation = containsKeyword(
    message,
    trigger.provocationKeywords
  );

  /* 나무위키 특수 역린 */
  if (trigger.category === "commonSense") {
    const hasInsult = containsKeyword(message, [
      "나무위키충",
      "꺼무위키충",
      "꺼무충",
      "나무위키박사",
      "꺼무위키박사",
      "나무위키석학",
    ]);

    return hasInsult ||
      (hasKeyword && hasProvocation);
  }

  /* 일반 게임 관련 역린 */
  return hasKeyword && hasTopic && hasProvocation;
}

/* ========================================
   퀴즈 역린 감지
======================================== */

export function detectQuizTrigger(
  stageId: StageId,
  input: string
): QuizTriggerResult {
  const message = normalizeMessage(input);

  /* 빈 문자열 방지 */
  if (!message) {
    return { triggered: false };
  }

  /* 현재 스테이지의 트리거 조회 */
  const triggers = getQuizTriggersByStage(stageId);

  /* 일치하는 역린 검색 */
  for (const trigger of triggers) {
    if (matchesTrigger(message, trigger)) {
      return {
        triggered: true,
        trigger,
      };
    }
  }

  /* 조건 불충족 */
  return {
    triggered: false,
  };
}

/* ========================================
   퀴즈 발동 횟수 제한
======================================== */

export function canTriggerQuiz(
  stageId: StageId,
  input: string,
  currentAttempts: number,
  maxAttempts: number = 1
): QuizTriggerResult {
  /* 한 게임당 퀴즈 발동 횟수 제한 */
  if (currentAttempts >= maxAttempts) {
    return {
      triggered: false,
    };
  }

  return detectQuizTrigger(stageId, input);
}