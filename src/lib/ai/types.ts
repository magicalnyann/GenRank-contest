import type { GameVoice } from "@/store/gameStore";
import type {
  AIAnalysisRequest,
  AIAnalysisResult,
  AIEmotion,
  AIEndingRequest,
  AIOpeningRequest,
  AIQuizReactionRequest,
  AITabooContext,
} from "@/types/ai";
import type { QuizCategory } from "@/types/quiz";

/* ========================================
   최애뺏기! - AI 제공자 공통 인터페이스

   제공자는 검증 전의 원본 JSON 을 돌려준다.
   형식과 ID 검증은 dialogue.ts 가 공통으로 처리한다.
======================================== */

export interface AICallOptions {
  /* 이번 호출에 쓸 수 있는 최대 시간 */
  timeoutMs: number;

  /* 직전 응답을 쓸 수 없었던 이유. 다시 요청할 때 모델에 알려 준다. */
  retryReason?: string;
}

/* 이번 판에서 치른 퀴즈의 결과. 치르지 않았으면 null 로 둔다. */
export interface QuizOutcome {
  category: QuizCategory;
  totalCount: number;
  correctCount: number;
}

export interface TurnInput extends AIAnalysisRequest {
  quizOutcome: QuizOutcome | null;
}

export interface EndingInput extends AIEndingRequest {
  /* 엔딩을 발동시킨 역린. 없으면 null */
  triggeredTaboo: AITabooContext | null;

  quizOutcome: QuizOutcome | null;
}

export interface QuizReactionInput extends AIQuizReactionRequest {
  /* 퀴즈 결과로 게임에 생긴 변화 */
  reward: {
    turnChange: number;
    persuasionChange: number;
  };

  /* 퀴즈가 끝난 뒤 대화가 이어지는지. false 면 곧바로 엔딩으로 넘어간다. */
  gameContinues: boolean;

  /* 정답 수에 맞춰 준비된 기본 대사 (말투 참고용) */
  referenceLine: string;
}

export interface NpcAIProvider {
  readonly name: string;

  analyzeTurn(request: TurnInput, options: AICallOptions): Promise<unknown>;

  generateOpening(
    request: AIOpeningRequest,
    options: AICallOptions
  ): Promise<unknown>;

  generateEnding(
    request: EndingInput,
    options: AICallOptions
  ): Promise<unknown>;

  generateQuizReaction(
    request: QuizReactionInput,
    options: AICallOptions
  ): Promise<unknown>;
}

/* ========================================
   검증을 마친 결과
======================================== */

export interface TurnAnalysis {
  analysis: AIAnalysisResult;
  voice?: GameVoice;

  /* 플레이어가 이번 발언에서 목표 브랜드를 권했는지.
     권하지 않은 발언으로 설득이 완성되는 것을 서버가 막는 데 쓴다.
     (src/lib/server/persuasionRules.ts) */
  recommendsTarget: boolean;
}

export interface NpcLine {
  npcMessage: string;
  emotion: AIEmotion;
  voice?: GameVoice;
}

export interface EndingScene extends NpcLine {
  /* 엔딩 장면 지문 */
  narration: string[];
}

/* ========================================
   AI 호출 오류
======================================== */

export type AIFailure =
  /* 제한 시간 초과 */
  | "TIMEOUT"
  /* 연결 실패, 5xx, 사용량 한도 */
  | "UNAVAILABLE"
  /* JSON 이 아니거나 형식·ID 가 맞지 않음 */
  | "INVALID_RESPONSE"
  /* 모델이 응답을 거부했거나 콘텐츠 필터에 걸림 */
  | "REFUSED"
  /* 키·모델 누락, 인증 실패, 잘못된 요청 */
  | "CONFIG";

export class AIError extends Error {
  readonly failure: AIFailure;

  constructor(failure: AIFailure, message: string, cause?: unknown) {
    super(message, { cause });

    this.name = "AIError";
    this.failure = failure;
  }
}
