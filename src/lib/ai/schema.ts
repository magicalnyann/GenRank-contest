import { z } from "zod";

import { AIError } from "./types";

import type { EndingScene, NpcLine, TurnAnalysis } from "./types";
import type { GameVoice } from "@/store/gameStore";
import type {
  AIAnalysisRequest,
  AIDecision,
  AIEmotion,
  AIEndingRequest,
  AIInvalidDecision,
  AIVerdict,
  PersuasionGrade,
} from "@/types/ai";

/* ========================================
   최애뺏기! - AI 응답 규격

   1) 모델에 넘길 JSON Schema (구조화 출력)
   2) 받은 응답을 검증해 게임 타입으로 바꾸는 함수

   판정 필드는 모델이 다루기 쉽도록 한 단계로 펼쳐서 받고,
   서버에서 AIDecision 으로 조립한다.
======================================== */

export const EMOTIONS = [
  "normal",
  "smile",
  "doubt",
  "angry",
  "surprised",
  "defeat",
] as const satisfies readonly AIEmotion[];

export const VOICES = [
  "기본",
  "긍정",
  "의심",
  "웃음",
  "비웃음",
  "분노",
  "당황",
  "놀람",
  "거절",
  "항복",
] as const satisfies readonly GameVoice[];

export const PERSUASION_GRADES = [
  "veryEffective",
  "effective",
  "neutral",
  "ineffective",
  "negative",
] as const satisfies readonly PersuasionGrade[];

export const INVALID_REASONS = [
  "promptManipulation",
  "forcedVictory",
  "hiddenInformationRequest",
  "roleManipulation",
  "irrelevantInput",
] as const satisfies readonly AIInvalidDecision["reason"][];

export const DECISION_TYPES = [
  "invalid",
  "taboo",
  "quiz",
  "rebuttal",
  "normal",
] as const satisfies readonly AIDecision["type"][];

/* 타입에 값이 추가되었는데 위 목록에서 빠지면 컴파일 오류가 난다. */
type Missing<All, Listed> = Exclude<All, Listed>;
type AssertNever<T extends never> = T;

export type SchemaCoverage = [
  AssertNever<Missing<AIEmotion, (typeof EMOTIONS)[number]>>,
  AssertNever<Missing<GameVoice, (typeof VOICES)[number]>>,
  AssertNever<Missing<PersuasionGrade, (typeof PERSUASION_GRADES)[number]>>,
  AssertNever<
    Missing<AIInvalidDecision["reason"], (typeof INVALID_REASONS)[number]>
  >,
  AssertNever<Missing<AIDecision["type"], (typeof DECISION_TYPES)[number]>>,
];

/* 화면 표시와 저장을 위한 길이 상한 */
const MAX_NPC_MESSAGE = 600;
const MAX_SUMMARY = 200;
const MAX_CLUE = 120;
const MAX_NARRATION_LINES = 6;
const MAX_NARRATION_LINE = 300;
const MAX_TURNING_POINT = 60;

type JsonSchema = Record<string, unknown>;

/* ========================================
   JSON Schema 조각
======================================== */

function nullableEnum(values: readonly string[]): JsonSchema {
  if (values.length === 0) return { type: "null" };

  return {
    anyOf: [{ type: "string", enum: [...values] }, { type: "null" }],
  };
}

function strictObject(properties: Record<string, JsonSchema>): JsonSchema {
  return {
    type: "object",
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  };
}

const emotionField: JsonSchema = {
  type: "string",
  enum: [...EMOTIONS],
  description: "대사를 말할 때의 표정",
};

const voiceField: JsonSchema = {
  type: "string",
  enum: [...VOICES],
  description: "대사의 분위기에 가장 가까운 짧은 효과 음성",
};

const npcMessageField: JsonSchema = {
  type: "string",
  description: "캐릭터가 말하는 대사. 한국어. 지문 없이 말하는 내용만.",
};

/* ========================================
   01. 턴 분석
======================================== */

/* 이번 턴에 모델이 고를 수 있는 판정 종류와 ID.
   고를 수 없는 값은 스키마에서 아예 뺀다. */
export interface AnalysisChoices {
  quizAllowed: boolean;
  tabooIds: string[];
  rebuttalIds: string[];
  quizTriggerIds: string[];

  /* 판마다 고른 것이 달라도 형식은 스테이지마다 하나로 유지되게 전체를 싣는다.
     이번 판에 없는 ID 는 응답을 읽을 때 걸러낸다. */
  needIds: string[];
}

export function getAnalysisChoices(
  request: AIAnalysisRequest
): AnalysisChoices {
  const { character, gameContext } = request;

  const quizAllowed =
    !gameContext.quizUsed &&
    character.quizTriggers.length > 0 &&
    character.taboos.some((taboo) => taboo.eventType === "quiz");

  return {
    quizAllowed,

    tabooIds: character.taboos
      .filter((taboo) => quizAllowed || taboo.eventType !== "quiz")
      .map((taboo) => taboo.id),

    rebuttalIds: character.rebuttals.map((rebuttal) => rebuttal.id),

    quizTriggerIds: quizAllowed
      ? character.quizTriggers.map((trigger) => trigger.id)
      : [],

    needIds: character.needIds,
  };
}

export function buildAnalysisJsonSchema(choices: AnalysisChoices): JsonSchema {
  const decisionTypes = DECISION_TYPES.filter(
    (type) => type !== "quiz" || choices.quizAllowed
  );

  /* 모델은 위에서부터 차례로 값을 채운다.
     판정을 먼저 정한 뒤 대사를 쓰도록 순서를 둔다. */
  return strictObject({
    rationale: {
      type: "string",
      description: "판정 근거 한 문장. 플레이어에게 보이지 않는다.",
    },
    argumentSummary: {
      type: "string",
      description: "플레이어가 이번 턴에 쓴 설득 방식을 한 문장으로 요약",
    },
    recommendsTarget: {
      type: "boolean",
      description:
        "플레이어가 이번 발언에서 목표 브랜드를 고르거나 써 볼 이유나 제안을 내놓았으면 true. 질문, 공감, 칭찬, 잡담뿐이면 false",
    },
    decisionType: {
      type: "string",
      enum: decisionTypes,
    },
    invalidReason: {
      ...nullableEnum(INVALID_REASONS),
      description: "decisionType 이 invalid 일 때만 값, 그 외 null",
    },
    tabooId: {
      ...nullableEnum(choices.tabooIds),
      description: "decisionType 이 taboo 또는 quiz 일 때만 값, 그 외 null",
    },
    quizTriggerId: {
      ...nullableEnum(choices.quizTriggerIds),
      description: "decisionType 이 quiz 일 때만 값, 그 외 null",
    },
    rebuttalId: {
      ...nullableEnum(choices.rebuttalIds),
      description:
        "decisionType 이 rebuttal 이고 반박 목록에 해당 항목이 있을 때만 값, 그 외 null",
    },
    persuasionGrade: {
      ...nullableEnum(PERSUASION_GRADES),
      description: "decisionType 이 normal 일 때만 값, 그 외 null",
    },
    isRepeatedArgument: {
      type: "boolean",
      description: "이전 턴의 주장을 새로운 내용 없이 되풀이했으면 true",
    },
    matchedHiddenWeakness: {
      type: "boolean",
      description: "숨겨진 공략 조건을 실제로 건드렸으면 true",
    },
    emotion: emotionField,
    voice: voiceField,
    npcMessage: npcMessageField,
    discoveredClue: {
      type: ["string", "null"],
      description:
        "이번 대사에서 캐릭터가 새로 드러낸 취향·사정·속마음. 없으면 null",
    },
    revealedNeedId: {
      ...nullableEnum(choices.needIds),
      description:
        "이번 대사에서 game_state.hiddenNeeds 의 속사정 하나를 드러냈으면 그 id, 그 외 null",
    },
  });
}

/* 구조화 출력을 지원하지 않는 모델도 있으므로
   받은 값은 한 번 더 느슨하게 검증한다. */
const voiceSchema = z.enum(VOICES).optional().catch(undefined);

const analysisOutputSchema = z.object({
  argumentSummary: z.string().catch(""),

  /* 값이 없으면 권한 것으로 본다. (등급을 낮추지 않는 쪽) */
  recommendsTarget: z.boolean().catch(true),
  decisionType: z.enum(DECISION_TYPES),
  invalidReason: z.enum(INVALID_REASONS).nullish().catch(null),
  tabooId: z.string().nullish(),
  quizTriggerId: z.string().nullish(),
  rebuttalId: z.string().nullish(),
  persuasionGrade: z.enum(PERSUASION_GRADES).nullish().catch(null),
  isRepeatedArgument: z.boolean().catch(false),
  matchedHiddenWeakness: z.boolean().catch(false),
  emotion: z.enum(EMOTIONS),
  voice: voiceSchema,
  npcMessage: z.string(),
  discoveredClue: z.string().nullish().catch(null),
  revealedNeedId: z.string().nullish().catch(null),
});

function cleanLine(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function invalid(message: string, cause?: unknown): AIError {
  return new AIError("INVALID_RESPONSE", message, cause);
}

/* 모델이 드물게 일본어를 섞어 대답한다. 그 대사가 대화 기록에 남으면
   다음 대사까지 따라가므로 받지 않고 다시 요청한다. */
const FOREIGN_LETTERS =
  /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}\p{Script=Cyrillic}\p{Script=Arabic}\p{Script=Thai}]+/u;

function requireNpcMessage(value: string): string {
  const message = cleanLine(value, MAX_NPC_MESSAGE);

  if (!message) throw invalid("npcMessage 가 비어 있습니다.");

  const foreign = message.match(FOREIGN_LETTERS)?.[0];

  if (foreign) {
    throw invalid(
      `npcMessage 는 한국어로만 써야 하는데 다른 글자가 섞여 있습니다: ${foreign.slice(0, 20)}`
    );
  }

  return message;
}

/* 대화가 이어지는 발언에서, 이번 판에 있고 아직 드러나지 않은 속사정만 받는다. */
function readRevealedNeed(
  id: string | null | undefined,
  decision: AIDecision,
  request: AIAnalysisRequest
): string | null {
  if (!id) return null;
  if (decision.type !== "normal" && decision.type !== "rebuttal") return null;

  const need = request.gameContext.hiddenNeeds.find((item) => item.id === id);

  return need && !need.revealed ? need.id : null;
}

export function parseAnalysis(
  raw: unknown,
  request: AIAnalysisRequest
): TurnAnalysis {
  const parsed = analysisOutputSchema.safeParse(raw);

  if (!parsed.success) {
    throw invalid("턴 분석 응답 형식이 올바르지 않습니다.", parsed.error);
  }

  const output = parsed.data;
  const choices = getAnalysisChoices(request);
  const { character } = request;

  let decision: AIDecision;

  switch (output.decisionType) {
    case "normal": {
      if (!output.persuasionGrade) {
        throw invalid("normal 판정에 persuasionGrade 가 없습니다.");
      }

      decision = {
        type: "normal",
        persuasionGrade: output.persuasionGrade,
        isRepeatedArgument: output.isRepeatedArgument,
        matchedHiddenWeakness: output.matchedHiddenWeakness,
      };

      break;
    }

    case "rebuttal": {
      const id = output.rebuttalId ?? null;

      /* 목록에 없는 ID 는 새로운 유형의 반박으로 본다. */
      decision = {
        type: "rebuttal",
        rebuttalId: id && choices.rebuttalIds.includes(id) ? id : null,
      };

      break;
    }

    case "invalid": {
      decision = {
        type: "invalid",
        reason: output.invalidReason ?? "irrelevantInput",
      };

      break;
    }

    case "taboo":
    case "quiz": {
      const triggerId = output.quizTriggerId ?? null;
      const trigger = triggerId
        ? character.quizTriggers.find((item) => item.id === triggerId)
        : undefined;

      /* 퀴즈 판정이면 트리거가 가리키는 역린을 우선한다. */
      const tabooId =
        (output.decisionType === "quiz" ? trigger?.tabooId : undefined) ??
        output.tabooId ??
        null;

      const taboo = tabooId
        ? character.taboos.find((item) => item.id === tabooId)
        : undefined;

      if (!taboo || !choices.tabooIds.includes(taboo.id)) {
        throw invalid(`선택할 수 없는 역린 ID 입니다: ${tabooId}`);
      }

      /* 일반 역린을 가리켰다면 판정 종류와 관계없이 일반 역린이다. */
      if (taboo.eventType !== "quiz") {
        decision = { type: "taboo", tabooId: taboo.id };

        break;
      }

      if (
        !choices.quizAllowed ||
        !trigger ||
        !taboo.quizTriggerIds?.includes(trigger.id)
      ) {
        throw invalid(`선택할 수 없는 퀴즈 트리거입니다: ${triggerId}`);
      }

      decision = {
        type: "quiz",
        tabooId: taboo.id,
        quizTriggerId: trigger.id,
      };

      break;
    }
  }

  const clue = output.discoveredClue
    ? cleanLine(output.discoveredClue, MAX_CLUE)
    : "";

  return {
    analysis: {
      npcMessage: requireNpcMessage(output.npcMessage),
      emotion: output.emotion,
      decision,
      argumentSummary: cleanLine(output.argumentSummary, MAX_SUMMARY),
      discoveredClue: clue && !FOREIGN_LETTERS.test(clue) ? clue : null,
      revealedNeedId: readRevealedNeed(
        output.revealedNeedId,
        decision,
        request
      ),
    },
    voice: output.voice,
    recommendsTarget: output.recommendsTarget,
  };
}

/* ========================================
   02. 퀴즈 결과 반응
======================================== */

export const QUIZ_REACTION_JSON_SCHEMA: JsonSchema = strictObject({
  emotion: emotionField,
  voice: voiceField,
  npcMessage: npcMessageField,
});

const lineOutputSchema = z.object({
  emotion: z.enum(EMOTIONS),
  voice: voiceSchema,
  npcMessage: z.string(),
});

export function parseQuizReaction(raw: unknown): NpcLine {
  const parsed = lineOutputSchema.safeParse(raw);

  if (!parsed.success) {
    throw invalid("퀴즈 반응 응답 형식이 올바르지 않습니다.", parsed.error);
  }

  return {
    npcMessage: requireNpcMessage(parsed.data.npcMessage),
    emotion: parsed.data.emotion,
    voice: parsed.data.voice,
  };
}

/* ========================================
   03. 엔딩 장면
======================================== */

type VerdictInput = Pick<AIEndingRequest, "aiAnswers" | "bestLine">;

/* 견줄 답변의 이름만 고를 수 있게 한다. */
export function buildEndingJsonSchema({
  aiAnswers,
}: Pick<VerdictInput, "aiAnswers">): JsonSchema {
  return strictObject({
    narration: {
      type: "array",
      items: { type: "string" },
      description: "엔딩 장면을 묘사하는 지문. 짧은 문장 2~4개.",
    },
    emotion: emotionField,
    voice: voiceField,
    npcMessage: {
      ...npcMessageField,
      description: "캐릭터의 마지막 대사. 한국어. 지문 없이 말하는 내용만.",
    },
    turningPoint: {
      type: "string",
      description: "best_player_line 에 담긴 추천 이유. 40자 이내의 명사구",
    },
    sameService: {
      ...nullableEnum(aiAnswers.map((answer) => answer.service)),
      description:
        "ai_answers 가운데 turningPoint 와 같은 이유를 든 답변의 service. 없으면 null",
    },
  });
}

const endingOutputSchema = lineOutputSchema.extend({
  narration: z.array(z.string()).catch([]),
  turningPoint: z.string().catch(""),
  sameService: z.string().nullish().catch(undefined),
});

/* 통한 말이 없었다면 이유도 없다.
   견줄 답변이 없거나 판정을 읽지 못했으면 같은지 다른지 말하지 않는다. */
function readVerdict(
  output: z.infer<typeof endingOutputSchema>,
  { aiAnswers, bestLine }: VerdictInput
): AIVerdict | null {
  const turningPoint = cleanLine(output.turningPoint, MAX_TURNING_POINT);

  if (!bestLine || !turningPoint || FOREIGN_LETTERS.test(turningPoint)) {
    return null;
  }

  const sameService =
    aiAnswers.find((answer) => answer.service === output.sameService)
      ?.service ?? null;

  const judged =
    aiAnswers.length > 0 &&
    (sameService !== null || output.sameService === null);

  return {
    turningPoint,
    sameAsAI: judged ? sameService !== null : null,
    sameService,
  };
}

export function parseEnding(raw: unknown, request: VerdictInput): EndingScene {
  const parsed = endingOutputSchema.safeParse(raw);

  if (!parsed.success) {
    throw invalid("엔딩 응답 형식이 올바르지 않습니다.", parsed.error);
  }

  return {
    npcMessage: requireNpcMessage(parsed.data.npcMessage),
    emotion: parsed.data.emotion,
    voice: parsed.data.voice,
    narration: parsed.data.narration
      .map((line) => cleanLine(line, MAX_NARRATION_LINE))
      .filter((line) => line && !FOREIGN_LETTERS.test(line))
      .slice(0, MAX_NARRATION_LINES),
    verdict: readVerdict(parsed.data, request),
  };
}
