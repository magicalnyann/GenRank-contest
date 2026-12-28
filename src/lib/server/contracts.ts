import type {
  GenRankSurfaceAnswer,
  GenRankSurfaceEvidence,
} from "@/lib/genrank/types";
import type { Matchup } from "@/lib/genrank/matchup";
import type {
  FoundClue,
  GameServerResponse,
  UsedAlly,
} from "@/store/gameStore";
import type { AIEmotion, AIGameStatus, AIVerdict } from "@/types/ai";
import type { GenRankData, StageId } from "@/types/game";
import type { QuizCategory } from "@/types/quiz";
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
   POST /api/game, /api/chat
======================================== */

/* 시각에 대해

   expiresAt 과 quizSession.expiresAt 은 서버 시계 기준이다. 기기 시계와 바로
   비교하면 두 시계가 어긋난 만큼 남은 시간도 어긋난다. 스토어는 응답을 받자마자
   두 값에 Date.now() - serverTime 을 더해 둔다.

   lastActivityAt 으로 대신할 수 없다. 저장해 둔 결과를 다시 보낼 때
   lastActivityAt 은 처음 처리한 때의 시각이다. */
export type GameResponse = GameServerResponse;

/* ========================================
   퀴즈 상태 읽기

   POST /api/game 의 quiz_start, quiz_answer, quiz_continue 와 restore 의 응답에서
   gameStatus 가 "quiz" 이면 지금이 어느 단계인지 다음과 같이 구분한다.

     도전 대기   quizUsed: false   quizSession, quizResult 없음
     푸는 중     quizUsed: true    quizSession.status: "playing"    quizResult: null
     결과 확인   quizUsed: true    quizSession.status: "finished"   quizResult: 채점 결과

   - 푸는 중에는 아직 차례가 아닌 문제의 글과 보기가 빈 문자열이다.
     결과 확인 단계에서는 모두 채워진다.
   - 정답과 해설은 결과 확인 단계의 quizResult.details 에만 있다.
   - 결과 확인 단계의 persuasion 은 보상을 반영하기 전 값이다.
     quiz_continue 의 응답부터 반영된다.
======================================== */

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

/* ========================================
   최초 획득 추가 엔딩
======================================== */

export interface ExtraEnding {
  id: string;
  collectionNumber: number;
  category: "character" | "player";
  type: string;
  title: string;
  description: string;
  achievementTitle: string | null;
  imagePath: string;
  bgmPath: string;
}

export interface GameResultResponse {
  sessionId: string;
  stageId: StageId;
  gameStatus: AIGameStatus;
  endingType: EndingType;
  extraEndings?: ExtraEnding[];
  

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

  /* 랭킹에 쓰는 점수. 성공한 판에만 있다. (src/lib/game/score.ts) */
  score: number | null;

  /* 이 판에서 건드린 역린 */
  taboos: ResultTaboo[];

  /* 이 판에 숨어 있던 속사정. 알아내지 못한 것은 내용 없이 개수만 알 수 있다. */
  clues: {
    total: number;
    found: FoundClue[];
  };

  quiz: {
    category: QuizCategory;
    totalCount: number;
    correctCount: number;
  } | null;

  /* 마지막 설득도가 어디에서 왔는지. 셋을 더하면 finalPersuasion 이다. */
  breakdown: {
    /* 이번 주 GenRank 순위로 받은 시작 점수 */
    start: number;

    /* 플레이어의 말. 역린과 반박으로 깎인 점수, 퀴즈 보상도 들어 있다. */
    words: number;

    /* AI 지원군의 답변 */
    allies: number;
  };

  /* 설득도를 가장 많이 올린 플레이어의 말. 오른 적이 없으면 null */
  bestLine: { turn: number; message: string; points: number } | null;

  /* 무엇이 마음을 움직였고, AI 들도 같은 이유를 들었는지 */
  verdict: AIVerdict | null;

  /* 이 판에 고정했던 GenRank 데이터와 부른 지원군 */
  matchup: Matchup | null;
  usedAllies: UsedAlly[];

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
  playerItems: PlayerEndingCollectionItem[];
}

/* ========================================
  주인공 엔딩 타입
======================================== */

export interface PlayerEndingCollectionItem {
  id: string;
  collectionNumber: number;
  type: string;
  unlocked: boolean;
  title: string | null;
  description: string | null;
  achievementTitle: string | null;
  imagePath: string | null;
  bgmPath: string | null;
  unlockedAt: number | null;
  unlockCount: number;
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
   GET /api/ranking?limit=20              전체 랭킹
   GET /api/ranking?stageId=5&limit=20    스테이지 랭킹

   점수는 src/lib/game/score.ts 의 규칙을 따른다.
   스테이지마다 가장 좋은 성공 기록 하나만 쓰고, 전체 랭킹은 그 합계다.
======================================== */

export interface RankingEntry {
  rank: number;

  /* 익명 표시 이름 */
  name: string;

  /* 칭호. 클리어한 스테이지 가운데 가장 어려운 곳의 성공 엔딩에서 온다. */
  title: string | null;

  score: number;

  /* 합산한 스테이지 수 */
  clearedCount: number;

  /* 합산한 기록의 대화 횟수와 걸린 시간 */
  turnsUsed: number;
  durationMs: number;

  achievedAt: number;

  /* 요청한 사용자 본인의 기록인지 */
  isMe: boolean;
}

export interface RankingResponse {
  /* 전체 랭킹이면 null */
  stageId: StageId | null;

  entries: RankingEntry[];

  /* 요청한 사용자의 기록. 목록에 없는 순위여도 채워진다. 기록이 없으면 null */
  me: RankingEntry | null;

  totalPlayers: number;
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

  /* 기준 주에 AI 서비스들이 질문에 답한 내용의 발췌와 인용 출처.
     전체 답변은 question.url 에서 볼 수 있다. 데이터가 없으면 빈 배열 */
  evidence: GenRankSurfaceEvidence[];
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
