import type { StageId } from "./game";

/* ========================================
   최애뺏기! - 캐릭터 및 역린 공통 타입

   AI 실시간 대화 생성
   AI 문맥 기반 역린 판정
   AI 설득 효과 평가
   캐릭터별 엔딩 4종 관리
======================================== */

/* ========================================
   01. 역린 위험 등급
======================================== */

export type TabooLevel =
  | "normal"
  | "danger"
  | "critical"
  | "instant"
  | "special";

/* ========================================
   02. 역린 이벤트 종류
======================================== */

export type TabooEventType =
  | "penalty"
  | "quiz"
  | "gameOver"
  | "specialEnding";

/* ========================================
   03. NPC 감정 상태
======================================== */

export type TabooEmotion =
  | "normal"
  | "smile"
  | "doubt"
  | "angry"
  | "surprised"
  | "defeat";

/* ========================================
   04. 기존 키워드 규칙

   이전 데이터 호환용
   AI 판정의 필수 조건으로 사용하지 않음
======================================== */

export interface TabooKeywordRule {
  requiredGroups: string[][];
  excludeKeywords?: string[];
}

/* ========================================
   05. 역린 페널티

   실제 수치는 게임 엔진에서 적용
======================================== */

export interface TabooPenalty {
  persuasionChange: number;

  turnChange: number;

  instantGameOver: boolean;

  endingId?: string;
}

/* ========================================
   06. 역린 데이터
======================================== */

export interface Taboo {
  /* 역린 ID */

  id: string;

  /* 도감 카드 번호 */

  collectionNumber: number;

  /* 스테이지 번호 */

  stageId: StageId;

  /* 역린 이름 */

  title: string;

  /* 위험 등급 */

  level: TabooLevel;

  /* 이벤트 종류 */

  eventType: TabooEventType;

  /* AI 문맥 판정 기준 */

  triggerDescription: string;

  /* 기존 키워드 규칙 - 선택 사항 */

  keywordRules?: TabooKeywordRule[];

  /* AI가 발동 조건을 이해하기 위한 예시 */

  triggerExamples: string[];

  /* AI 오발동 방지 예시 */

  safeExamples: string[];

  /* AI 대사 생성 참고 예시 */

  npcReactions: string[];

  /* AI에게 전달할 반응 연기 지침 */

  reactionGuide?: string;

  /* 기본 표정 */

  emotion: TabooEmotion;

  /* 페널티 */

  penalty: TabooPenalty;

  /* 동일 게임 내 중복 발동 여부 */

  repeatable: boolean;

  /* 복수 역린 발동 시 우선순위 */

  priority: number;

  /* 도감 해금 설명 */

  collectionDescription: string;

  /* 퀴즈 트리거 연결 */

  quizTriggerIds?: string[];
}

/* ========================================
   07. 역린 감지 결과
======================================== */

export type TabooDetectionResult =
  | {
      triggered: false;
    }
  | {
      triggered: true;

      taboo: Taboo;

      /* AI가 실시간 생성한 대사 */

      reaction: string;

      /* 최초 발견 여부 */

      isFirstDiscovery: boolean;

      /* 감지 방식 */

      detectionMethod: "keyword" | "ai";
    };

/* ========================================
   08. 역린 발동 기록
======================================== */

export interface TabooHistory {
  tabooId: string;

  stageId: StageId;

  triggerCount: number;

  lastTriggeredTurn: number;
}

/* ========================================
   09. 역린 도감 저장 데이터
======================================== */

export interface TabooCollection {
  discoveredIds: string[];

  discoveredAt: Record<string, string>;
}

/* ========================================
   10. 역린 페널티 적용 결과
======================================== */

export interface TabooPenaltyResult {
  tabooId: string;

  persuasion: number;

  remainingTurns: number;

  isGameOver: boolean;

  endingId?: string;

  triggerQuiz: boolean;
}

/* ========================================
   11. 일반 반박 데이터

   AI가 플레이어의 발언을 분석하고
   적절한 반박 대사를 실시간 생성
======================================== */

export interface StageRebuttal {
  /* 반박 ID */

  id: string;

  /* 반박 유형 이름 */

  title: string;

  /* AI 반박 판단 기준 */

  triggerDescription?: string;

  /* 기존 키워드 규칙 - 선택 사항 */

  requiredGroups?: string[][];

  excludeKeywords?: string[];

  /* 반박 발동 예시 */

  triggerExamples: string[];

  /* 오발동 방지 예시 */

  safeExamples?: string[];

  /* AI 말투 및 반응 참고 예시 */

  npcReactions: string[];

  /* AI 반박 생성 방향 */

  reactionGuide?: string;

  /* 기본 감정 */

  emotion: TabooEmotion;

  /* 설득도 변화량 */

  persuasionChange: number;

  /* 추가 턴 변화량 */

  turnChange: number;
}

/* ========================================
   12. 엔딩 종류
======================================== */

export type EndingType =
  | "success"
  | "failure"
  | "special"
  | "hidden";

/* 게임 엔진이 정하는 결과. 히든 엔딩은 성공한 판에서 조건을 채우면 따로 열린다. */

export type GameOutcome = Exclude<EndingType, "hidden">;

/* ========================================
   13. 엔딩 공통 데이터
======================================== */

export interface StageEndingBase {
  /* 엔딩 고유 ID */

  id: string;

  /* 엔딩 도감 번호 */

  collectionNumber: number;

  /* 스테이지 번호 */

  stageId: StageId;

  /* 엔딩 제목 */

  title: string;

  /* 발동 조건 설명 */

  condition: string;

  /* 엔딩 일러스트 경로 */

  imagePath: string;

  /* 엔딩 배경음악 경로 */

  bgmPath: string;

  /* NPC 최종 표정 */

  emotion: TabooEmotion;

  /* 고정 엔딩 스토리 */

  description: string[];

  /* AI 마지막 대사 생성 지침 */

  aiDialogueGuide: string;

  /* AI 대사 참고 예시 */

  dialogueExamples: string[];

  /* 도감 해금 설명 */

  collectionDescription: string;

  /* 획득 칭호 */

  achievementTitle?: string;
}

/* ========================================
   14. 성공 엔딩
======================================== */

export interface SuccessEnding extends StageEndingBase {
  type: "success";
}

/* ========================================
   15. 실패 엔딩
======================================== */

export interface FailureEnding extends StageEndingBase {
  type: "failure";
}

/* ========================================
   16. 특수 엔딩
======================================== */

export interface SpecialEnding extends StageEndingBase {
  type: "special";

  /* 발동 역린 ID */

  triggerTabooId: string;
}

/* ========================================
   17. 캐릭터별 엔딩 4종
======================================== */

/* 히든 엔딩 */

export interface HiddenEnding extends StageEndingBase {
  type: "hidden";
}

/* 캐릭터별 엔딩 설정 */

export interface StageEndings {
  success: SuccessEnding;

  failure: FailureEnding;

  special: SpecialEnding;

  hidden: HiddenEnding;
}

/* 개별 엔딩 조회용 */

export type StageEnding =
  | SuccessEnding
  | FailureEnding
  | SpecialEnding
  | HiddenEnding;

/* ========================================
   18. 엔딩 도감 저장 데이터
======================================== */

export interface EndingCollection {
  unlockedIds: string[];

  unlockedAt: Record<string, string>;
}

/* ========================================
   19. 기존 특수 엔딩 데이터 호환용

   기존 캐릭터 파일 수정 완료 후
   사용 여부 확인 후 제거
======================================== */

export interface StageSpecialEnding {
  id: string;

  title: string;

  triggerTabooId: string;

  description: string[];
}

/* ========================================
   20. 캐릭터 공통 전략 데이터
======================================== */

export interface StageStrategyBase {
  /* 스테이지 번호 */

  stageId: StageId;

  /* 기존 브랜드 */

  currentBrand: string;

  /* 목표 브랜드 */

  targetBrand: string;

  /* 최대 대화 횟수 */

  maxTurns: number;

  /* 캐릭터 성격 */

  personality: string[];

  /* 기존 브랜드에 대한 애착 */

  attachmentReasons: string[];

  /* 효과 없는 설득 방식 */

  ineffectiveArguments: string[];

  /* 숨겨진 공략 조건 */

  hiddenWeakness: string;

  /* 효과적인 설득 방식 */

  effectiveArguments: string[];

  /* 설득 예시 */

  persuasionExamples: string[];

  /* AI 성공 대사 참고 예시 */

  successReactions: string[];

  /* AI 실패 대사 참고 예시 */

  failureReactions: string[];
}

/* ========================================
   21. AI 캐릭터 상세 설정
======================================== */

export interface AIStageStrategy extends StageStrategyBase {
  /* 캐릭터 호칭 */

  characterName: string;

  /* NPC 기본 말투 */

  speakingStyle: string[];

  /* 캐릭터 세계관 및 배경 설정 */

  backgroundStory: string[];

  /* 평소 행동 및 습관 */

  behaviorPatterns: string[];

  /* AI가 먼저 공개하면 안 되는 정보 */

  privateInformation: string[];

  /* 반드시 유지해야 하는 캐릭터 설정 */

  characterRules: string[];

  /* AI가 대화에서 지켜야 하는 금지사항 */

  forbiddenBehaviors: string[];

  /* 초기 브랜드 충성도 */

  brandLoyalty: number;

  /* 초기 설득도 */

  initialPersuasion: number;

  /* AI 설득 효과 판정 지침 */

  persuasionEvaluation: {
    veryEffective: string[];

    effective: string[];

    neutral: string[];

    ineffective: string[];

    negative: string[];
  };

  /* 캐릭터별 엔딩 4종 */

  endings: StageEndings;
}

/* ========================================
   22. 기존 캐릭터 데이터 호환용
======================================== */

export interface LegacyStageStrategy extends StageStrategyBase {
  specialEnding: StageSpecialEnding;
}

/* ========================================
   23. 캐릭터 전략 통합 타입

   기존 파일과 신규 파일을 동시에 지원
======================================== */

export type StageStrategy =
  | AIStageStrategy
  | LegacyStageStrategy;

/* ========================================
   24. 최종 캐릭터 데이터 구조
======================================== */

export interface StageCharacterData {
  /* 캐릭터 AI 설정 및 엔딩 */

  strategy: AIStageStrategy;

  /* 캐릭터별 역린 */

  taboos: Taboo[];

  /* 캐릭터별 일반 반박 */

  rebuttals: StageRebuttal[];
}