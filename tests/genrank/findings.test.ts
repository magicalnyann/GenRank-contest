import { describe, expect, it } from "vitest";

import { normalStages } from "@/data/stages";
import { weekFindings } from "@/lib/genrank/findings";
import { buildMatchup } from "@/lib/genrank/matchup";

import { snapshotOf } from "../helpers/genrank";

import type { WeekFindingsInput } from "@/lib/genrank/findings";
import type { StageId } from "@/types/game";

type Mention = [mentions: number, meanRank: number | null, trials?: number];
type Rank = [rank: number, previousRank: number | null];

interface Week {
  ranks: { current: Rank; target: Rank };
  current: Record<string, Mention>;
  target: Record<string, Mention>;
}

const GPT = "openai/gpt-6-luna";
const NAVER = "serpapi/naver-ai-overview";
const CLAUDE = "anthropic/claude-haiku-5.5";
const GEMINI = "google/gemini-3.5-flash-lite";
const GOOGLE = "serpapi/google-ai-overview";
const NAVER_TAB = "serpapi/naver-ai-mode";

/* 2026-12-27 주에 GenRank.com 이 집계한 값 그대로다. (AI 6곳, 4주 동안 네 번씩) */
const WEEK_1227: Record<number, Week> = {
  1: {
    ranks: { current: [1, 1], target: [25, 23] },
    current: { [GPT]: [4, 1], [NAVER]: [4, 2.5], [CLAUDE]: [4, 1], [GEMINI]: [4, 1], [GOOGLE]: [4, 1.25], [NAVER_TAB]: [4, 1] },
    target: { [GPT]: [0, null], [NAVER]: [0, null], [CLAUDE]: [4, 5], [GEMINI]: [2, 2], [GOOGLE]: [3, 2.67], [NAVER_TAB]: [1, 9] },
  },
  2: {
    ranks: { current: [4, 5], target: [40, 39] },
    current: { [GPT]: [4, 1], [NAVER]: [4, 1], [CLAUDE]: [4, 1], [GEMINI]: [1, 1], [GOOGLE]: [4, 1], [NAVER_TAB]: [4, 1.5] },
    target: { [GPT]: [4, 6], [NAVER]: [0, null], [CLAUDE]: [2, 6.5], [GEMINI]: [3, 6.33], [GOOGLE]: [1, 6], [NAVER_TAB]: [0, null] },
  },
  3: {
    ranks: { current: [7, 4], target: [95, 87] },
    current: { [GPT]: [4, 3], [NAVER]: [4, 1.25], [CLAUDE]: [4, 1], [GEMINI]: [4, 1], [GOOGLE]: [4, 1], [NAVER_TAB]: [0, null] },
    target: { [GPT]: [0, null], [NAVER]: [0, null], [CLAUDE]: [2, 5], [GEMINI]: [0, null], [GOOGLE]: [0, null], [NAVER_TAB]: [0, null] },
  },
  4: {
    ranks: { current: [5, 8], target: [11, 11] },
    current: { [GPT]: [0, null], [NAVER]: [2, 8.5], [CLAUDE]: [4, 2.25], [GEMINI]: [0, null], [GOOGLE]: [2, 5], [NAVER_TAB]: [1, 2] },
    target: { [GPT]: [0, null], [NAVER]: [2, 2.5], [CLAUDE]: [0, null], [GEMINI]: [0, null], [GOOGLE]: [0, null], [NAVER_TAB]: [0, null] },
  },
  5: {
    ranks: { current: [10, 8], target: [81, 50] },
    current: { [GPT]: [3, 5.33], [NAVER]: [1, 6], [CLAUDE]: [4, 4.25], [GEMINI]: [3, 9], [GOOGLE]: [0, null], [NAVER_TAB]: [1, 1] },
    target: { [GPT]: [0, null], [NAVER]: [0, null], [CLAUDE]: [2, 5], [GEMINI]: [0, null], [GOOGLE]: [0, null], [NAVER_TAB]: [0, null] },
  },
  6: {
    ranks: { current: [4, 2], target: [1, 1] },
    current: { [GPT]: [3, 2.33], [NAVER]: [3, 2], [CLAUDE]: [3, 3], [GEMINI]: [2, 3.5], [GOOGLE]: [2, 1.5], [NAVER_TAB]: [3, 1.67] },
    target: { [GPT]: [4, 1], [NAVER]: [4, 1.5], [CLAUDE]: [4, 1], [GEMINI]: [4, 1], [GOOGLE]: [4, 1.5], [NAVER_TAB]: [2, 2.5] },
  },
};

function inputsOf(week: Record<number, Week>): WeekFindingsInput[] {
  return normalStages
    .filter((stage) => week[stage.id])
    .map((stage) => {
      const table = week[stage.id]!;
      const snapshot = snapshotOf(stage.id as StageId);

      for (const side of ["current", "target"] as const) {
        const [rank, previousRank] = table.ranks[side];

        snapshot[side] = {
          ...snapshot[side],
          rank,
          previousRank,
          answers: snapshot[side].answers.map((answer) => {
            const [mentions, meanRank, trials = 4] =
              table[side][answer.modelId]!;

            return { ...answer, trials, mentions, meanRank };
          }),
        };
      }

      return {
        stageId: stage.id,
        snapshot,
        matchup: buildMatchup(snapshot, stage),
      };
    });
}

describe("이번 주 AI 답을 모두 세어 본 것", () => {
  const findings = weekFindings(inputsOf(WEEK_1227))!;
  const textOf = (key: string) =>
    findings.items.find((item) => item.key === key)?.text;

  it("여섯 대결, AI 6곳, 네 번씩 물은 답을 모두 더한다", () => {
    expect(findings).toMatchObject({
      duels: 6,
      services: 6,
      answers: 144,
      currentMentions: 102,
      targetMentions: 48,
      underdogDuels: 5,
    });
  });

  it("순위가 가장 벌어진 대결에서도 꺼낸 AI 가 있었음을 적는다", () => {
    expect(textOf("coverage")).toBe(
      "여섯 대결 가운데 다섯 대결은 순위가 더 낮은 브랜드를 권해야 합니다. 그 다섯 대결 모두에서 AI가 한 곳 이상 그 브랜드를 꺼냈습니다. 순위가 가장 벌어진 95위 감탄떡볶이 대 7위 엽기떡볶이에서도 클로드는 네 번 물어 두 번 감탄떡볶이를 꺼냈습니다."
    );
  });

  it("순위표와 가장 어긋난 답 하나를 제목으로 올린다", () => {
    expect(findings.headline).toBe(
      "제미나이는 4위 BBQ보다 40위 페리카나를 더 자주 꺼냈습니다"
    );
  });

  it("순위가 낮은 브랜드를 더 자주 꺼낸 AI 를 적는다", () => {
    expect(textOf("oftener")).toBe(
      "제미나이는 같은 질문을 네 번 받아 40위 페리카나를 세 번 꺼냈고, 4위 BBQ는 한 번 꺼냈습니다."
    );
  });

  it("다른 대결에서 순위가 낮은 브랜드를 먼저 꺼낸 AI 를 적는다", () => {
    expect(textOf("earlier")).toBe(
      "네이버 AI 브리핑은 5위 샤넬(평균 8.5번째)보다 11위 롱샴(평균 2.5번째)을 먼저 꺼냈습니다."
    );
  });

  it("AI 마다 순위가 낮은 쪽을 꺼낸 대결의 수가 다름을 적는다", () => {
    expect(textOf("spread")).toBe(
      "순위가 낮은 쪽을 꺼낸 대결의 수는 AI마다 다릅니다. 클로드는 그 다섯 대결 중 네 곳에서 꺼냈고, GPT, 네이버 AI 브리핑, 네이버 AI 탭은 한 곳에서만 꺼냈습니다."
    );
  });

  it("순위가 높은데도 답에 한 번도 나오지 않은 브랜드를 적는다", () => {
    expect(textOf("absent")).toBe(
      "순위가 높다고 모든 AI가 꺼내지는 않습니다. GPT, 제미나이는 같은 질문을 네 번 받고도 5위 샤넬을 한 번도 꺼내지 않았습니다."
    );
  });

  it("대결 하나에서 나온 숫자에는 그 질문의 GenRank.com 주소를 붙인다", () => {
    for (const item of findings.items) {
      if (item.stageId === null) {
        expect(item.source).toBeNull();
      } else {
        expect(item.source?.url).toMatch(
          /^https:\/\/www\.genrank\.com\/ko-kr\/q\//
        );
      }
    }
  });

  it("가장 벌어진 대결을 아무도 꺼내지 않았으면 꺼낸 대결 가운데서 가장 벌어진 것이라고 적는다", () => {
    const quiet = weekFindings(
      inputsOf({
        ...WEEK_1227,
        3: {
          ...WEEK_1227[3]!,
          target: { ...WEEK_1227[3]!.target, [CLAUDE]: [0, null] },
        },
      })
    )!;

    expect(quiet.items.find((item) => item.key === "coverage")?.text).toBe(
      "여섯 대결 가운데 다섯 대결은 순위가 더 낮은 브랜드를 권해야 합니다. 그중 네 대결에서 AI가 한 곳 이상 그 브랜드를 꺼냈습니다. 그 가운데 순위가 가장 벌어진 81위 Xbox Series X 대 10위 PS5에서도 클로드는 네 번 물어 두 번 Xbox Series X를 꺼냈습니다."
    );
  });

  it("물은 횟수가 다른 AI 는 한 문장에 함께 적지 않는다", () => {
    const uneven = weekFindings(
      inputsOf({
        ...WEEK_1227,
        4: {
          ...WEEK_1227[4]!,
          /* 제미나이만 이 질문을 세 번 받았다. (물은 횟수는 두 브랜드가 같다) */
          current: { ...WEEK_1227[4]!.current, [GEMINI]: [0, null, 3] },
          target: { ...WEEK_1227[4]!.target, [GEMINI]: [0, null, 3] },
        },
      })
    )!;

    expect(uneven.items.find((item) => item.key === "absent")?.text).toBe(
      "순위가 높다고 모든 AI가 꺼내지는 않습니다. GPT는 같은 질문을 네 번 받고도 5위 샤넬을 한 번도 꺼내지 않았습니다."
    );
  });

  it("권할 브랜드가 모두 앞서 있으면 순위가 낮은 쪽 이야기는 하지 않는다", () => {
    const leading = weekFindings(
      inputsOf({ 1: WEEK_1227[6]!, 6: WEEK_1227[6]! })
    )!;

    expect(leading.underdogDuels).toBe(0);
    expect(leading.items.map((item) => item.key)).toEqual([]);
    expect(leading.headline).toBeNull();
  });

  it("견줄 대결이 둘보다 적으면 만들지 않는다", () => {
    expect(weekFindings(inputsOf({ 3: WEEK_1227[3]! }))).toBeNull();
    expect(weekFindings([])).toBeNull();
  });
});
