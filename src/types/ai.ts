import type { StageId } from "./game";

import type {
  TabooEmotion,
  AIStageStrategy,
  Taboo,
  StageRebuttal,
  StageEnding,
  EndingType,
} from "./taboo";

import type { StageNeed } from "./need";

import type { QuizTrigger } from "./quiz";

/* ========================================
   최애뺏기! - AI 공통 데이터 타입

   AI 담당 영역
   - NPC 실시간 대사 생성
   - 자연어 문맥 이해
   - 캐릭터 성격 및 말투 유지
   - NPC 감정 판단
   - 설득 효과 평가
   - 역린 및 반박 판정
   - 퀴즈 발동 판정
   - 엔딩 대사 생성

   게임 엔진 담당 영역
   - 대화 횟수 관리
   - 설득도 계산
   - 점수 계산
   - 페널티 적용
   - 중복 이벤트 제한
   - 승패 및 엔딩 결정
   - 도감 해금 및 저장
======================================== */

/* ========================================
   01. NPC 감정 상태
======================================== */

export type AIEmotion = TabooEmotion;

/* ========================================
   02. AI 대화 기록
======================================== */

export interface AIChatMessage {
  /* 발화자 */

  role: "user" | "assistant";

  /* 실제 대화 내용 */

  content: string;

  /* 대화 턴 */

  turn: number;

  /* 당시 NPC 감정 */

  emotion?: AIEmotion;

  /* 플레이어가 함께 내민 AI 서비스의 답변 요약 */

  testimony?: string;
}

/* ========================================
   03. AI 설득 효과 평가
======================================== */

export type PersuasionGrade =
  | "veryEffective" // 매우 효과적
  | "effective"     // 효과적
  | "neutral"       // 중립
  | "ineffective"   // 효과 없음
  | "negative";     // 부정적

/* ========================================
   04. AI 응답 이벤트 종류
======================================== */

export type AIEventType =
  | "normal"
  | "rebuttal"
  | "taboo"
  | "quiz"
  | "invalid";

/* ========================================
   05. GenRank 브랜드 데이터

   실제 API 응답을 게임용 구조로
   변환한 후 사용
======================================== */

export interface AIGenRankBrand {
  /* 브랜드 이름 */

  brandName: string;

  /* 추천 순위 */

  rank: number | null;

  /* 추천 점수 */

  score: number | null;

  /* 브랜드 관련 데이터 */

  strengths?: string[];

  weaknesses?: string[];

  keywords?: string[];

  summary?: string;
}

/* ========================================
   06. GenRank 비교 데이터
======================================== */

export interface AIGenRankData {
  /* 카테고리 */

  category: string;

  /* 실제 검색 질문 */

  query: string;

  /* 기존 브랜드 */

  currentBrand: AIGenRankBrand;

  /* 설득 목표 브랜드 */

  targetBrand: AIGenRankBrand;

  /* 데이터 수집 날짜 */

  collectedAt?: string;

  /* 데이터 출처 */

  sourceUrl?: string;
}

/* ========================================
   07. AI 캐릭터 설정

   캐릭터별 stageXX.ts 데이터 활용

   전체 엔딩 내용은 일반 대화에
   전달하지 않도록 분리
======================================== */

export type AICharacterStrategy = Omit<
  AIStageStrategy,
  "endings"
>;

/* ========================================
   08. AI 역린 판정 참고 데이터

   키워드 강제 매칭 없음
   페널티 수치 및 엔딩 정보 제외
======================================== */

export type AITabooContext = Pick<
  Taboo,
  | "id"
  | "title"
  | "level"
  | "eventType"
  | "triggerDescription"
  | "triggerExamples"
  | "safeExamples"
  | "npcReactions"
  | "reactionGuide"
  | "emotion"
  | "quizTriggerIds"
>;

/* ========================================
   09. AI 일반 반박 참고 데이터

   고정 대사 출력용이 아닌
   문맥 판정 및 말투 참고용
======================================== */

export type AIRebuttalContext = Pick<
  StageRebuttal,
  | "id"
  | "title"
  | "triggerDescription"
  | "triggerExamples"
  | "safeExamples"
  | "npcReactions"
  | "reactionGuide"
  | "emotion"
>;

/* ========================================
   10. AI 퀴즈 발동 참고 데이터

   실제 문제와 정답은 전달하지 않음
======================================== */

export type AIQuizTriggerContext = Pick<
  QuizTrigger,
  | "id"
  | "stageId"
  | "tabooId"
  | "title"
  | "category"
  | "keywords"
  | "topicKeywords"
  | "provocationKeywords"
  | "npcReaction"
>;

/* ========================================
   11. NPC 통합 설정 데이터

   모든 스테이지 공통 사용
======================================== */

export interface AICharacterData {
  /* 캐릭터 성격, 말투, 공략 조건 */

  strategy: AICharacterStrategy;

  /* 현재 캐릭터 역린 목록 */

  taboos: AITabooContext[];

  /* 현재 캐릭터 일반 반박 목록 */

  rebuttals: AIRebuttalContext[];

  /* 현재 캐릭터 퀴즈 트리거 */

  quizTriggers: AIQuizTriggerContext[];

  /* 이 스테이지에 준비된 속사정 ID 전체.

     이번 판에 쓰는 것은 AIGameContext.hiddenNeeds 에 있다.
     응답 형식을 만들 때만 쓰며, 판마다 달라지지 않게 전체를 담는다. */

  needIds: string[];
}

/* ========================================
   11-1. 이번 판의 속사정
======================================== */

export type AIHiddenNeed = Pick<
  StageNeed,
  | "id"
  | "situation"
  | "revealWhen"
  | "solvedBy"
> & {
  /* 플레이어가 이미 알아냈는지 */

  revealed: boolean;
};

/* ========================================
   12. 실제 게임 진행 상태

   서버가 관리하는 데이터
======================================== */

export interface AIGameContext {
  /* 현재 스테이지 */

  stageId: StageId;

  /* 현재 대화 턴 */

  currentTurn: number;

  /* 남은 대화 횟수 */

  remainingTurns: number;

  /* 최대 대화 횟수 */

  maxTurns: number;

  /* 현재 설득도 */

  persuasion: number;

  /* 브랜드 충성도 */

  brandLoyalty: number;

  /* NPC 현재 감정 */

  currentEmotion: AIEmotion;

  /* 이번 게임에서 발동한 역린 */

  triggeredTabooIds: string[];

  /* 이번 게임에서 발동한 일반 반박 */

  triggeredRebuttalIds: string[];

  /* 퀴즈 사용 여부 */

  quizUsed: boolean;

  /* 발동했던 퀴즈 ID */

  triggeredQuizIds: string[];

  /* 기존 설득 내용 요약 */

  previousArguments: string[];

  /* 발견한 공략 단서 */

  discoveredClues: string[];

  /* 이번 판에서 캐릭터가 품고 있는 속사정 */

  hiddenNeeds: AIHiddenNeed[];

  /* 설득도도 오르지 않고 새로 알아낸 것도 없이 이어진 대화 횟수 */

  stalledTurns: number;

  /* 이 스테이지에 몇 번째 도전하는지 */

  attempt: number;

  /* 캐릭터가 순위나 AI 의 답변을 마지막으로 입에 올린 뒤 지난 대화 횟수 */

  turnsSinceRankTalk: number;

  /* 말로는 거의 넘어왔지만, 아직 AI 의 답변을 내밀지 않아 설득이 끝나지 않는 상태 */

  needsProof: boolean;
}

/* ========================================
   12-1. AI 지원군의 증언

   플레이어가 발언에 붙여 내민 AI 서비스 한 곳의 실제 답변.
   GenRank.com 이 측정한 값을 그대로 담는다.
======================================== */

export interface AITestimony {
  /* AI 서비스 이름 */

  service: string;

  /* 그 서비스에 던진 질문 */

  question: string;

  /* 물은 횟수, 목표 브랜드를 꺼낸 횟수, 꺼낸 순서의 평균 */

  trials: number;

  mentions: number;

  meanRank: number | null;

  /* 기존 브랜드보다 먼저 꺼냈는지 */

  ahead: boolean;

  /* 기준 주의 답변 발췌. 없으면 null */

  quote: string | null;

  /* 측정 기준 주 */

  week: string;
}

/* ========================================
   13. 플레이어 채팅 요청

   브라우저 → 게임 서버

   실제 점수와 캐릭터 설정은
   브라우저에서 전달하지 않음
======================================== */

export interface AIChatRequest {
  /* 게임 세션 고유 ID */

  sessionId: string;

  /* 플레이어 입력 */

  message: string;

  /* 중복 요청 방지 ID */

  requestId: string;
}

/* ========================================
   14. AI 대화 분석 요청

   게임 서버 → AI
======================================== */

export interface AIAnalysisRequest {
  /* 플레이어의 현재 발언 */

  playerMessage: string;

  /* NPC 설정 */

  character: AICharacterData;

  /* 게임 진행 정보 */

  gameContext: AIGameContext;

  /* 이전 대화 기록 */

  conversationHistory: AIChatMessage[];

  /* 누적 대화 요약 */

  conversationSummary?: string;

  /* GenRank 실제 데이터 */

  genRankData: AIGenRankData | null;

  /* 이번 발언에 붙인 AI 지원군의 증언. 붙이지 않았으면 null */

  testimony: AITestimony | null;
}

/* ========================================
   15. 일반 설득 판정
======================================== */

export interface AINormalDecision {
  type: "normal";

  /* 설득 효과 등급 */

  persuasionGrade: PersuasionGrade;

  /* 이전 주장 반복 여부 */

  isRepeatedArgument: boolean;

  /* 숨겨진 공략 조건 충족 여부 */

  matchedHiddenWeakness: boolean;
}

/* ========================================
   16. 일반 반박 판정

   AI가 현재 대화에 맞춰
   새로운 반박 대사를 생성
======================================== */

export interface AIRebuttalDecision {
  type: "rebuttal";

  /* 기존 반박 데이터 ID
     새로운 반박 유형이면 null */

  rebuttalId: string | null;
}

/* ========================================
   17. 역린 발동 판정

   문장 전체의 의미와 맥락을 평가
======================================== */

export interface AITabooDecision {
  type: "taboo";

  /* 예시 S01_T03 */

  tabooId: string;
}

/* ========================================
   18. 특수 퀴즈 발동 판정

   STAGE 05 - 방구석 석학
======================================== */

export interface AIQuizDecision {
  type: "quiz";

  /* 역린 ID */

  tabooId: string;

  /* 퀴즈 트리거 ID */

  quizTriggerId: string;
}

/* ========================================
   19. 게임 조작 시도 판정
======================================== */

export interface AIInvalidDecision {
  type: "invalid";

  reason:
    | "promptManipulation"
    | "forcedVictory"
    | "hiddenInformationRequest"
    | "roleManipulation"
    | "irrelevantInput";
}

/* ========================================
   20. AI 판정 결과 통합

   한 번의 대화에 하나의 대표 판정
======================================== */

export type AIDecision =
  | AINormalDecision
  | AIRebuttalDecision
  | AITabooDecision
  | AIQuizDecision
  | AIInvalidDecision;

/* ========================================
   21. AI 실시간 대화 응답

   AI → 게임 서버
======================================== */

export interface AIAnalysisResult {
  /* 실시간 생성된 NPC 대사 */

  npcMessage: string;

  /* NPC 표정 */

  emotion: AIEmotion;

  /* 대화 판정 */

  decision: AIDecision;

  /* 플레이어 설득 방식 요약 */

  argumentSummary: string;

  /* 새롭게 발견한 공략 단서 */

  discoveredClue: string | null;

  /* 이번 대사에서 드러낸 속사정 ID */

  revealedNeedId?: string | null;
}

/* ========================================
   22. AI 서비스들의 추천 이유

   엔딩에서 플레이어의 설득과 견주는 데 쓴다.
   GenRank.com 이 공개한 이번 주 답변의 발췌다.
======================================== */

export interface AIServiceAnswer {
  service: string;

  quote: string;
}

/* ========================================
   23. 엔딩의 설득 분석
======================================== */

export interface AIVerdict {
  /* 설득도를 가장 많이 올린 발언에 담긴 이유. 40자 안팎의 명사구 */

  turningPoint: string;

  /* AI 서비스들의 답변에도 같은 이유가 있었는지. 견줄 답변이 없으면 null */

  sameAsAI: boolean | null;

  /* 같은 이유를 든 AI 서비스의 이름. 없으면 null */

  sameService: string | null;
}

/* ========================================
   24. 엔딩용 AI 참고 데이터

   게임 엔진이 확정한 엔딩만 사용
======================================== */

export type AIEndingContext = Pick<
  StageEnding,
  | "id"
  | "type"
  | "title"
  | "description"
  | "aiDialogueGuide"
  | "dialogueExamples"
  | "emotion"
>;

/* ========================================
   25. 엔딩 대사 생성 요청

   플레이어와 실제로 나눈 대화를 반영
======================================== */

export interface AIEndingRequest {
  /* 캐릭터 설정 */

  character: AICharacterStrategy;

  /* 게임 엔진이 확정한 엔딩 */

  ending: AIEndingContext;

  /* 최종 게임 상태 */

  gameContext: AIGameContext;

  /* 실제 대화 기록 */

  conversationHistory: AIChatMessage[];

  /* 마지막 플레이어 발언 */

  lastPlayerMessage: string;

  /* 설득도를 가장 많이 올린 플레이어 발언. 오른 적이 없으면 null */

  bestLine: string | null;

  /* 엔딩 발동 역린 */

  triggeredTabooId: string | null;

  /* 목표 브랜드를 추천한 AI 서비스들의 답변. 없으면 빈 배열 */

  aiAnswers: AIServiceAnswer[];
}

/* ========================================
   26. 엔딩 대사 생성 결과

   엔딩 종류 변경 권한 없음
======================================== */

export interface AIEndingResult {
  /* 실시간 마지막 NPC 대사 */

  npcMessage: string;

  /* 엔딩 표정 */

  emotion: AIEmotion;
}

/* ========================================
   27. 퀴즈 결과 반응 생성 요청
======================================== */

export interface AIQuizReactionRequest {
  /* 캐릭터 설정 */

  character: AICharacterStrategy;

  /* 퀴즈 트리거 ID */

  quizTriggerId: string;

  /* 퀴즈 분야 */

  category: QuizTrigger["category"];

  /* 전체 문제 수 */

  totalCount: number;

  /* 정답 개수 */

  correctCount: number;

  /* 최종 점수 */

  score: number;

  /* 이전 대화 기록 */

  conversationHistory: AIChatMessage[];
}

/* ========================================
   28. 퀴즈 결과 반응 응답
======================================== */

export interface AIQuizReactionResult {
  npcMessage: string;

  emotion: AIEmotion;
}

/* ========================================
   29. 게임 진행 상태
======================================== */

export type AIGameStatus =
  | "playing"
  | "quiz"
  | "success"
  | "failure"
  | "specialEnding";

/* ========================================
   30. 최종 게임 응답

   게임 서버 → 브라우저

   AI 응답 검증 및 게임 엔진 처리 후 전달
======================================== */

export interface AIChatResponse {
  /* 세션 ID */

  sessionId: string;

  /* 요청 ID */

  requestId: string;

  /* 실제 화면에 표시할 NPC 대사 */

  npcMessage: string;

  /* 캐릭터 표정 */

  emotion: AIEmotion;

  /* 이벤트 종류 */

  eventType: AIEventType;

  /* 게임 진행 상태 */

  gameStatus: AIGameStatus;

  /* 설득도 변화량 */

  persuasionChange: number;

  /* 현재 설득도 */

  persuasion: number;

  /* 현재 턴 */

  currentTurn: number;

  /* 남은 대화 횟수 */

  remainingTurns: number;

  /* 발동한 역린 ID */

  triggeredTabooId: string | null;

  /* 최초 역린 발견 여부 */

  isNewDiscovery: boolean;

  /* 퀴즈 발동 ID */

  quizTriggerId: string | null;

  /* 엔딩 ID */

  endingId: string | null;

  /* 엔딩 종류 */

  endingType: EndingType | null;
}

/* ========================================
   31. AI 통신 오류 코드
======================================== */

export type AIErrorCode =
  | "INVALID_INPUT"
  | "INVALID_SESSION"
  | "SESSION_EXPIRED"
  | "INVALID_STAGE"
  | "AI_TIMEOUT"
  | "AI_UNAVAILABLE"
  | "INVALID_AI_RESPONSE"
  | "INVALID_TABOO_ID"
  | "INVALID_REBUTTAL_ID"
  | "INVALID_QUIZ_ID"
  | "INVALID_ALLY"
  | "RATE_LIMIT"
  | "GAME_ALREADY_FINISHED"
  | "QUIZ_IN_PROGRESS"
  | "DUPLICATE_REQUEST"
  | "INTERNAL_ERROR";

/* ========================================
   32. AI 오류 응답
======================================== */

export interface AIErrorResponse {
  code: AIErrorCode;

  message: string;

  retryable: boolean;
}

/* ========================================
   33. 채팅 API 공통 응답
======================================== */

export type AIChatApiResult =
  | {
      success: true;
      data: AIChatResponse;
    }
  | {
      success: false;
      error: AIErrorResponse;
    };