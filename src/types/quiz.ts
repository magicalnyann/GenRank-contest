import type { StageId } from "./game";

/* ========================================
   최애뺏기! - 퀴즈 데이터 타입 정의
   src/types/quiz.ts
======================================== */

/* 퀴즈 분야 */
export type QuizCategory =
  | "worldHistory"     // 세계사
  | "americanHistory"  // 미국 근현대사
  | "driving"          // 운전면허
  | "economics"        // 경제학
  | "romance"          // 연애 상황 판단
  | "mathematics"      // 건축 및 수학
  | "psychology"       // 심리학
  | "politics"         // 국제정치
  | "commonSense";     // 상식 및 정보 검증

/* 퀴즈 난이도 */
export type QuizDifficulty =
  | "easy"
  | "normal"
  | "hard";

/* 선택지 번호 */
export type QuizChoice = 1 | 2 | 3 | 4;

/* 퀴즈 진행 상태 */
export type QuizStatus =
  | "ready"
  | "playing"
  | "finished";

/* ========================================
   역린 퀴즈 트리거
======================================== */

export interface QuizTrigger {
  id: string;

  // 해당 스테이지
  stageId: StageId;

  // 연결된 역린 ID
  tabooId: string;

  // 역린 이름
  title: string;

  // 퀴즈 분야
  category: QuizCategory;

  // 게임명 및 관련 키워드
  keywords: string[];

  // 관련 학문 및 주제
  topicKeywords: string[];

  // 도발 및 조롱 표현
  provocationKeywords: string[];

  // NPC 반응 대사
  npcReaction: string;
}

/* ========================================
   트리거 감지 결과
======================================== */

export type QuizTriggerResult =
  | {
      triggered: false;
    }
  | {
      triggered: true;
      trigger: QuizTrigger;
    };

/* ========================================
   퀴즈 문제 데이터
   서버 전용 - 정답 포함
======================================== */

export interface QuizQuestion {
  id: string;

  category: QuizCategory;

  difficulty: QuizDifficulty;

  // 문제
  question: string;

  // 4지선다
  options: [string, string, string, string];

  // 정답 번호
  correctAnswer: QuizChoice;

  // 정답 해설
  explanation: string;

  // 참고 출처
  sourceUrl?: string;
}

/* ========================================
   플레이어에게 전달할 문제
   정답 및 해설 제외
======================================== */

export type PublicQuizQuestion = Pick<
  QuizQuestion,
  "id" | "category" | "difficulty" | "question" | "options"
>;

/* ========================================
   퀴즈 기본 설정
======================================== */

export interface QuizConfig {
  // 출제 문제 수
  questionCount: number;

  // 문제당 제한 시간 (초)
  timeLimit: number;

  // 선택지 무작위 배치
  shuffleOptions: boolean;

  // 동일 플레이 중 최대 발동 횟수
  maxAttempts: number;
}

/* ========================================
   플레이어 답변
======================================== */

export interface QuizAnswer {
  questionId: string;

  // 시간 초과 및 미응답일 경우 null
  selectedAnswer: QuizChoice | null;
}

/* ========================================
   퀴즈 진행 데이터
======================================== */

export interface QuizSession {
  sessionId: string;

  stageId: StageId;

  triggerId: string;

  category: QuizCategory;

  status: QuizStatus;

  questions: PublicQuizQuestion[];

  // 현재 문제 위치 (0부터 시작)
  currentIndex: number;

  // 제출한 답변
  answers: QuizAnswer[];

  // 문제당 제한 시간
  timeLimit: number;

  // 현재 문제 종료 시각 (밀리초)
  expiresAt: number | null;
}

/* ========================================
   퀴즈 보상 및 패널티
======================================== */

export interface QuizReward {
  // 턴 증감
  turnChange: number;

  // 설득 점수 증감
  persuasionChange: number;

  // 특수 엔딩 발동 여부
  specialEnding: boolean;

  // 특수 엔딩 ID
  endingId?: string;
}

/* ========================================
   개별 문제 채점 결과
======================================== */

export interface QuizQuestionResult {
  questionId: string;

  selectedAnswer: QuizChoice | null;

  correctAnswer: QuizChoice;

  isCorrect: boolean;

  explanation: string;
}

/* ========================================
   퀴즈 최종 결과
======================================== */

export interface QuizResult {
  sessionId: string;

  category: QuizCategory;

  // 전체 문제 수
  totalCount: number;

  // 정답 개수
  correctCount: number;

  // 오답 개수 (시간 초과 포함)
  wrongCount: number;

  // 점수
  score: number;

  // NPC 결과 대사
  npcReaction: string;

  // 보상 및 패널티
  reward: QuizReward;

  // 문제별 채점 결과
  details: QuizQuestionResult[];
}