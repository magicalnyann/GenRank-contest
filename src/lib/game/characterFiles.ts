import type { GameEmotion, GameVoice } from "@/store/gameStore";
import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 캐릭터 그림과 목소리 파일의 위치

   서버에서 미리 그리는 화면과 브라우저가 함께 쓴다.
======================================== */

const EMOTION_IMAGES: Record<GameEmotion, string> = {
  normal: "메인",
  smile: "미소",
  doubt: "의심",
  angry: "분노",
  surprised: "당황",
  defeat: "함락",
};

/* 스테이지 5 는 웃는 그림과 의심하는 그림이 따로 있다. */
const STAGE_5_IMAGES: Partial<Record<GameEmotion, string>> = {
  smile: "비웃음",
  doubt: "째려보기",
};

export function getCharacterImagePath(
  stageId: StageId,
  emotion: GameEmotion = "normal"
): string {
  const name =
    (stageId === 5 ? STAGE_5_IMAGES[emotion] : undefined) ??
    EMOTION_IMAGES[emotion] ??
    EMOTION_IMAGES.normal;

  /* 한글 파일 이름을 그대로 두면 이미지 미리 불러오기 헤더(Link)에 넣을 수 없다. */
  return encodeURI(`/images/characters/${stageId}_${name}.webp`);
}

/* 한 스테이지에서 쓰는 표정 전부. 게임을 시작할 때 미리 받아 둔다. */
export function getCharacterImagePaths(stageId: StageId): string[] {
  return (Object.keys(EMOTION_IMAGES) as GameEmotion[]).map((emotion) =>
    getCharacterImagePath(stageId, emotion)
  );
}

/* scripts/build-audio.mjs 가 만드는 파일. soundFile.ts 로 읽어야 들을 수 있다. */
export function getVoicePath(stageId: StageId, voice: GameVoice): string {
  return encodeURI(`/audio/voices/${stageId}_${voice}.bin`);
}
