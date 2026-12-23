import type { GameState as EngineState } from "@/lib/game/gameEngine";
import type { GameChatMessage, GameVoice } from "@/store/gameStore";
import type { AIEmotion, AIEventType } from "@/types/ai";
import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 서버 게임 세션

   저장소 구현(메모리, DB)과 무관한 공통 형태.
   전부 JSON 으로 직렬화할 수 있는 값만 담는다.
======================================== */

/* 화면에 표시 중인 NPC 의 마지막 대사 */
export interface SessionNpcLine {
  message: string;
  emotion: AIEmotion;
  eventType: AIEventType;
  voice?: GameVoice;
}

export interface GameSession {
  id: string;

  stageId: StageId;

  /* 게임 엔진 상태. 점수, 턴, 역린 기록, 턴별 AI 판정이 들어 있다.
     state.requestIds 의 마지막 값이 가장 최근에 처리한 채팅 요청이다. */
  state: EngineState;

  /* 화면 복구용 대화 기록 */
  conversation: GameChatMessage[];

  npc: SessionNpcLine;

  /* 엔딩 연출 문장. 게임이 끝나기 전에는 null */
  endingNarration: string[] | null;

  createdAt: number;

  lastActivityAt: number;

  expiresAt: number;

  /* 저장할 때마다 1씩 증가. 동시 수정 감지에 쓴다. */
  version: number;
}

export interface SessionStore {
  create(session: GameSession): Promise<void>;

  get(id: string): Promise<GameSession | null>;

  /* session.version 이 저장된 값과 같을 때만 저장하고 version 을 올린다.
     다른 요청이 먼저 수정했다면 false 를 돌려준다. */
  update(session: GameSession): Promise<boolean>;

  delete(id: string): Promise<void>;
}
