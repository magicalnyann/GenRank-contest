import type { GameVoice } from "@/store/gameStore";
import type {
  AIAnalysisRequest,
  AIAnalysisResult,
  AIEmotion,
  AIEndingRequest,
  AIOpeningRequest,
  AITabooContext,
} from "@/types/ai";

/* ========================================
   최애뺏기! - AI 제공자 공통 인터페이스

   제공자는 검증 전의 원본 JSON 을 돌려준다.
   형식과 ID 검증은 dialogue.ts 가 공통으로 처리한다.
======================================== */

export interface AICallOptions {
  /* 이번 호출에 쓸 수 있는 최대 시간 */
  timeoutMs: number;
}

export interface EndingInput extends AIEndingRequest {
  /* 엔딩을 발동시킨 역린. 없으면 null */
  triggeredTaboo: AITabooContext | null;
}

export interface NpcAIProvider {
  readonly name: string;

  analyzeTurn(
    request: AIAnalysisRequest,
    options: AICallOptions
  ): Promise<unknown>;

  generateOpening(
    request: AIOpeningRequest,
    options: AICallOptions
  ): Promise<unknown>;

  generateEnding(
    request: EndingInput,
    options: AICallOptions
  ): Promise<unknown>;
}

/* ========================================
   검증을 마친 결과
======================================== */

export interface TurnAnalysis {
  analysis: AIAnalysisResult;
  voice?: GameVoice;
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
