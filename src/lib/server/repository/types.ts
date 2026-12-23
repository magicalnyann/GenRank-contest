import type { GameState as EngineState } from "@/lib/game/gameEngine";
import type { QuizRun } from "@/lib/game/quizEngine";
import type { GenRankStageSnapshot } from "@/lib/genrank/types";
import type { GameChatMessage, GameVoice } from "@/store/gameStore";
import type {
  AIEmotion,
  AIEventType,
  PersuasionGrade,
} from "@/types/ai";
import type { StageId } from "@/types/game";
import type { QuizChoice, QuizResult } from "@/types/quiz";
import type { EndingType } from "@/types/taboo";

/* ========================================
   최애뺏기! - 게임 저장소

   세션, 사용자 기록(도감·결과), 사용량 한도, GenRank 스냅샷을 한곳에서 다룬다.
   구현은 메모리(개발·테스트)와 Supabase(배포) 두 가지다.
   전부 JSON 으로 직렬화할 수 있는 값만 주고받는다.
======================================== */

/* 화면에 표시 중인 NPC 의 마지막 대사 */
export interface SessionNpcLine {
  message: string;
  emotion: AIEmotion;
  eventType: AIEventType;
  voice?: GameVoice;
}

/* 방금 채점한 퀴즈 답안. 같은 제출이 다시 오면 그대로 돌려준다. */
export interface QuizAnswerRecord {
  requestId: string;
  questionId: string;
  selectedAnswer: QuizChoice | null;
  isCorrect: boolean;
  timedOut: boolean;
  taunt: string | null;
}

/* 한 판에서 진행한 퀴즈. run 에는 정답이 들어 있으므로 응답에 그대로 싣지 않는다. */
export interface SessionQuiz {
  run: QuizRun;
  lastAnswer: QuizAnswerRecord | null;
  result: QuizResult | null;
}

export interface GameSession {
  id: string;

  /* 익명 사용자 ID. 판을 시작할 때 정해지고 바뀌지 않는다. */
  userId: string;

  stageId: StageId;

  /* 게임 엔진 상태. 점수, 턴, 역린 기록, 턴별 AI 판정이 들어 있다.
     state.requestIds 의 마지막 값이 가장 최근에 처리한 채팅 요청이다. */
  state: EngineState;

  /* 화면 복구용 대화 기록 */
  conversation: GameChatMessage[];

  npc: SessionNpcLine;

  /* 엔딩 연출 문장. 게임이 끝나기 전에는 null */
  endingNarration: string[] | null;

  quiz: SessionQuiz | null;

  /* 판을 시작할 때 고정한 GenRank 데이터. 받아 둔 데이터가 없었으면 null.
     판이 끝날 때까지 바뀌지 않으므로 도중에 새 주간이 나와도 영향을 받지 않는다. */
  genRank: GenRankStageSnapshot | null;

  createdAt: number;

  lastActivityAt: number;

  expiresAt: number;

  /* 엔딩이 나왔거나 플레이어가 포기한 시각 */
  finishedAt: number | null;

  /* 플레이어가 도중에 포기한 판 */
  abandoned: boolean;

  /* 저장할 때마다 1씩 증가. 동시 수정 감지에 쓴다. */
  version: number;
}

/* ========================================
   세션을 저장하면서 함께 남기는 기록
======================================== */

/* 대화 한 턴의 판정 기록 (난이도·프롬프트 조정용) */
export interface TurnRecord {
  turn: number;
  playerMessage: string;
  npcMessage: string;
  emotion: AIEmotion;
  decisionType: AIEventType;
  persuasionGrade: PersuasionGrade | null;
  tabooId: string | null;
  rebuttalId: string | null;
  quizTriggerId: string | null;
  persuasionBefore: number;
  persuasionAfter: number;
}

/* 끝난 판의 결과. 랭킹과 통계의 근거가 된다. */
export interface OutcomeRecord {
  outcome: EndingType;
  endingId: string;
  turnsUsed: number;
  maxTurns: number;
  finalPersuasion: number;
  tabooCount: number;
  quizCorrect: number | null;
  durationMs: number;
}

export interface SaveEffects {
  turn?: TurnRecord;

  /* 이번에 발동한 역린. 사용자의 역린 도감에 기록한다. */
  tabooId?: string;

  /* 이번에 게임이 끝났을 때의 결과. 엔딩 도감에도 기록한다. */
  outcome?: OutcomeRecord;
}

/* ========================================
   조회 결과
======================================== */

export interface PlayerContext {
  /* 이 사용자가 지금까지 발견한 역린 */
  discoveredTabooIds: string[];

  /* 이 스테이지를 이전에 시작한 횟수 */
  previousAttempts: number;
}

export interface CollectionRecord {
  id: string;
  stageId: StageId;

  /* 처음 기록된 판 */
  firstSessionId: string | null;

  count: number;
  firstAt: number;
}

export interface StageRecord {
  stageId: StageId;
  plays: number;
  successes: number;

  /* 성공한 판 중 가장 적게 쓴 대화 횟수 */
  bestTurns: number | null;
}

export interface PlayerProgress {
  taboos: CollectionRecord[];
  endings: CollectionRecord[];
  stages: StageRecord[];
}

export interface RankingRow {
  userId: string;
  turnsUsed: number;
  durationMs: number;
  finalPersuasion: number;
  achievedAt: number;
}

export interface StageStatsRow {
  stageId: StageId;
  plays: number;
  successes: number;
  failures: number;
  specials: number;
  averageSuccessTurns: number | null;
}

/* ========================================
   저장소 인터페이스
======================================== */

export interface GameRepository {
  readonly kind: "memory" | "supabase";

  /* 사용자를 등록(또는 마지막 접속 시각 갱신)하고 시작에 필요한 기록을 돌려준다. */
  beginPlayer(userId: string, stageId: StageId): Promise<PlayerContext>;

  /* bucket 의 사용량을 amount 만큼 늘린다.
     늘린 뒤의 값이 limit 을 넘게 되면 늘리지 않고 false 를 돌려준다. */
  takeQuota(
    bucket: string,
    limit: number,
    ttlMs: number,
    amount?: number
  ): Promise<boolean>;

  createSession(session: GameSession): Promise<void>;

  getSession(id: string): Promise<GameSession | null>;

  /* session.version 이 저장된 값과 같을 때만 저장하고 version 을 올린다.
     다른 요청이 먼저 수정했다면 아무것도 바꾸지 않고 false 를 돌려준다.
     effects 는 세션 저장과 한 번에(전부 또는 전무) 기록된다. */
  saveSession(session: GameSession, effects?: SaveEffects): Promise<boolean>;

  getProgress(userId: string): Promise<PlayerProgress>;

  /* 스테이지별 성공 기록. 사용자마다 가장 좋은 기록 하나만,
     적은 대화 횟수 → 짧은 시간 순으로 정렬한다. */
  getRanking(stageId: StageId, limit: number): Promise<RankingRow[]>;

  getStats(): Promise<StageStatsRow[]>;

  /* cutoff 이전에 마지막으로 활동한 세션과 그 대화 기록을 지운다.
     결과와 도감 기록은 남긴다. 지운 세션 수를 돌려준다. */
  purge(cutoff: number): Promise<number>;

  /* 스테이지마다 가장 최근 주의 GenRank 스냅샷을 하나씩 돌려준다. */
  listGenRankSnapshots(): Promise<GenRankStageSnapshot[]>;

  /* 같은 스테이지, 같은 주의 스냅샷이 이미 있으면 덮어쓴다. */
  saveGenRankSnapshot(snapshot: GenRankStageSnapshot): Promise<void>;
}
