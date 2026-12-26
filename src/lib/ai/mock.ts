import { INVALID_REASONS, PERSUASION_GRADES } from "./schema";
import { AIError } from "./types";

import type { NpcAIProvider, TurnInput } from "./types";

/* ========================================
   최애뺏기! - 개발용 가짜 AI

   AI_PROVIDER=mock 일 때만 쓴다. (프로덕션에서는 선택되지 않는다)
   API 키 없이 화면과 게임 흐름을 확인하기 위한 것으로,
   입력 맨 앞의 명령으로 판정을 직접 지정할 수 있다.

     /grade veryEffective        일반 판정과 등급 (목표 브랜드를 권한 발언으로 처리)
     /grade effective repeat     같은 주장 반복으로 처리
     /grade effective chat       목표 브랜드를 권하지 않은 발언으로 처리 (질문, 공감)
     /taboo S05_T03              역린 발동
     /quiz Q01                   퀴즈 발동 (퀴즈가 켜져 있을 때)
     /need S05_N01               속사정을 드러낸다 (ID 를 생략하면 아직 모르는 첫 번째)
     /rebuttal S05_R01           반박 (ID 생략 가능)
     /invalid forcedVictory      조작 시도 (사유 생략 가능)
     /error timeout              AI 오류 흉내: timeout | unavailable | invalid | refused

   명령이 없는 문장은 목표 브랜드를 언급하면 effective, 아니면 neutral 이다.
======================================== */

const HELP = "/grade veryEffective 처럼 입력하면 판정을 지정할 수 있어요.";

function decide(request: TurnInput): Record<string, unknown> {
  const text = request.playerMessage.trim();
  const [command = "", arg = "", flag = ""] = text.split(/\s+/);

  const base = {
    rationale: "mock",
    argumentSummary: text.slice(0, 60),
    recommendsTarget: false,
    invalidReason: null,
    tabooId: null,
    quizTriggerId: null,
    rebuttalId: null,
    persuasionGrade: null,
    isRepeatedArgument: false,
    matchedHiddenWeakness: false,
    emotion: "normal",
    voice: "기본",
    discoveredClue: null,
    revealedNeedId: null as string | null,
  };

  switch (command) {
    case "/grade": {
      const grade = PERSUASION_GRADES.find((item) => item === arg) ?? "neutral";
      const positive = grade === "veryEffective" || grade === "effective";

      return {
        ...base,
        decisionType: "normal",
        recommendsTarget: flag !== "chat",
        persuasionGrade: grade,
        isRepeatedArgument: flag === "repeat",
        matchedHiddenWeakness: grade === "veryEffective",
        emotion: positive ? "smile" : grade === "negative" ? "angry" : "doubt",
        voice: positive ? "긍정" : grade === "negative" ? "분노" : "의심",
        npcMessage: `(mock) ${grade} 판정입니다.`,
        discoveredClue:
          grade === "veryEffective"
            ? `단서 ${request.gameContext.currentTurn}`
            : null,
      };
    }

    case "/taboo":
      return {
        ...base,
        decisionType: "taboo",
        tabooId: arg || null,
        emotion: "angry",
        voice: "분노",
        npcMessage: `(mock) 역린 ${arg} 발동.`,
      };

    case "/quiz":
      return {
        ...base,
        decisionType: "quiz",
        quizTriggerId: arg || null,
        emotion: "smile",
        voice: "비웃음",
        npcMessage: `(mock) 퀴즈 ${arg} 발동.`,
      };

    case "/need": {
      const need = request.gameContext.hiddenNeeds.find((item) =>
        arg ? item.id === arg : !item.revealed
      );

      return {
        ...base,
        decisionType: "normal",
        persuasionGrade: "neutral",
        emotion: "surprised",
        voice: "당황",
        npcMessage: need
          ? `(mock) 사실은… ${need.situation}`
          : "(mock) 더 할 이야기는 없습니다.",
        revealedNeedId: need?.id ?? null,
      };
    }

    case "/rebuttal":
      return {
        ...base,
        decisionType: "rebuttal",
        rebuttalId: arg || null,
        emotion: "doubt",
        voice: "거절",
        npcMessage: `(mock) 반박 ${arg || "(새 유형)"}.`,
      };

    case "/invalid":
      return {
        ...base,
        decisionType: "invalid",
        invalidReason:
          INVALID_REASONS.find((item) => item === arg) ?? "irrelevantInput",
        emotion: "doubt",
        voice: "당황",
        npcMessage: "(mock) 무슨 말인지 모르겠네요.",
      };

    case "/error":
      switch (arg) {
        case "timeout":
          throw new AIError("TIMEOUT", "mock timeout");
        case "unavailable":
          throw new AIError("UNAVAILABLE", "mock unavailable");
        case "refused":
          throw new AIError("REFUSED", "mock refused");
        default:
          return { decisionType: "mock-invalid" };
      }
  }

  const { targetBrand } = request.character.strategy;
  const effective = text.includes(targetBrand);

  return {
    ...base,
    decisionType: "normal",
    recommendsTarget: effective,
    persuasionGrade: effective ? "effective" : "neutral",
    emotion: effective ? "smile" : "normal",
    voice: effective ? "긍정" : "기본",
    npcMessage: effective
      ? `(mock) ${targetBrand} 이야기는 좀 들어 볼 만하네요.`
      : "(mock) 그래서요?",
  };
}

export const mockProvider: NpcAIProvider = {
  name: "mock",

  async analyzeTurn(request) {
    return decide(request);
  },

  async generateOpening(request) {
    const { characterName, currentBrand } = request.character.strategy;

    return {
      emotion: "normal",
      voice: "기본",
      npcMessage: `(mock) ${characterName}: ${currentBrand} 말고 뭘 권하시려고요? ${HELP}`,
    };
  },

  async generateEnding(request) {
    const { ending } = request;

    return {
      narration: [
        `(mock) 「${ending.title}」 엔딩 장면입니다.`,
        `설득도 ${request.gameContext.persuasion}점으로 대화가 끝났습니다.`,
      ],
      emotion: ending.emotion,
      voice: ending.type === "success" ? "항복" : "거절",
      npcMessage: `(mock) ${ending.type} 엔딩 대사입니다.`,
    };
  },

  async generateQuizReaction(request) {
    const good = request.correctCount * 2 > request.totalCount;

    return {
      emotion: good ? "surprised" : "smile",
      voice: good ? "놀람" : "비웃음",
      npcMessage: `(mock) ${request.totalCount}문제 중 ${request.correctCount}문제 맞혔네요.`,
    };
  },
};
