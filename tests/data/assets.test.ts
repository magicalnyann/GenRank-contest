import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { stages } from "@/data/stages";
import { PLAYER_ENDINGS } from "@/data/taboos/player";
import { VOICES } from "@/lib/ai/schema";
import { assetUrl } from "@/lib/assetUrl";
import { SOUND_PATHS } from "@/lib/client/sound";
import {
  getCharacterImagePath,
  getCharacterImagePaths,
  getVoicePath,
} from "@/lib/game/characterFiles";
import {
  cardImagePath,
  lockedEndingArt,
  lockedTabooArt,
  tabooImagePath,
} from "@/lib/game/collectionArt";
import { scramble } from "@/lib/game/scramble";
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

/* 목소리와 효과음은 저장소에 없다. (README 의 "출처") 받아 둔 컴퓨터에서만 확인한다. */
const hasSounds = existsSync(join(process.cwd(), "public/audio/voices"));

describe("그림과 소리 파일", () => {
  it.each(stages.map((stage) => [stage.id, stage] as const))(
    "STAGE %i 에 쓰는 파일이 모두 있다",
    (stageId, stage) => {
      const bundle = getStageBundle(stageId)!;

      const endings = Object.values(bundle.character.strategy.endings);

      const pictures = [
        ...endings.map((ending) => ending.imagePath),
        ...bundle.character.taboos.map((taboo) => tabooImagePath(taboo.id)),
      ];

      expect(
        missing([
          stage.characterImage,
          stage.chibiImage,
          stage.backgroundImage,
          `/audio/bgm/st${stageId}bgm.mp3`,
          ...EMOTIONS.map((emotion) => getCharacterImagePath(stageId, emotion)),
          ...pictures,
          ...pictures.map(cardImagePath),
          ...endings.map((ending) => ending.bgmPath),
        ])
      ).toEqual([]);
    }
  );

  it("주인공 엔딩에 쓰는 그림과 노래가 모두 있다", () => {
    expect(
      missing(
        PLAYER_ENDINGS.flatMap(({ imagePath, bgmPath }) => [
          imagePath,
          cardImagePath(imagePath),
          bgmPath,
        ])
      )
    ).toEqual([]);
  });

  it("첫 화면의 큰 그림과 순위를 받지 못했을 때의 고양이가 모두 있다", () => {
    expect(
      missing([
        "/images/backgrounds/main-visual.webp",
        "/images/ui/genrank-error.webp",
        ...stages.map((stage) => `/images/ui/genrank-cat-${stage.id}.webp`),
      ])
    ).toEqual([]);
  });

  it("도감의 모자이크와 퀴즈 음악이 있다", () => {
    expect(
      missing([
        "/images/endings/locked.webp",
        "/images/taboos/locked.webp",
        "/audio/bgm/quiz.mp3",
      ])
    ).toEqual([]);
  });

  it.skipIf(!hasSounds)("목소리와 효과음이 모두 있고, 되돌리면 들을 수 있다", () => {
    const voices = stages.flatMap((stage) =>
      VOICES.map((voice) => getVoicePath(stage.id, voice))
    );

    expect(SOUND_PATHS.length).toBeGreaterThan(0);
    expect(missing([...voices, ...SOUND_PATHS])).toEqual([]);

    const start = (path: string) => {
      const file = readFileSync(join(process.cwd(), "public", decodeURI(path)));

      return Buffer.from(scramble(new Uint8Array(file))).toString("latin1", 0, 4);
    };

    /* 목소리는 MP3, 효과음은 WAV 다. */
    for (const path of voices) {
      expect(start(path)).toMatch(/^(ID3|\xff[\xe0-\xff])/);
    }
    for (const path of SOUND_PATHS) expect(start(path)).toBe("RIFF");
  });

  it("섞은 소리는 한 번 더 섞으면 원래대로 돌아온다", () => {
    const sound = Uint8Array.from({ length: 600 }, (_, index) => index % 251);

    expect(scramble(sound.slice())).not.toEqual(sound);
    expect(scramble(scramble(sound.slice()))).toEqual(sound);
  });

  it("역린 ID 로 그림 파일을 찾는다", () => {
    expect(tabooImagePath("S05_T06")).toBe(
      "/images/taboos/stage05_taboo06.webp"
    );
    expect(cardImagePath(tabooImagePath("S01_T02"))).toBe(
      "/images/taboos/stage01_taboo02_card.webp"
    );
  });

  it("모자이크에서 제 그림의 자리를 가리킨다", () => {
    expect(lockedEndingArt(1, "success").backgroundPosition).toBe("0% 0%");
    expect(lockedEndingArt(4, "failure").backgroundPosition).toBe("50% 50%");

    /* 숨은 엔딩은 색으로도 알리지 않는다. */
    expect(lockedEndingArt(4, "hidden").backgroundImage).not.toContain("url(");
    expect(lockedTabooArt("S05_T07", 5).backgroundPosition).toMatch(/^100% /);
    expect(lockedTabooArt("S07_T01", 7).backgroundPosition).toBe("0% 100%");
  });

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

describe("그림과 소리 파일의 주소", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("파일 내용으로 만든 값을 뒤에 붙인다", () => {
    vi.stubEnv("ASSET_VERSION", "0a1b2c3d");

    expect(assetUrl("/images/ui/main_title.webp")).toBe(
      "/images/ui/main_title.webp?v=0a1b2c3d"
    );
    expect(lockedTabooArt("S01_T01", 1).backgroundImage).toBe(
      'url("/images/taboos/locked.webp?v=0a1b2c3d")'
    );
  });

  it("값이 없으면 파일의 위치를 그대로 쓴다", () => {
    vi.stubEnv("ASSET_VERSION", "");

    expect(assetUrl("/audio/bgm/quiz.mp3")).toBe("/audio/bgm/quiz.mp3");
  });
});
