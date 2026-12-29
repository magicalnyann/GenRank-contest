import type { AIAnalysisResult, AIGameStatus, AIVerdict } from "../../types/ai";
import type { StageCharacterData, TabooHistory, GameOutcome } from "../../types/taboo";
import { MAX_ALLIES, PROOF_LIMIT } from "./allies";
import { applyTabooPenalty, clampScore } from "./tabooPenalty";

// 발언에 붙인 AI 지원군. 점수는 이번 주 GenRank 데이터에서 온다. (allies.ts)
export interface AllySupport {
  modelId: string;
  points: number;
}

// 한 턴에 설득도가 바뀐 까닭. words + ally - held = persuasionChange
export interface TurnGain {
  words: number; // 플레이어의 말로 바뀐 점수. 역린과 반박의 감점도 여기에 든다.
  ally: number;  // 지원군으로 오른 점수
  held: number;  // 지원군을 부르지 않아 막힌 점수
}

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
  // 히든 엔딩이 열리면 서버가 endingId 만 바꾼다. endingType 은 success 로 남는다. (gameService.ts)
  endingId: string | null;
  endingType: GameOutcome | null;
  requestIds: string[];
  turns: Array<{playerMessage: string; analysis: AIAnalysisResult; gain?: TurnGain}>;
  // 이번 주 GenRank 데이터로 정한 조건과 지금까지 부른 지원군. 이 규칙 전에 시작한 판에는 없다.
  startBonus?: number;
  proofRequired?: boolean;
  allies?: Array<AllySupport & {turn: number}>;
  turnGain?: TurnGain | null;
  // 이 스테이지에 몇 번째 도전하는지. NPC 의 태도에만 쓴다.
  attempt?: number;
  // 끝난 판에서 무엇이 마음을 움직였는지. 엔진은 계산하지 않고 결과 화면을 위해 담아 두기만 한다.
  verdict?: AIVerdict | null;
}

// GenRank 데이터가 정하는 한 판의 조건
export interface GameSetup {
  startBonus: number;
  proofRequired: boolean;
}

// 순서대로 매우 효과적, 효과적, 보통. 비효과적 0, 부정적 -5.
// 뒤로 갈수록 허용되는 실수가 줄어든다. 대화가 짧은 스테이지는 같은 말을 되풀이할 일이 적어
// 점수가 크면 오히려 쉬워지므로, 5부터는 "효과적"만으로는 100에 닿지 않게 했다.
// 여기에 AI 지원군의 점수(한 번에 2~10점, 한 판에 두 번)와 시작 점수(0~11점)가 더해진다.
// 대화가 짧은 6과 7은 그 비중이 커서, 지원군을 넣기 전보다 말의 점수를 낮춰 잡았다.
// 바꾼 뒤에는 npm run test:live -- balance 로 확인한다.
export const PERSUASION_POINTS: Record<number, [number,number,number]> = {
  1:[16,11,4], 2:[16,11,3], 3:[16,11,3], 4:[20,13,3],
  5:[26,13,3], 6:[26,12,3], 7:[34,20,4],
};

export function createGame(
  c: StageCharacterData, discoveredIds: string[] = [], needIds: string[] = [],
  setup: GameSetup = {startBonus:0, proofRequired:false}
): GameState {
  const {stageId, maxTurns, initialPersuasion} = c.strategy;
  if (!PERSUASION_POINTS[stageId] || !Number.isInteger(maxTurns) || maxTurns < 1) throw new Error("INVALID_STAGE");
  return {
    stageId, gameStatus:"playing", currentTurn:0, remainingTurns:maxTurns,
    persuasion:clampScore(initialPersuasion + setup.startBonus), persuasionChange:0,
    startBonus:setup.startBonus, proofRequired:setup.proofRequired, allies:[], turnGain:null,
    history:[], discoveredIds:[...new Set(discoveredIds)], triggeredTabooId:null,
    isNewDiscovery:false, needIds:[...new Set(needIds)], foundNeedIds:[], revealedNeedId:null,
    quizTriggerId:null, quizUsed:false,
    endingId:null, endingType:null, requestIds:[], turns:[],
  };
}

function settle(s: GameState, c: StageCharacterData, before: number, forced?: GameOutcome) {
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

// 지원군을 한 번도 부르지 않았으면 설득도를 PROOF_LIMIT 에서 멈춘다. 막힌 점수를 돌려준다.
function holdAtProofLimit(s: GameState): number {
  if (!s.proofRequired || s.allies?.length || s.persuasion <= PROOF_LIMIT) return 0;
  const held = s.persuasion - PROOF_LIMIT;
  s.persuasion = PROOF_LIMIT;
  return held;
}

// 지원군을 부를 수 있는 판정인지. 역린, 퀴즈, 조작 시도, 무례한 말에 붙인 지원군은 쓰지 않고 남긴다.
function acceptsAlly(d: AIAnalysisResult["decision"]): boolean {
  return d.type === "rebuttal" || (d.type === "normal" && d.persuasionGrade !== "negative");
}

// API에서 검증된 AI 응답만 전달한다. 오류 발생 시 원본 상태는 그대로 유지된다.
export function applyTurn(
  state: GameState, c: StageCharacterData, requestId: string,
  playerMessage: string, analysis: AIAnalysisResult, support: AllySupport | null = null
): GameState {
  if (state.stageId !== c.strategy.stageId) throw new Error("INVALID_STAGE");
  if (!requestId.trim() || !playerMessage.trim()) throw new Error("INVALID_INPUT");
  if (state.requestIds.includes(requestId)) throw new Error("DUPLICATE_REQUEST");
  if (state.gameStatus === "quiz") throw new Error("QUIZ_IN_PROGRESS");
  if (state.gameStatus !== "playing") throw new Error("GAME_ALREADY_FINISHED");
  if (support && ((state.allies?.length ?? 0) >= MAX_ALLIES ||
      state.allies?.some(x => x.modelId === support.modelId))) throw new Error("INVALID_ALLY");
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
  let forced: GameOutcome | undefined;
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
  const words = s.persuasion - state.persuasion;
  const beforeAlly = s.persuasion;
  if (support && acceptsAlly(d)) {
    s.persuasion = clampScore(s.persuasion + support.points);
    s.allies = [...(s.allies ?? []),{...support,turn:s.currentTurn}];
  }
  const ally = s.persuasion - beforeAlly;
  s.turnGain = {words, ally, held:holdAtProofLimit(s)};
  s.turns = s.turns.map((t,i) => i === s.turns.length-1 ? {...t,gain:s.turnGain!} : t);
  return settle(s,c,state.persuasion,forced);
}

// 서버 채점 결과를 게임 보상으로 변환한 뒤 호출. 퀴즈 점수 자체를 그대로 넣지 않는다.
export function finishQuiz(
  state: GameState, c: StageCharacterData, triggerId: string, persuasionDelta: number
): GameState {
  if (state.stageId !== c.strategy.stageId) throw new Error("INVALID_STAGE");
  if (state.gameStatus !== "quiz" || state.quizTriggerId !== triggerId) throw new Error("INVALID_QUIZ_ID");
  if (!Number.isSafeInteger(persuasionDelta)) throw new Error("INVALID_SCORE");
  const s: GameState = {
    ...state, quizTriggerId:null, triggeredTabooId:null, isNewDiscovery:false, revealedNeedId:null,
    persuasion:clampScore(state.persuasion + persuasionDelta),
  };
  const words = s.persuasion - state.persuasion;
  s.turnGain = {words, ally:0, held:holdAtProofLimit(s)};
  return settle(s,c,state.persuasion);
}
