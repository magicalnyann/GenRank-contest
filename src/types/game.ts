/* ========================================
   최애뺏기! - 게임 공통 타입 정의
======================================== */

/* 스테이지 번호 */
export type StageId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/* 난이도 */
export type Difficulty = 1 | 2 | 3 | 4 | 5;

/* NPC 감정 */
export type Emotion =
  | "normal"
  | "happy"
  | "angry"
  | "surprised"
  | "smirk"
  | "thinking";

/* 게임 진행 상태 */
export type GameStatus =
  | "playing"
  | "success"
  | "failure"
  | "special";

/* GenRank 브랜드 데이터 */
export interface BrandData {
  name: string;
  rank: number | null;
  score: number | null;
}

/* GenRank 비교 데이터 */
export interface GenRankData {
  category: string;
  currentBrand: BrandData;
  targetBrand: BrandData;
  referenceDate: string;
  sourceUrl: string;
}

/* 스테이지 정보 */
export interface Stage {
  id: StageId;
  title: string;
  difficulty: Difficulty;
  description: string;
  quote: string;

  currentBrand: string;
  targetBrand: string;

  characterImage: string;
  chibiImage: string;
  backgroundImage: string;

  themeColor: string;

  maxTurns: number;
  tabooCount: number;
  endingCount: number;

  isHidden: boolean;

  genRank: GenRankData | null;
}

/* 대화 기록 */
export interface Dialogue {
  speaker: "player" | "npc";
  message: string;
  emotion?: Emotion;
}

/* 스테이지별 진행 기록 */
export interface StageProgress {
  stageId: StageId;
  cleared: boolean;
  discoveredTaboos: string[];
  discoveredEndings: string[];
}

/* 게임 진행 데이터 */
export interface GameState {
  stageId: StageId;
  remainingTurns: number;
  emotion: Emotion;
  dialogues: Dialogue[];
  status: GameStatus;
}