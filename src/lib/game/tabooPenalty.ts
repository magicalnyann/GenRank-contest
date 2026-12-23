import type { AIDecision } from "../../types/ai";
import type { StageCharacterData, TabooHistory, TabooPenaltyResult } from "../../types/taboo";

type Trigger = Extract<AIDecision, {type: "quiz" | "taboo"}>;

export function clampScore(value: number) {
  if (!Number.isFinite(value)) throw new Error("INVALID_SCORE");
  return Math.max(0, Math.min(100, value));
}

// remainingTurns는 이번 대화의 기본 1턴을 이미 차감한 값이다.
export function applyTabooPenalty(
  character: StageCharacterData,
  decision: Trigger,
  state: {
    persuasion: number;
    remainingTurns: number;
    currentTurn: number;
    history: TabooHistory[];
  }
): TabooPenaltyResult & { history: TabooHistory[]; applied: boolean } {
  const { stageId, endings } = character.strategy;
  const t = character.taboos.find(x => x.id === decision.tabooId && x.stageId === stageId);
  if (!t) throw new Error("INVALID_TABOO_ID");
  const quiz = t.eventType === "quiz";
  if (quiz !== (decision.type === "quiz")) throw new Error("INVALID_QUIZ_ID");
  if (decision.type === "quiz" && !t.quizTriggerIds?.includes(decision.quizTriggerId)) {
    throw new Error("INVALID_QUIZ_ID");
  }
  const previous = state.history.find(h => h.tabooId === t.id);
  if (previous && (!t.repeatable || quiz)) {
    return { ...state, tabooId: t.id, applied: false, isGameOver: false, triggerQuiz: false };
  }
  const p = t.penalty;
  const special = t.eventType === "specialEnding";
  if (special && (endings.special.triggerTabooId !== t.id ||
      (p.endingId && p.endingId !== endings.special.id))) {
    throw new Error("INVALID_SPECIAL_ENDING");
  }
  const history = state.history.filter(h => h.tabooId !== t.id);
  history.push({
    stageId, tabooId: t.id, triggerCount: (previous?.triggerCount ?? 0) + 1,
    lastTriggeredTurn: state.currentTurn,
  });
  const isGameOver = special || t.eventType === "gameOver" || p.instantGameOver;
  return {
    history, applied: true, tabooId: t.id,
    persuasion: clampScore(state.persuasion + p.persuasionChange),
    remainingTurns: Math.max(0, state.remainingTurns + p.turnChange),
    isGameOver,
    ...(isGameOver ? {endingId: special ? endings.special.id : endings.failure.id} : {}),
    triggerQuiz: quiz && !isGameOver,
  };
}
