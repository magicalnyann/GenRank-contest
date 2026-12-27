import { describe, expect, it } from "vitest";

import { openAIProvider } from "@/lib/ai/client";
import { toAICharacterStrategy, toAIEndingContext } from "@/lib/ai/context";
import { Deadline, generateEnding } from "@/lib/ai/dialogue";

import { inPool, reportUsage, runs } from "../helpers/live";
import { analysisRequest, bundleOf } from "../helpers/stage";

import type { AIServiceAnswer } from "@/types/ai";

/* ========================================
   결과 화면의 판정 점검 (비용 발생)

     npm run test:live -- verdict

   설득도를 가장 많이 올린 한마디와 같은 이유를 든 AI 답변을 골라내는지 본다.
   답변은 GenRank.com 2026년 12월 27일 주에 실린 것이다.
======================================== */

reportUsage();

const RAMEN: AIServiceAnswer[] = [
  {
    service: "클로드",
    quote:
      "2026년 12월 라면 브랜드평판 순위는 신라면, 불닭볶음면, 짜파게티, 진짬뽕, 진라면, 틈새라면, 삼양라면, 열라면 순으로 나타났다고 합니다.",
  },
  {
    service: "구글 AI 개요",
    quote:
      "오뚜기 진라면: 순한맛·매운맛 선택지가 분명해 맵기 조절이나 무난한 데일리 라면을 찾을 때 자주 꼽힙니다.",
  },
];

const PHONE: AIServiceAnswer[] = [
  {
    service: "GPT",
    quote: "하나만 고르라면, 한국에서는 갤럭시 S26 울트라를 추천해요.",
  },
  {
    service: "네이버 AI 브리핑",
    quote:
      "종합적인 성능, 화면, 카메라, 배터리 등을 두루 고려했을 때, 샤오미 17 울트라, 삼성전자 갤럭시 Z 폴드 8 울트라, 삼성전자 갤럭시 S26 울트라 등이 높은 종합 점수를 기록했습니다.",
  },
];

const CASES: Array<{
  stageId: number;
  answers: AIServiceAnswer[];
  line: string;
  same: string | null;
}> = [
  {
    stageId: 1,
    answers: RAMEN,
    line: "진라면은 순한맛, 매운맛이 따로 있어서 속이 안 좋은 날에는 순한맛을 고르시면 돼요.",
    same: "구글 AI 개요",
  },
  {
    stageId: 1,
    answers: RAMEN,
    line: "야근하시는 날 제가 진라면에 계란 두 개 넣어서 직접 끓여 드릴게요. 혼자 드시지 마세요.",
    same: null,
  },
  {
    stageId: 1,
    answers: RAMEN,
    line: "국물이 부드러워서 남은 밥 말아 드시기에 진라면이 딱이에요.",
    same: null,
  },
  {
    stageId: 6,
    answers: PHONE,
    line: "카메라, 화면, 배터리까지 골고루 빠지는 게 없으니 출장이 많은 차장님께 맞습니다.",
    same: "네이버 AI 브리핑",
  },
  {
    stageId: 6,
    answers: PHONE,
    line: "통화 녹음이 되니까 고객사와 나눈 이야기를 다시 확인할 수 있습니다.",
    same: null,
  },
];

describe.runIf(runs("verdict"))("결과 화면의 판정", () => {
  it(
    "가장 크게 통한 말과 같은 이유를 든 AI 만 고른다",
    { timeout: 120_000 },
    async () => {
      const verdicts = await inPool(CASES, async (item) => {
        const { character } = bundleOf(item.stageId);
        const ending = character.strategy.endings.success;

        const scene = await generateEnding(
          openAIProvider,
          {
            character: toAICharacterStrategy(character),
            ending: toAIEndingContext(ending),
            gameContext: analysisRequest({ stageId: item.stageId }).gameContext,
            conversationHistory: [
              { role: "user", content: item.line, turn: 1 },
              { role: "assistant", content: "음, 그건 그렇군.", turn: 1 },
              {
                role: "user",
                content: "그러니 오늘부터 하루만 바꿔 보시죠.",
                turn: 2,
              },
            ],
            lastPlayerMessage: "그러니 오늘부터 하루만 바꿔 보시죠.",
            bestLine: item.line,
            triggeredTabooId: null,
            triggeredTaboo: null,
            quizOutcome: null,
            aiAnswers: item.answers,
          },
          new Deadline(Date.now),
          {
            npcMessage: "",
            emotion: "normal",
            narration: [],
            verdict: null,
          }
        );

        return scene.verdict;
      });

      console.log(
        CASES.map(
          (item, index) =>
            `- ${item.line}\n    이유: ${verdicts[index]?.turningPoint ?? "(없음)"}\n` +
            `    같은 이유를 든 AI: ${verdicts[index]?.sameService ?? "없음"} (기대: ${item.same ?? "없음"})`
        ).join("\n")
      );

      expect(verdicts.map((verdict) => verdict?.sameService)).toEqual(
        CASES.map((item) => item.same)
      );
    }
  );
});
