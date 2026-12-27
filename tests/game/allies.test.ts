import { describe, expect, it } from "vitest";

import {
  findAllies,
  findSilentServices,
  serviceLabel,
  startBonusOf,
} from "@/lib/game/allies";

import { PANEL, stage5Snapshot } from "../helpers/genrank";

import type { GenRankStageSnapshot } from "@/lib/genrank/types";

type Mention = [mentions: number, meanRank: number | null];

/* AI 서비스별 언급 횟수와 순서를 바꾼 스냅샷 */
function snapshotWith(answers: {
  current?: Record<string, Mention>;
  target?: Record<string, Mention>;
}): GenRankStageSnapshot {
  const snapshot = stage5Snapshot();

  for (const side of ["current", "target"] as const) {
    snapshot[side].answers = snapshot[side].answers.map((answer) => {
      const [mentions, meanRank] = answers[side]?.[answer.modelId] ?? [0, null];

      return { ...answer, trials: 4, mentions, meanRank };
    });
  }

  return snapshot;
}

const GPT = "openai/gpt-6-luna";
const CLAUDE = "anthropic/claude-haiku-5.5";
const NAVER = "serpapi/naver-ai-overview";

describe("AI 지원군", () => {
  it("권하는 브랜드를 꺼낸 AI 만 지원군이고, 점수가 큰 순서로 준다", () => {
    const allies = findAllies(stage5Snapshot());

    expect(allies).toMatchObject([
      /* 4번 중 2번, PS5(5.25번째)보다 먼저(5번째) */
      { modelId: CLAUDE, label: "클로드", mentions: 2, ahead: true, points: 6 },

      /* 4번 중 1번, PS5 와 같은 순서 */
      { modelId: NAVER, label: "네이버 AI 브리핑", mentions: 1, ahead: false, points: 2 },
    ]);
  });

  it("물을 때마다 먼저 꺼냈으면 10점이다", () => {
    const [best] = findAllies(
      snapshotWith({ current: { [GPT]: [4, 2] }, target: { [GPT]: [4, 1] } })
    );

    expect(best).toMatchObject({ modelId: GPT, ahead: true, points: 10 });
  });

  it("상대 브랜드를 아예 꺼내지 않은 AI 는 먼저 꺼낸 것으로 본다", () => {
    const [only] = findAllies(snapshotWith({ target: { [NAVER]: [2, 3] } }));

    expect(only).toMatchObject({ ahead: true, points: 6 });
  });

  it("가장 최근에 물었을 때도 꺼냈는지 알려 준다. 옮길 글이 없는 까닭이 된다.", () => {
    const snapshot = stage5Snapshot();

    snapshot.target.answers = snapshot.target.answers.map((answer) =>
      answer.modelId === CLAUDE ? { ...answer, latestRank: 3 } : answer
    );

    expect(
      findAllies(snapshot).map(({ modelId, inLatest }) => [modelId, inLatest])
    ).toEqual([
      [CLAUDE, true],
      [NAVER, false],
    ]);
  });

  it("한 번도 꺼내지 않은 AI 를 따로 알려 준다", () => {
    const silent = findSilentServices(stage5Snapshot());

    expect(silent.map((item) => item.modelId)).not.toContain(CLAUDE);
    expect(silent).toHaveLength(PANEL.length - 2);
  });

  it("권하는 브랜드를 꺼낸 AI 가 없으면 지원군도 없다", () => {
    expect(findAllies(snapshotWith({ current: { [GPT]: [4, 1] } }))).toEqual([]);
  });

  it("AI 서비스 이름을 줄이고, 모르는 서비스는 그대로 둔다", () => {
    expect(PANEL.map((model) => serviceLabel({ modelId: model.model_id, name: model.name }))).toEqual([
      "클로드",
      "제미나이",
      "GPT",
      "구글 AI 개요",
      "네이버 AI 탭",
      "네이버 AI 브리핑",
    ]);

    expect(serviceLabel({ modelId: "acme/one", name: "Acme One" })).toBe("Acme One");
  });
});

describe("시작 점수", () => {
  const withRanks = (
    current: [number | null, number | null],
    target: [number | null, number | null]
  ) => {
    const snapshot = stage5Snapshot();

    snapshot.current = { ...snapshot.current, rank: current[0], previousRank: current[1] };
    snapshot.target = { ...snapshot.target, rank: target[0], previousRank: target[1] };

    return startBonusOf(snapshot);
  };

  it("불리한 주에는 0 에서 시작한다", () => {
    expect(withRanks([1, 1], [25, 23])).toEqual({ points: 0, reasons: [] });
  });

  it("권하는 브랜드가 앞서고, 상대는 떨어지고, 내 쪽은 오르면 모두 더한다", () => {
    expect(withRanks([4, 2], [1, 3])).toEqual({
      points: 11,
      reasons: [
        { type: "leading", points: 5 },
        { type: "currentFell", points: 3 },
        { type: "targetRose", points: 3 },
      ],
    });
  });

  it("지난주 순위를 모르면 오르내림을 따지지 않는다", () => {
    expect(withRanks([4, null], [1, null]).points).toBe(5);
    expect(withRanks([null, null], [null, null]).points).toBe(0);
  });
});
