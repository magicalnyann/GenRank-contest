import { describe, expect, it } from "vitest";

import { stages } from "@/data/stages";
import { STAGE_OPENINGS } from "@/data/openings";
import { openingLineOf } from "@/lib/game/opening";
import { buildMatchup, matchupFact } from "@/lib/genrank/matchup";

import { stage5Snapshot } from "../helpers/genrank";
import { bundleOf } from "../helpers/stage";

import type { GenRankStageSnapshot } from "@/lib/genrank/types";

type Mention = [mentions: number, meanRank: number | null];

const GPT = "openai/gpt-6-luna";
const CLAUDE = "anthropic/claude-haiku-5.5";
const GEMINI = "google/gemini-3.5-flash-lite";
const NAVER = "serpapi/naver-ai-overview";

const LABELS = { current: "샤넬", target: "롱샴" };

function snapshotWith(
  current: Record<string, Mention>,
  target: Record<string, Mention>
): GenRankStageSnapshot {
  const snapshot = stage5Snapshot();

  for (const [side, table] of [
    ["current", current],
    ["target", target],
  ] as const) {
    snapshot[side].answers = snapshot[side].answers.map((answer) => {
      const [mentions, meanRank] = table[answer.modelId] ?? [0, null];

      return { ...answer, trials: 4, mentions, meanRank };
    });
  }

  return snapshot;
}

describe("이번 주 대결 정보", () => {
  it("순위, 측정 주, GenRank 주소를 그대로 옮긴다", () => {
    const matchup = buildMatchup(stage5Snapshot(), bundleOf(5).stage);

    expect(matchup).toMatchObject({
      weekStart: "2026-12-20",
      category: {
        name: "게이밍 하드웨어",
        total: 286,
        url: "https://www.genrank.com/ko-kr/c/products-electronics-gaming",
      },
      question: {
        text: "가족이 같이 하기 좋은 게임기 추천해 줘",
        url: "https://www.genrank.com/ko-kr/q/electronics-gaming-best-general-2",
      },
      current: { brand: "PS5", label: "PS5", name: "플레이스테이션 5", rank: 8 },
      target: {
        brand: "Xbox Series X",
        rank: 50,
        previousRank: 42,
        url: "https://www.genrank.com/ko-kr/e/xbox-series-x-2",
      },
      proofLimit: 90,
      maxCalls: 2,
    });
  });

  it("이번 주에 지원군이 없으면 상한을 두지 않는다", () => {
    const matchup = buildMatchup(
      snapshotWith({ [GPT]: [4, 1] }, {}),
      bundleOf(5).stage
    );

    expect(matchup.allies).toEqual([]);
    expect(matchup.proofLimit).toBeNull();
  });
});

describe("이번 주 답변에서 눈에 띄는 사실", () => {
  const factOf = (
    current: Record<string, Mention>,
    target: Record<string, Mention>
  ) => matchupFact(snapshotWith(current, target), LABELS);

  it("꺼낸 곳이 없을 때", () => {
    expect(factOf({ [GPT]: [4, 1] }, {}).headline).toBe(
      "AI 여섯 곳 가운데 롱샴을 꺼낸 곳이 한 곳도 없습니다."
    );
  });

  it("한 곳만 꺼냈는데 상대보다 먼저일 때", () => {
    expect(factOf({ [NAVER]: [2, 8.5] }, { [NAVER]: [2, 2.5] })).toEqual({
      headline:
        "네이버 AI 브리핑은 샤넬(평균 8.5번째)보다 롱샴(평균 2.5번째)을 먼저 꺼냈습니다.",
      detail: "나머지 다섯 곳은 롱샴을 한 번도 꺼내지 않았습니다.",
    });
  });

  it("한 곳만 뒤늦게 꺼냈을 때", () => {
    expect(factOf({ [CLAUDE]: [4, 1] }, { [CLAUDE]: [2, 5] })).toEqual({
      headline: "AI 여섯 곳 가운데 롱샴을 꺼낸 곳은 클로드 한 곳뿐입니다.",
      detail: "네 번 물어 두 번 꺼냈습니다.",
    });
  });

  it("여러 곳이 상대보다 먼저 꺼냈을 때", () => {
    expect(
      factOf(
        { [GPT]: [4, 2], [CLAUDE]: [4, 3], [GEMINI]: [4, 1] },
        { [GPT]: [4, 1], [CLAUDE]: [4, 1], [GEMINI]: [4, 2] }
      )
    ).toEqual({
      headline: "AI 여섯 곳 가운데 두 곳이 샤넬보다 롱샴을 먼저 꺼냈습니다.",
      detail: "GPT와 클로드입니다.",
    });
  });

  it("먼저 꺼낸 곳은 없어도 더 자주 꺼낸 곳이 있을 때", () => {
    expect(
      factOf(
        { [GPT]: [4, 1], [GEMINI]: [1, 1] },
        { [GPT]: [4, 6], [GEMINI]: [3, 6] }
      ).headline
    ).toBe("제미나이는 네 번 물어 롱샴을 세 번, 샤넬은 한 번 꺼냈습니다.");
  });

  it("모두 뒤에 꺼냈을 때", () => {
    expect(
      factOf(
        { [GPT]: [4, 1], [CLAUDE]: [4, 1], [GEMINI]: [4, 1] },
        { [CLAUDE]: [4, 5], [GEMINI]: [2, 2] }
      ).headline
    ).toBe(
      "AI 여섯 곳 가운데 두 곳이 롱샴을 꺼냈지만, 샤넬보다 먼저 꺼낸 곳은 없습니다."
    );
  });
});

describe("첫 대사", () => {
  const ranks = (current: number | null, target: number | null) => {
    const snapshot = stage5Snapshot();

    snapshot.current = { ...snapshot.current, rank: current };
    snapshot.target = { ...snapshot.target, rank: target };

    return snapshot;
  };

  it.each(stages.map((stage) => stage.id))(
    "STAGE %i 은 순위에 따라 다른 말로 시작하고, 숫자를 빠뜨리지 않는다",
    (stageId) => {
      const ahead = openingLineOf(stageId, ranks(3, 40)).message;
      const behind = openingLineOf(stageId, ranks(40, 3)).message;
      const unranked = openingLineOf(stageId, ranks(3, null)).message;
      const plain = openingLineOf(stageId, null).message;

      expect(new Set([ahead, behind, unranked, plain]).size).toBe(4);

      for (const line of [ahead, behind]) {
        expect(line).toContain("3위");
        expect(line).toContain("40위");
        expect(line).toContain("GenRank");
      }

      expect(unranked).toContain("3위");
      expect(plain).not.toMatch(/\d+위/);

      for (const line of [ahead, behind, unranked, plain]) {
        expect(line).not.toMatch(/[{}]|null/);
        expect(line.length).toBeLessThanOrEqual(150);
      }
    }
  );

  it("먼저 말하지 않기로 한 사정을 첫 대사에서 흘리지 않는다", () => {
    const secrets: Partial<Record<number, RegExp>> = {
      1: /박 차장|손실|퇴직/,
      2: /황올수호단장|847|불매/,
      3: /아딸|학창/,
      4: /변호사|로펌/,
      5: /플래티넘|83|게이머스코어/,
      6: /놀릴까|업무 기능/,
      7: /손자|아버지/,
    };

    for (const stage of stages) {
      for (const line of Object.values(STAGE_OPENINGS[stage.id])) {
        expect(line).not.toMatch(secrets[stage.id]!);
      }
    }
  });
});
