import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { stages } from "@/data/stages";
import {
  getCharacterImagePath,
  getCharacterImagePaths,
  getVoicePath,
} from "@/lib/game/characterFiles";
import { getStageBundle } from "@/lib/server/characters";
import { DEFAULT_VOICE_MAP, type GameEmotion } from "@/store/gameStore";

/* ========================================
   데이터가 가리키는 그림과 소리가 실제로 있는지 확인한다.

   그림이 없으면 화면이 빈 채로 나오므로 배포 전에 잡는다.
======================================== */

const EMOTIONS = Object.keys(DEFAULT_VOICE_MAP) as GameEmotion[];

const missing = (paths: string[]) =>
  paths.filter(
    (path) => !existsSync(join(process.cwd(), "public", decodeURI(path)))
  );

describe("그림과 소리 파일", () => {
  it.each(stages.map((stage) => [stage.id, stage] as const))(
    "STAGE %i 에 쓰는 파일이 모두 있다",
    (stageId, stage) => {
      const bundle = getStageBundle(stageId)!;

      expect(
        missing([
          stage.characterImage,
          stage.chibiImage,
          stage.backgroundImage,
          `/audio/bgm/st${stageId}bgm.mp3`,
          ...EMOTIONS.map((emotion) => getCharacterImagePath(stageId, emotion)),
          ...EMOTIONS.map((emotion) =>
            getVoicePath(stageId, DEFAULT_VOICE_MAP[emotion])
          ),
          ...Object.values(bundle.character.strategy.endings).flatMap(
            (ending) => [ending.imagePath, ending.bgmPath]
          ),
        ])
      ).toEqual([]);
    }
  );

  it("미리 받아 두는 그림에 모든 표정이 들어 있다", () => {
    for (const stage of stages) {
      expect(getCharacterImagePaths(stage.id).sort()).toEqual(
        EMOTIONS.map((emotion) => getCharacterImagePath(stage.id, emotion)).sort()
      );
    }
  });

  it("주소에 한글을 그대로 넣지 않는다", () => {
    for (const stage of stages) {
      for (const emotion of EMOTIONS) {
        expect(getCharacterImagePath(stage.id, emotion)).toMatch(/^[\x20-\x7e]+$/);
        expect(
          getVoicePath(stage.id, DEFAULT_VOICE_MAP[emotion])
        ).toMatch(/^[\x20-\x7e]+$/);
      }
    }
  });
});
