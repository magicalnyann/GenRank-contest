import { PROOF_LIMIT } from "@/lib/game/allies";

import type { Ally } from "@/lib/game/allies";
import type { GameState as EngineState } from "@/lib/game/gameEngine";
import type { GenRankStageSnapshot } from "@/lib/genrank/types";
import type { GameChatMessage } from "@/store/gameStore";
import type {
  AICharacterData,
  AICharacterStrategy,
  AIChatMessage,
  AIEmotion,
  AIEndingContext,
  AIGameContext,
  AIHiddenNeed,
  AIQuizTriggerContext,
  AIRebuttalContext,
  AIServiceAnswer,
  AITabooContext,
  AITestimony,
} from "@/types/ai";
import type { StageNeed } from "@/types/need";
import type { QuizTrigger } from "@/types/quiz";
import type {
  StageCharacterData,
  StageEnding,
  StageRebuttal,
  Taboo,
} from "@/types/taboo";

/* ========================================
   최애뺏기! - AI 에게 넘길 데이터 만들기

   페널티 수치, 엔딩 조건, 도감 정보처럼
   판정에 필요 없는 값은 여기서 걸러낸다.
======================================== */

export function toAICharacterStrategy(
  character: StageCharacterData
): AICharacterStrategy {
  const strategy: Partial<StageCharacterData["strategy"]> = {
    ...character.strategy,
  };

  delete strategy.endings;

  return strategy as AICharacterStrategy;
}

export function toAITabooContext(taboo: Taboo): AITabooContext {
  return {
    id: taboo.id,
    title: taboo.title,
    level: taboo.level,
    eventType: taboo.eventType,
    triggerDescription: taboo.triggerDescription,
    triggerExamples: taboo.triggerExamples,
    safeExamples: taboo.safeExamples,
    npcReactions: taboo.npcReactions,
    reactionGuide: taboo.reactionGuide,
    emotion: taboo.emotion,
    quizTriggerIds: taboo.quizTriggerIds,
  };
}

function toAIRebuttalContext(rebuttal: StageRebuttal): AIRebuttalContext {
  return {
    id: rebuttal.id,
    title: rebuttal.title,
    triggerDescription: rebuttal.triggerDescription,
    triggerExamples: rebuttal.triggerExamples,
    safeExamples: rebuttal.safeExamples,
    npcReactions: rebuttal.npcReactions,
    reactionGuide: rebuttal.reactionGuide,
    emotion: rebuttal.emotion,
  };
}

function toAIQuizTriggerContext(trigger: QuizTrigger): AIQuizTriggerContext {
  return {
    id: trigger.id,
    stageId: trigger.stageId,
    tabooId: trigger.tabooId,
    title: trigger.title,
    category: trigger.category,
    keywords: trigger.keywords,
    topicKeywords: trigger.topicKeywords,
    provocationKeywords: trigger.provocationKeywords,
    npcReaction: trigger.npcReaction,
  };
}

export function toAICharacterData(
  character: StageCharacterData,
  quizTriggers: QuizTrigger[],
  needs: StageNeed[],
  options: { quizEnabled: boolean }
): AICharacterData {
  /* 우선순위가 높은 역린이 목록 위쪽에 오도록 정렬한다. */
  const taboos = character.taboos
    .filter((taboo) => options.quizEnabled || taboo.eventType !== "quiz")
    .sort((a, b) => b.priority - a.priority)
    .map(toAITabooContext);

  return {
    strategy: toAICharacterStrategy(character),
    taboos,
    rebuttals: character.rebuttals.map(toAIRebuttalContext),
    quizTriggers: options.quizEnabled
      ? quizTriggers.map(toAIQuizTriggerContext)
      : [],
    needIds: needs.map((need) => need.id),
  };
}

/* 이번 판에 고른 속사정만, 고른 순서대로 넘긴다. */
function toAIHiddenNeeds(
  state: EngineState,
  needs: StageNeed[]
): AIHiddenNeed[] {
  return (state.needIds ?? []).flatMap((id) => {
    const need = needs.find((item) => item.id === id);

    if (!need) return [];

    return [
      {
        id: need.id,
        situation: need.situation,
        revealWhen: need.revealWhen,
        solvedBy: need.solvedBy,
        revealed: state.foundNeedIds?.includes(need.id) ?? false,
      },
    ];
  });
}

export function toAIEndingContext(ending: StageEnding): AIEndingContext {
  return {
    id: ending.id,
    type: ending.type,
    title: ending.title,
    description: ending.description,
    aiDialogueGuide: ending.aiDialogueGuide,
    dialogueExamples: ending.dialogueExamples,
    emotion: ending.emotion,
  };
}

/* ========================================
   게임 진행 상태

   turnInProgress: 아직 판정하지 않은 턴을 진행 중이면 true.
   currentTurn 에 그 턴의 번호가 들어간다.
======================================== */

/* 소득 없이 이어진 최근 대화 수. 플레이어가 막히면 캐릭터가 먼저 사정을 꺼내게 하는 데 쓴다. */
function countStalledTurns(state: EngineState): number {
  const lastGain = state.turns.findLastIndex(({ analysis }) => {
    if (analysis.revealedNeedId) return true;

    const { decision } = analysis;

    return (
      decision.type === "normal" &&
      !decision.isRepeatedArgument &&
      decision.persuasionGrade !== "ineffective" &&
      decision.persuasionGrade !== "negative"
    );
  });

  return state.turns.length - 1 - lastGain;
}

/* 캐릭터가 순위나 AI 의 답변을 꺼낸 대사인지 */
const RANK_TALK = /GenRank|젠랭크|순위|\d+\s*위|AI/i;

/* 캐릭터가 마지막으로 순위 이야기를 한 뒤 지난 대화 수 */
export function countTurnsSinceRankTalk(
  conversation: Array<Pick<GameChatMessage, "role" | "content">>
): number {
  const lines = conversation.filter((message) => message.role === "npc");

  return (
    lines.length - 1 - lines.findLastIndex((line) => RANK_TALK.test(line.content))
  );
}

/* 이만큼 설득되면 캐릭터가 근거를 보여 달라고 한다. */
const PROOF_TALK_FROM = PROOF_LIMIT - 15;

export function buildGameContext(
  state: EngineState,
  character: StageCharacterData,
  needs: StageNeed[],
  currentEmotion: AIEmotion,
  options: {
    turnInProgress: boolean;
    conversation: Array<Pick<GameChatMessage, "role" | "content">>;
  }
): AIGameContext {
  const decisions = state.turns.map((turn) => turn.analysis.decision);

  const unique = (values: string[]) => [...new Set(values)];

  return {
    stageId: state.stageId,
    currentTurn: state.currentTurn + (options.turnInProgress ? 1 : 0),
    remainingTurns: state.remainingTurns,
    maxTurns: character.strategy.maxTurns,
    persuasion: state.persuasion,
    brandLoyalty: character.strategy.brandLoyalty,
    currentEmotion,
    triggeredTabooIds: state.history.map((item) => item.tabooId),

    triggeredRebuttalIds: unique(
      decisions.flatMap((decision) =>
        decision.type === "rebuttal" && decision.rebuttalId
          ? [decision.rebuttalId]
          : []
      )
    ),

    quizUsed: state.quizUsed,

    triggeredQuizIds: unique(
      decisions.flatMap((decision) =>
        decision.type === "quiz" ? [decision.quizTriggerId] : []
      )
    ),

    previousArguments: state.turns
      .map((turn) => turn.analysis.argumentSummary)
      .filter(Boolean),

    discoveredClues: unique(
      state.turns.flatMap((turn) =>
        turn.analysis.discoveredClue ? [turn.analysis.discoveredClue] : []
      )
    ),

    hiddenNeeds: toAIHiddenNeeds(state, needs),
    stalledTurns: countStalledTurns(state),

    attempt: state.attempt ?? 1,
    turnsSinceRankTalk: countTurnsSinceRankTalk(options.conversation),

    needsProof:
      state.proofRequired === true &&
      !state.allies?.length &&
      state.persuasion >= PROOF_TALK_FROM,
  };
}

/* ========================================
   AI 지원군

   플레이어가 내민 AI 서비스의 답변을 GenRank 가 잰 그대로 옮긴다.
======================================== */

export function toAITestimony(
  ally: Ally,
  snapshot: GenRankStageSnapshot
): AITestimony {
  return {
    service: ally.label,
    question: snapshot.question?.text ?? "",
    trials: ally.trials,
    mentions: ally.mentions,
    meanRank: ally.meanRank,
    ahead: ally.ahead,
    quote: ally.quote,
    week: snapshot.weekStart,
  };
}

/* 목표 브랜드가 나온 이번 주 답변의 발췌 */
export function toAIServiceAnswers(allies: Ally[]): AIServiceAnswer[] {
  return allies.flatMap((ally) =>
    ally.quote ? [{ service: ally.label, quote: ally.quote }] : []
  );
}

/* 화면용 대화 기록 → AI 용 대화 기록.
   첫 등장 대사는 0턴, 이후 플레이어 발언마다 턴이 1씩 늘어난다. */
export function toAIHistory(conversation: GameChatMessage[]): AIChatMessage[] {
  let turn = 0;

  return conversation.map((message) => {
    if (message.role === "player") turn += 1;

    return {
      role: message.role === "player" ? "user" : "assistant",
      content: message.content,
      turn,
      ...(message.emotion ? { emotion: message.emotion } : {}),
      ...(message.testimony
        ? { testimony: `${message.testimony.label}의 답변을 내밀었다.` }
        : {}),
    };
  });
}
