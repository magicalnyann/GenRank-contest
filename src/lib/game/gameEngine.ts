import type { AIAnalysisResult, AIGameStatus } from "../../types/ai";
import type { StageCharacterData, TabooHistory, EndingType } from "../../types/taboo";
import { applyTabooPenalty, clampScore } from "./tabooPenalty";

// 서버에서 관리하는 한 판의 상태. 캐릭터의 비공개 설정은 응답에 포함하지 않는다.
export interface GameState {
  stageId: StageCharacterData["strategy"]["stageId"];
  gameStatus: AIGameStatus;
  currentTurn: number;
  remainingTurns: number;
  persuasion: number;
  persuasionChange: number;
  history: TabooHistory[];
  discoveredIds: string[];
  triggeredTabooId: string | null;
  isNewDiscovery: boolean;
  quizTriggerId: string | null;
  quizUsed: boolean;
  endingId: string | null;
  endingType: EndingType | null;
  requestIds: string[];
  turns: Array<{playerMessage: string; analysis: AIAnalysisResult}>;
}

// 순서대로 매우 효과적, 효과적, 보통. 비효과적 0, 부정적 -5.
const points: Record<number, [number,number,number]> = {
  1:[12,8,2], 2:[14,9,2], 3:[17,11,2], 4:[20,13,2],
  5:[28,18,3], 6:[35,23,3], 7:[50,35,5],
};

export function createGame(c: StageCharacterData, discoveredIds: string[] = []): GameState {
  const {stageId, maxTurns, initialPersuasion} = c.strategy;
  if (!points[stageId] || !Number.isInteger(maxTurns) || maxTurns < 1) throw new Error("INVALID_STAGE");
  return {
    stageId, gameStatus:"playing", currentTurn:0, remainingTurns:maxTurns,
    persuasion:clampScore(initialPersuasion), persuasionChange:0,
    history:[], discoveredIds:[...new Set(discoveredIds)], triggeredTabooId:null,
    isNewDiscovery:false, quizTriggerId:null, quizUsed:false,
    endingId:null, endingType:null, requestIds:[], turns:[],
  };
}

function settle(s: GameState, c: StageCharacterData, before: number, forced?: EndingType) {
  s.persuasionChange = s.persuasion - before;
  if (s.quizTriggerId && !forced) {
    s.gameStatus = "quiz";
    return s;
  }
  const ending = forced ?? (s.persuasion >= 100 ? "success" : s.remainingTurns <= 0 ? "failure" : null);
  s.endingType = ending;
  s.endingId = ending ? c.strategy.endings[ending].id : null;
  s.gameStatus = ending === "special" ? "specialEnding" : ending ?? "playing";
  return s;
}

// API에서 검증된 AI 응답만 전달한다. 오류 발생 시 원본 상태는 그대로 유지된다.
export function applyTurn(
  state: GameState, c: StageCharacterData, requestId: string,
  playerMessage: string, analysis: AIAnalysisResult
): GameState {
  if (state.stageId !== c.strategy.stageId) throw new Error("INVALID_STAGE");
  if (!requestId.trim() || !playerMessage.trim()) throw new Error("INVALID_INPUT");
  if (state.requestIds.includes(requestId)) throw new Error("DUPLICATE_REQUEST");
  if (state.gameStatus === "quiz") throw new Error("QUIZ_IN_PROGRESS");
  if (state.gameStatus !== "playing") throw new Error("GAME_ALREADY_FINISHED");
  const s: GameState = {
    ...state, currentTurn:state.currentTurn+1, remainingTurns:state.remainingTurns-1,
    triggeredTabooId:null, isNewDiscovery:false,
    requestIds:[...state.requestIds,requestId],
    turns:[...state.turns,{playerMessage:playerMessage.trim(),analysis:structuredClone(analysis)}],
  };
  const d = analysis.decision;
  let forced: EndingType | undefined;
  switch (d.type) {
    case "normal": {
      const [veryEffective,effective,neutral] = points[s.stageId];
      const grades = new Map<string,number>([
        ["veryEffective",veryEffective],["effective",effective],["neutral",neutral],
        ["ineffective",0],["negative",-5],
      ]);
      const value = grades.get(d.persuasionGrade);
      if (value === undefined) throw new Error("INVALID_AI_RESPONSE");
      s.persuasion = clampScore(s.persuasion + (d.isRepeatedArgument ? Math.min(0,value) : value));
      break;
    }
    case "rebuttal": {
      if (d.rebuttalId !== null) {
        const r = c.rebuttals.find(x => x.id === d.rebuttalId);
        if (!r) throw new Error("INVALID_REBUTTAL_ID");
        s.persuasion = clampScore(s.persuasion + r.persuasionChange);
        s.remainingTurns = Math.max(0,s.remainingTurns + r.turnChange);
      }
      break;
    }
    case "invalid": break; // 조작 시도 등은 1턴 소비, 점수 변화 없음
    case "taboo":
    case "quiz": {
      if (d.type === "quiz" && s.quizUsed) {
        const known = c.taboos.some(t => t.stageId === s.stageId && t.eventType === "quiz" &&
          t.id === d.tabooId && t.quizTriggerIds?.includes(d.quizTriggerId));
        if (!known) throw new Error("INVALID_QUIZ_ID");
        break;
      }
      const p = applyTabooPenalty(c,d,s);
      if (!p.applied) break;
      s.persuasion = p.persuasion;
      s.remainingTurns = p.remainingTurns;
      s.history = p.history;
      s.triggeredTabooId = p.tabooId;
      s.isNewDiscovery = !s.discoveredIds.includes(p.tabooId);
      if (s.isNewDiscovery) s.discoveredIds = [...s.discoveredIds,p.tabooId];
      if (p.isGameOver) forced = p.endingId === c.strategy.endings.special.id ? "special" : "failure";
      if (p.triggerQuiz && d.type === "quiz") {
        s.quizUsed = true;
        s.quizTriggerId = d.quizTriggerId;
      }
      break;
    }
    default: throw new Error("INVALID_AI_RESPONSE");
  }
  return settle(s,c,state.persuasion,forced);
}

// 서버 채점 결과를 게임 보상으로 변환한 뒤 호출. 퀴즈 점수 자체를 그대로 넣지 않는다.
export function finishQuiz(
  state: GameState, c: StageCharacterData, triggerId: string, persuasionDelta: number
): GameState {
  if (state.stageId !== c.strategy.stageId) throw new Error("INVALID_STAGE");
  if (state.gameStatus !== "quiz" || state.quizTriggerId !== triggerId) throw new Error("INVALID_QUIZ_ID");
  if (!Number.isSafeInteger(persuasionDelta)) throw new Error("INVALID_SCORE");
  return settle({
    ...state, quizTriggerId:null, triggeredTabooId:null, isNewDiscovery:false,
    persuasion:clampScore(state.persuasion + persuasionDelta),
  },c,state.persuasion);
}
