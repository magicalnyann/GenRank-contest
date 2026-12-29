import { describe, expect, it } from "vitest";

import { openAIProvider } from "@/lib/ai/client";
import { toAICharacterStrategy, toAIEndingContext } from "@/lib/ai/context";
import { Deadline, generateEnding } from "@/lib/ai/dialogue";
import { CHARACTER_NAMES } from "@/lib/game/labels";
import { ALL_STAGE_IDS } from "@/lib/server/characters";

import { inPool, reportUsage, runs } from "../helpers/live";
import { analysisRequest, bundleOf } from "../helpers/stage";

/* ========================================
   히든 엔딩의 마지막 장면 점검 (비용 발생)

     npm run test:live -- hidden

   설득에 넘어간 척 끝내지 않고, 엔딩마다 적어 둔 숨은 이야기로 끝나는지
   출력한 장면을 읽고 확인한다.
======================================== */

reportUsage();

/* 이긴 판의 마지막 말 */
const LAST_LINE = "그러니 오늘 하루만 저를 믿고 바꿔 보시죠.";

describe.runIf(runs("hidden"))("히든 엔딩의 장면", () => {
  it(
    "정해진 이야기에 맞는 표정과 목소리로 끝난다",
    { timeout: 120_000 },
    async () => {
      const scenes = await inPool([...ALL_STAGE_IDS], async (stageId) => {
        const { character } = bundleOf(stageId);
        const { hidden } = character.strategy.endings;

        const scene = await generateEnding(
          openAIProvider,
          {
            character: toAICharacterStrategy(character),
            ending: toAIEndingContext(hidden),
            gameContext: analysisRequest({ stageId }).gameContext,
            conversationHistory: [
              { role: "user", content: LAST_LINE, turn: 1 },
            ],
            lastPlayerMessage: LAST_LINE,
            bestLine: LAST_LINE,
            triggeredTabooId: null,
            triggeredTaboo: null,
            quizOutcome: null,
            aiAnswers: [],
          },
          new Deadline(Date.now),
          { npcMessage: "", emotion: "normal", narration: [], verdict: null }
        );

        return { stageId, title: hidden.title, ...scene };
      });

      console.log(
        scenes
          .map(
            (scene) =>
              `- ${CHARACTER_NAMES[scene.stageId]} 「${scene.title}」 (${scene.emotion}, ${scene.voice})\n` +
              `    ${scene.narration.join(" ")}\n    "${scene.npcMessage}"`
          )
          .join("\n")
      );

      for (const scene of scenes) {
        /* 비어 있으면 AI 의 답을 쓰지 못해 준비해 둔 장면으로 끝난 것이다. */
        expect(scene.npcMessage, scene.title).not.toBe("");
        expect(scene.narration.length, scene.title).toBeGreaterThan(1);

        /* 승패가 갈릴 때만 쓰는 표정과 목소리 */
        expect(scene.emotion, scene.title).not.toBe("defeat");
        expect(["거절", "항복"], scene.title).not.toContain(scene.voice);
      }
    }
  );
});
