import { describe, expect, it } from "vitest";

import { normalStages, stages } from "@/data/stages";
import {
  answersToCompare,
  isWin,
  nextOpponent,
  outcomeText,
  reasonsTitle,
  retryTips,
  unusedAllies,
  upsetText,
} from "@/lib/game/resultStory";
import { buildMatchup } from "@/lib/genrank/matchup";

import { stage5Snapshot, STAGE5_QUOTE } from "../helpers/genrank";
import { bundleOf } from "../helpers/stage";

import type { GameResultResponse } from "@/lib/server/contracts";
import type { StageId } from "@/types/game";

/* ========================================
   결과 화면의 글
======================================== */

const CLAUDE = "anthropic/claude-haiku-5.5";
const NAVER = "serpapi/naver-ai-overview";

const matchup = buildMatchup(stage5Snapshot(), bundleOf(5).stage);

const used = (modelId: string) => ({ modelId, points: 1, turn: 1 });

const withRanks = (current: number | null, target: number | null) => ({
  current: { ...matchup.current, rank: current },
  target: { ...matchup.target, rank: target },
});

const stepped = (title: string, level: string) =>
  [{ title, level }] as unknown as GameResultResponse["taboos"];

describe("승패를 적은 문장", () => {
  it.each(stages)("조사를 맞춘다: $currentBrand, $targetBrand", (stage) => {
    for (const endingType of ["success", "failure", "special", "hidden"] as const) {
      expect(
        outcomeText({ endingType, stageId: stage.id, taboos: [] }, stage)
      ).not.toMatch(/undefined|null|\(|\//);
    }
  });

  it("바뀐 브랜드와 지킨 브랜드를 말한다", () => {
    const [first] = stages;

    expect(
      outcomeText({ endingType: "success", stageId: 1, taboos: [] }, first!)
    ).toBe("이 과장의 최애가 진라면으로 바뀌었습니다");
    expect(
      outcomeText({ endingType: "failure", stageId: 1, taboos: [] }, first!)
    ).toBe("이 과장의 최애는 그대로 신라면입니다");
  });

  it("히든 엔딩은 이긴 판이다", () => {
    const [first] = stages;

    expect(
      outcomeText({ endingType: "hidden", stageId: 1, taboos: [] }, first!)
    ).toBe("이 과장의 숨겨진 결말을 발견했습니다");

    expect(
      reasonsTitle({ endingType: "hidden", bestLine: null, verdict: null })
    ).toBe("이 말이 통했습니다");

    expect(
      (["success", "failure", "special", "hidden"] as const).filter(isWin)
    ).toEqual(["success", "hidden"]);
  });

  it("역린 때문에 진 판은 그렇게 말한다", () => {
    const { stage } = bundleOf(5);
    const ended = (level: string) =>
      outcomeText(
        { endingType: "failure", stageId: 5, taboos: stepped("역린", level) },
        stage
      );

    expect(ended("instant")).toBe("콘솔 게이머의 역린을 밟아 대화가 끝났습니다");

    /* 점수만 깎인 역린은 진 까닭이 아니다. */
    expect(ended("critical")).toBe("콘솔 게이머의 최애는 그대로 PS5입니다");
  });

  it.each([
    [true, 8, 50, "AI 추천 순위 50위 Xbox Series X가 8위 PS5를 이겼습니다."],
    [false, 8, 50, "AI 추천 순위 8위 PS5의 벽을 넘지 못했습니다."],
    [true, 8, null, "AI 추천 순위에 없던 Xbox Series X가 8위 PS5를 이겼습니다."],
    [true, 4, 1, "AI 추천 순위에서 앞선 Xbox Series X가 사람의 마음도 얻었습니다."],
    [false, 4, 1, "AI 추천 순위는 Xbox Series X가 앞서지만, 이번에는 넘어오지 않았습니다."],
  ])("순위와 견준다: 이김 %s, %s위 대 %s위", (isSuccess, current, target, text) => {
    expect(upsetText(isSuccess, withRanks(current, target))).toBe(text);
  });
});

describe("내 말과 AI 들의 이유", () => {
  const verdict = (sameAsAI: boolean | null) => ({
    turningPoint: "이유",
    sameAsAI,
    sameService: sameAsAI ? "구글 AI 개요" : null,
  });

  const bestLine = { text: "말" } as unknown as GameResultResponse["bestLine"];

  it("판정에 따라 제목이 다르다", () => {
    expect(reasonsTitle({ endingType: "success", bestLine, verdict: verdict(true) })).toBe(
      "구글 AI 개요와 같은 이유로 이겼습니다"
    );
    expect(reasonsTitle({ endingType: "success", bestLine, verdict: verdict(false) })).toBe(
      "AI들이 꺼내지 않은 이유로 이겼습니다"
    );

    /* 판정하지 못했으면 같은지 다른지 말하지 않는다. */
    for (const unknown of [verdict(null), null]) {
      expect(reasonsTitle({ endingType: "success", bestLine, verdict: unknown })).toBe(
        "이 말이 통했습니다"
      );
    }

    expect(reasonsTitle({ endingType: "failure", bestLine, verdict: null })).toBe(
      "여기까지는 흔들렸습니다"
    );
    expect(reasonsTitle({ endingType: "failure", bestLine: null, verdict: null })).toBe(
      "이번에는 흔들 말을 찾지 못했습니다"
    );
  });

  it("옮길 글이 있는 답변만, 이번 판에 내민 것부터 세 개까지 보여 준다", () => {
    const [claude, naver] = matchup.allies;
    const quoted = (ally: typeof claude, modelId: string, quote: string | null) => ({
      ...ally!,
      modelId,
      quote,
    });

    const allies = [
      quoted(claude, "a", STAGE5_QUOTE),
      quoted(claude, "b", null),
      quoted(claude, "c", STAGE5_QUOTE),
      quoted(claude, "d", STAGE5_QUOTE),
      quoted(naver, "e", STAGE5_QUOTE),
    ];

    expect(answersToCompare({ allies }, []).map((ally) => ally.modelId)).toEqual([
      "a",
      "c",
      "d",
    ]);
    expect(
      answersToCompare({ allies }, [used("e")]).map((ally) => ally.modelId)
    ).toEqual(["e", "a", "c"]);
  });

  it("나와 같은 이유를 든 답변은 맨 앞에 둔다", () => {
    const allies = ["a", "b", "c", "d"].map((modelId) => ({
      ...matchup.allies[0]!,
      modelId,
      label: `AI ${modelId}`,
      quote: STAGE5_QUOTE,
    }));

    expect(
      answersToCompare({ allies }, [used("b")], "AI d").map((ally) => ally.modelId)
    ).toEqual(["d", "b", "a"]);
  });
});

describe("다음 판에 해 볼 것", () => {
  const lost = (overrides: Partial<GameResultResponse> = {}) =>
    ({
      matchup,
      usedAllies: [],
      clues: { total: 2, found: [] },
      taboos: [],
      finalPersuasion: 40,
      ...overrides,
    }) as unknown as GameResultResponse;

  it("부르지 않은 지원군과 듣지 못한 속사정을 알려 준다", () => {
    expect(retryTips(lost())).toEqual([
      "AI의 답변을 한 번도 내밀지 않았습니다. 두 곳까지 부를 수 있고, 클로드는 설득력을 6 올립니다.",
      "듣지 못한 속사정이 두 가지 있습니다. 권하기 전에 요즘 불편한 점부터 물어보세요.",
    ]);
  });

  it("90%에서 멈춘 판에는 그 까닭부터 말한다", () => {
    expect(retryTips(lost({ finalPersuasion: 90 }))[0]).toBe(
      "설득력 90%에서 멈췄습니다. AI의 답변을 하나라도 내밀면 그 위로 올라갑니다."
    );
  });

  it("한 곳만 불렀으면 남은 한 곳을, 밟은 역린은 이름으로 알려 준다", () => {
    const tips = retryTips(
      lost({
        usedAllies: [used(CLAUDE)],
        clues: { total: 2, found: [{}, {}] } as never,
        taboos: stepped("방구석 석학", "special"),
      })
    );

    expect(tips).toEqual([
      "지원군을 한 곳 더 부를 수 있었습니다. 네이버 AI 브리핑의 답변은 설득력을 2 올립니다.",
      "이번에 밟은 역린 「방구석 석학」에 걸리는 말은 피하세요.",
    ]);
  });

  it("역린 때문에 끝난 판에는 그 말부터 한다", () => {
    const tips = retryTips(
      lost({ taboos: stepped("내 사랑 뚱냥이", "instant") })
    );

    expect(tips).toHaveLength(3);
    expect(tips[0]).toBe(
      "이번에 밟은 역린 「내 사랑 뚱냥이」에 걸리는 말은 피하세요."
    );
  });

  it("할 것을 다 한 판과 순위를 받지 못한 판에는 없는 지원군을 말하지 않는다", () => {
    const found = { total: 2, found: [{}, {}] } as never;

    expect(
      retryTips(lost({ usedAllies: [used(CLAUDE), used(NAVER)], clues: found }))
    ).toEqual([]);
    expect(retryTips(lost({ matchup: null, clues: found }))).toEqual([]);
    expect(unusedAllies(lost({ matchup: null }))).toEqual([]);
  });
});

describe("다음 상대", () => {
  const all = normalStages.map((stage) => stage.id);

  it("아직 이기지 못한 상대 가운데 다음 번호를 고르고, 없으면 앞으로 돌아간다", () => {
    expect(nextOpponent(1, [1])?.id).toBe(2);
    expect(nextOpponent(1, [1, 2, 3])?.id).toBe(4);
    expect(nextOpponent(6, [6])?.id).toBe(1);
    expect(nextOpponent(7, [7])?.id).toBe(1);
  });

  it("여섯 명을 모두 이겼으면 없고, 숨은 상대는 알리지 않는다", () => {
    expect(nextOpponent(6, all)).toBeNull();

    for (const id of all) {
      expect(nextOpponent(id, [id] as StageId[])?.isHidden).not.toBe(true);
    }
  });
});
