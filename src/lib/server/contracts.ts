import type { GenRankSurfaceAnswer } from "@/lib/genrank/types";
import type { GameServerResponse } from "@/store/gameStore";
import type { AIEmotion, AIGameStatus } from "@/types/ai";
import type { GenRankData, StageId } from "@/types/game";
import type {
  PublicQuizQuestion,
  QuizCategory,
  QuizChoice,
  QuizResult,
} from "@/types/quiz";
import type { EndingType, TabooLevel } from "@/types/taboo";

/* ========================================
   최애뺏기! - 게임 API 응답 형태

   타입만 들어 있는 파일이다. 화면 코드에서도 import type 으로 가져다 쓸 수 있다.
   모든 응답은 { success: true, data } 또는
   { success: false, error: { code, message, retryable } } 로 감싸서 나간다.

   /api/game, /api/chat 의 data 는 src/store/gameStore.ts 의
   GameServerResponse 다.
======================================== */

/* ========================================
   POST /api/quiz
======================================== */

export type QuizApiRequest =
  | {
      action: "start";
      sessionId: string;
      requestId: string;
    }
  | {
      action: "answer";
      sessionId: string;
      requestId: string;
      questionId: string;

      /* 고르지 못했으면 null. 오답으로 처리된다. */
      selectedAnswer: QuizChoice | null;
    };

export interface QuizQuestionView {
  /* 0부터 시작하는 문제 순서 */
  index: number;

  totalCount: number;

  /* 제한 시간(초) */
  timeLimit: number;

  /* 답안을 받아 주는 마지막 시각 (서버 시계, 밀리초) */
  expiresAt: number;

  question: PublicQuizQuestion;
}

export interface QuizAnswerView {
  questionId: string;
  isCorrect: boolean;

  /* 시간 안에 답하지 못했으면 true */
  timedOut: boolean;

  /* 틀렸을 때 NPC 가 던지는 한마디 */
  taunt: string | null;
}

export interface QuizApiResponse {
  /* 게임 세션 ID */
  sessionId: string;

  requestId: string;

  status: "playing" | "finished";

  triggerId: string;

  category: QuizCategory;

  /* 응답을 만든 시각. expiresAt 과 비교해 남은 시간을 계산한다. */
  serverTime: number;

  /* 지금 풀 문제. 퀴즈가 끝났으면 null */
  current: QuizQuestionView | null;

  /* 방금 제출한 답의 채점 결과. start 응답에서는 null */
  lastAnswer: QuizAnswerView | null;

  /* 마지막 문제까지 풀었을 때의 채점 결과. 정답과 해설이 들어 있다. */
  result: QuizResult | null;

  /* 퀴즈가 끝난 뒤의 게임 상태. 대화가 이어지거나 엔딩이 나온다. */
  game: GameServerResponse | null;
}

/* ========================================
   GET /api/game/:id/result
======================================== */

export interface ResultTaboo {
  id: string;
  collectionNumber: number;
  title: string;
  level: TabooLevel;
  description: string;

  /* 이 판에서 처음 발견했는지 */
  isNew: boolean;
}

export interface GameResultResponse {
  sessionId: string;
  stageId: StageId;
  gameStatus: AIGameStatus;
  endingType: EndingType;

  ending: {
    id: string;
    collectionNumber: number;
    title: string;
    description: string;
    achievementTitle: string | null;
    imagePath: string;
    bgmPath: string;

    /* 이 판에서 처음 본 엔딩인지 */
    isNew: boolean;
  };

  /* NPC 의 마지막 대사와 표정 */
  npcMessage: string;
  emotion: AIEmotion;

  /* 엔딩 장면 지문 */
  narration: string[];

  turnsUsed: number;
  maxTurns: number;
  finalPersuasion: number;

  /* 이 판에서 건드린 역린 */
  taboos: ResultTaboo[];

  quiz: {
    category: QuizCategory;
    totalCount: number;
    correctCount: number;
  } | null;

  durationMs: number;
  finishedAt: number;
}

/* ========================================
   GET /api/collection/taboos
======================================== */

export interface TabooCollectionItem {
  id: string;
  collectionNumber: number;
  stageId: StageId;
  discovered: boolean;

  /* 아래 네 값은 발견한 역린에만 채워진다. */
  title: string | null;
  level: TabooLevel | null;
  description: string | null;
  discoveredAt: number | null;

  /* 지금까지 발동시킨 횟수 */
  triggerCount: number;
}

export interface TabooCollectionResponse {
  total: number;
  discoveredCount: number;
  items: TabooCollectionItem[];
}

/* ========================================
   GET /api/collection/endings
======================================== */

export interface EndingCollectionItem {
  id: string;
  collectionNumber: number;
  stageId: StageId;
  type: EndingType;
  unlocked: boolean;

  /* 아래 다섯 값은 본 엔딩에만 채워진다. */
  title: string | null;
  description: string | null;
  achievementTitle: string | null;
  imagePath: string | null;
  unlockedAt: number | null;

  /* 지금까지 이 엔딩을 본 횟수 */
  unlockCount: number;
}

export interface EndingCollectionResponse {
  total: number;
  unlockedCount: number;
  items: EndingCollectionItem[];
}

/* ========================================
   GET /api/progress
======================================== */

export interface StageProgressItem {
  stageId: StageId;

  /* 끝까지 진행한 판 수 */
  plays: number;

  cleared: boolean;

  /* 성공한 판 중 가장 적게 쓴 대화 횟수 */
  bestTurns: number | null;

  discoveredTaboos: number;
  totalTaboos: number;
  unlockedEndings: number;
  totalEndings: number;
}

export interface ProgressResponse {
  stages: StageProgressItem[];

  clearedStageIds: StageId[];

  /* 클리어한 일반 스테이지 수 */
  normalClearedCount: number;

  /* 일반 스테이지를 모두 클리어해 히든 스테이지가 열렸는지 */
  hiddenUnlocked: boolean;

  taboos: { discovered: number; total: number };
  endings: { unlocked: number; total: number };
}

/* ========================================
   GET /api/ranking?stageId=5&limit=20
======================================== */

export interface RankingEntry {
  rank: number;

  /* 익명 표시 이름 */
  name: string;

  turnsUsed: number;
  durationMs: number;
  finalPersuasion: number;
  achievedAt: number;

  /* 요청한 사용자 본인의 기록인지 */
  isMe: boolean;
}

export interface RankingResponse {
  stageId: StageId;
  entries: RankingEntry[];
}

/* ========================================
   GET /api/stats
======================================== */

export interface StageStatsItem {
  stageId: StageId;
  plays: number;
  successes: number;
  failures: number;
  specials: number;

  /* 성공률(0~1). 끝난 판이 없으면 null */
  clearRate: number | null;

  averageSuccessTurns: number | null;
}

export interface StatsResponse {
  stages: StageStatsItem[];
  totalPlays: number;
  totalSuccesses: number;
}

/* ========================================
   GET /api/genrank/:stageId
   GET /api/genrank/:stageId?sessionId=...
======================================== */

export interface GenRankBrandView {
  /* 게임에서 부르는 브랜드 이름 */
  brand: string;

  /* GenRank 에 등록된 이름. 순위와 점수는 이 항목의 값이다. */
  name: string;

  /* 카테고리 순위. 순위에 없으면 null */
  rank: number | null;

  /* 직전 주의 카테고리 순위 */
  previousRank: number | null;

  /* GenRank 점수. 같은 카테고리, 같은 주 안에서만 비교할 수 있다. */
  score: number | null;

  /* GenRank.com 의 이 항목 페이지 */
  url: string;

  /* 측정 질문에 대한 AI 서비스별 결과. 질문 데이터가 없으면 빈 배열 */
  answers: GenRankSurfaceAnswer[];
}

export interface GenRankDetail {
  /* 측정 기준 주. 그 주를 시작하는 일요일(한국 시간), YYYY-MM-DD */
  weekStart: string;

  methodologyVersion: string;

  category: {
    key: string;
    name: string;

    /* 이 카테고리 순위에 오른 브랜드 수 */
    total: number;

    url: string;
  };

  /* AI 서비스별 답변을 집계한 질문 */
  question: {
    slug: string;
    text: string;

    /* 집계 기간의 첫 주와 마지막 주 */
    fromWeek: string;
    toWeek: string;

    url: string;
  } | null;

  current: GenRankBrandView;
  target: GenRankBrandView;
}

export interface StageGenRankResponse {
  stageId: StageId;

  /* 브리핑 화면의 stage.genRank 자리에 그대로 넣을 수 있는 값.
     아직 받아 온 데이터가 없으면 null */
  genRank: GenRankData | null;

  /* 화면에 더 보여 줄 수 있는 세부 값. 데이터가 없으면 null */
  detail: GenRankDetail | null;

  /* 데이터를 보여 줄 때 함께 표시하는 출처 */
  attribution: {
    text: string;
    url: string;
  };
}
