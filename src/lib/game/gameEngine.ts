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
  // 이번 판의 속사정과 그중 플레이어가 알아낸 것. 기능 추가 전에 시작한 판에는 없다.
  needIds?: string[];
  foundNeedIds?: string[];
  revealedNeedId?: string | null;
  quizTriggerId: string | null;
  quizUsed: boolean;
  endingId: string | null;
  endingType: EndingType | null;
  requestIds: string[];
  turns: Array<{playerMessage: string; analysis: AIAnalysisResult}>;
}

// 순서대로 매우 효과적, 효과적, 보통. 비효과적 0, 부정적 -5.
// 뒤로 갈수록 허용되는 실수가 줄어든다. 대화가 짧은 스테이지는 같은 말을 되풀이할 일이 적어
// 점수가 크면 오히려 쉬워지므로, 5부터는 "효과적"만으로는 100에 닿지 않게 했다.
// "매우 효과적"이 5는 일곱 번 가운데 한 번, 6은 다섯 번 가운데 두 번, 7은 세 번 가운데 두 번 필요하다.
// 6은 나머지 세 번이 모두 "효과적"이어야 두 번으로 100이 되고, 한 번이라도 헛되면 세 번이 필요하다.
// 바꾼 뒤에는 npm run test:live -- balance 로 확인한다.
export const PERSUASION_POINTS: Record<number, [number,number,number]> = {
  1:[16,11,4], 2:[16,11,3], 3:[16,11,3], 4:[20,12,3],
  5:[25,13,3], 6:[29,14,3], 7:[40,25,5],
};

export function createGame(
  c: StageCharacterData, discoveredIds: string[] = [], needIds: string[] = []
): GameState {
  const {stageId, maxTurns, initialPersuasion} = c.strategy;
  if (!PERSUASION_POINTS[stageId] || !Number.isInteger(maxTurns) || maxTurns < 1) throw new Error("INVALID_STAGE");
  return {
    stageId, gameStatus:"playing", currentTurn:0, remainingTurns:maxTurns,
    persuasion:clampScore(initialPersuasion), persuasionChange:0,
    history:[], discoveredIds:[...new Set(discoveredIds)], triggeredTabooId:null,
    isNewDiscovery:false, needIds:[...new Set(needIds)], foundNeedIds:[], revealedNeedId:null,
    quizTriggerId:null, quizUsed:false,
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
    triggeredTabooId:null, isNewDiscovery:false, revealedNeedId:null,
    requestIds:[...state.requestIds,requestId],
    turns:[...state.turns,{playerMessage:playerMessage.trim(),analysis:structuredClone(analysis)}],
  };
  const needId = analysis.revealedNeedId;
  // 이번 판에 없는 속사정이나 이미 알아낸 것은 무시한다. 점수에는 영향을 주지 않는다.
  if (needId && s.needIds?.includes(needId) && !s.foundNeedIds?.includes(needId)) {
    s.revealedNeedId = needId;
    s.foundNeedIds = [...(s.foundNeedIds ?? []),needId];
  }
  const d = analysis.decision;
  let forced: EndingType | undefined;
  switch (d.type) {
    case "normal": {
      const [veryEffective,effective,neutral] = PERSUASION_POINTS[s.stageId];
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
    ...state, quizTriggerId:null, triggeredTabooId:null, isNewDiscovery:false, revealedNeedId:null,
    persuasion:clampScore(state.persuasion + persuasionDelta),
  },c,state.persuasion);
}
