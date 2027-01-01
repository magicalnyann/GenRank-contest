import { describe, expect, it } from "vitest";

import { stages } from "@/data/stages";
import {
  evidenceAlly,
  evidenceLines,
  friendMessage,
} from "@/lib/game/friendMessage";
import { buildMatchup } from "@/lib/genrank/matchup";

import { snapshotOf } from "../helpers/genrank";

import type { Matchup } from "@/lib/genrank/matchup";

const CLAUDE = "anthropic/claude-haiku-5.5";
const GEMINI = "google/gemini-3.5-flash-lite";

const stage1 = stages.find((stage) => stage.id === 1)!;
const hidden = stages.find((stage) => stage.isHidden)!;

const ORIGIN = "https://example.test";

/* STAGE 01 의 2026-12-27 주 값: 신라면 1위, 진라면 25위.
   클로드는 네 번 모두, 제미나이는 두 번 진라면을 꺼냈다. */
function matchupOf(
  quotes: Record<string, string | null> = {},
  /* 진라면을 꺼낸 AI 가 한 곳도 없던 주 */
  isQuiet = false
): Matchup {
  const snapshot = snapshotOf(1);

  snapshot.weekStart = "2026-12-27";
  snapshot.question = {
    ...snapshot.question!,
    text: "가장 맛있는 라면과 간편식은?",
  };

  snapshot.current = { ...snapshot.current, rank: 1, previousRank: 1 };
  snapshot.target = {
    ...snapshot.target,
    rank: 25,
    previousRank: 23,
    answers: snapshot.target.answers.map((answer) => ({
      ...answer,
      trials: 4,
      mentions: isQuiet
        ? 0
        : answer.modelId === CLAUDE
          ? 4
          : answer.modelId === GEMINI
            ? 2
            : 0,
      meanRank: isQuiet
        ? null
        : answer.modelId === CLAUDE
          ? 5
          : answer.modelId === GEMINI
            ? 2
            : null,
    })),
  };

  snapshot.evidence = snapshot.evidence!.map((item) => ({
    ...item,
    targetQuote: quotes[item.modelId] ?? null,
  }));

  return buildMatchup(snapshot, stage1);
}

const bestLine = { turn: 3, message: " 덜 매워서 매일 먹어도 안 질려요 ", points: 18 };

describe("말다툼하던 친구에게 보낼 글", () => {
  it("이번 판에 내민 답변을 먼저 고르고, 없으면 옮긴 글이 있는 답변을 고른다", () => {
    const matchup = matchupOf({ [GEMINI]: "진라면 순한맛은 부담이 적습니다." });

    expect(evidenceAlly(matchup)?.modelId).toBe(GEMINI);
    expect(evidenceAlly(matchup, [{ modelId: CLAUDE }])?.modelId).toBe(CLAUDE);
  });

  it("질문, AI 가 꺼낸 횟수, 옮긴 글, 순위를 적는다", () => {
    const matchup = matchupOf({ [CLAUDE]: "오뚜기 진라면은\n국물이 깔끔합니다." });

    expect(evidenceLines(matchup)).toEqual([
      "“가장 맛있는 라면과 간편식은?”라는 질문에 클로드: 진라면을 네 번 물어 모두 꺼냄 · 평균 5번째",
      "“오뚜기 진라면은 국물이 깔끔합니다.”",
      "AI 추천 순위는 진라면 25위, 신라면 1위",
    ]);
  });

  it("긴 답변은 140자에서 끊는다", () => {
    const matchup = matchupOf({ [CLAUDE]: "가".repeat(200) });

    expect(evidenceLines(matchup)[1]).toBe(`“${"가".repeat(140)}…”`);
  });

  it("이긴 판은 통한 말, AI 답, GenRank.com 주소, 대결 주소를 한 글로 묶는다", () => {
    const matchup = matchupOf({ [CLAUDE]: "오뚜기 진라면은 국물이 깔끔합니다." });

    const message = friendMessage(
      { stageId: 1, bestLine, matchup, usedAllies: [], isSuccess: true },
      stage1,
      ORIGIN
    )!;

    expect(message.line).toBe("덜 매워서 매일 먹어도 안 질려요");
    expect(message.sourceUrl).toBe(matchup.question!.url);

    expect(message.text).toBe(
      [
        "“덜 매워서 매일 먹어도 안 질려요”",
        "이 말로 이 과장의 최애를 진라면으로 바꿨습니다. (최애뺏기!)",
        "",
        "AI에게 물어본 결과 (2026년 12월 27일 주, 출처 GenRank.com)",
        "· “가장 맛있는 라면과 간편식은?”라는 질문에 클로드: 진라면을 네 번 물어 모두 꺼냄 · 평균 5번째",
        "· “오뚜기 진라면은 국물이 깔끔합니다.”",
        "· AI 추천 순위는 진라면 25위, 신라면 1위",
        matchup.question!.url,
        "",
        "직접 설득해 보기 https://example.test/stages/1",
      ].join("\n")
    );
  });

  it("그 브랜드를 꺼낸 AI 가 없는 주에는 순위만 붙이고, 답이 없다고 알린다", () => {
    const matchup = matchupOf({}, true);

    expect(matchup.allies).toEqual([]);
    expect(evidenceLines(matchup)).toEqual([
      "AI 추천 순위는 진라면 25위, 신라면 1위",
    ]);

    const won = friendMessage(
      { stageId: 1, bestLine, matchup, usedAllies: [], isSuccess: true },
      stage1,
      ORIGIN
    )!;

    expect(won.hasAnswer).toBe(false);
    expect(won.line).toBe("덜 매워서 매일 먹어도 안 질려요");
    expect(won.evidence).toEqual(["AI 추천 순위는 진라면 25위, 신라면 1위"]);

    expect(
      friendMessage(
        {
          stageId: 1,
          bestLine,
          matchup: matchupOf(),
          usedAllies: [],
          isSuccess: true,
        },
        stage1,
        ORIGIN
      )!.hasAnswer
    ).toBe(true);
  });

  it("진 판에는 내 말을 넣지 않고 AI 답만 보낸다", () => {
    const message = friendMessage(
      {
        stageId: 1,
        bestLine,
        matchup: matchupOf(),
        usedAllies: [],
        isSuccess: false,
      },
      stage1,
      ORIGIN
    )!;

    expect(message.line).toBeNull();
    expect(message.text.startsWith("AI에게 물어본 결과")).toBe(true);
  });

  it("데이터가 없는 판과 히든 스테이지에서는 만들지 않는다", () => {
    expect(
      friendMessage(
        { stageId: 1, bestLine, matchup: null, usedAllies: [], isSuccess: true },
        stage1,
        ORIGIN
      )
    ).toBeNull();

    expect(
      friendMessage(
        {
          stageId: hidden.id,
          bestLine,
          matchup: matchupOf(),
          usedAllies: [],
          isSuccess: true,
        },
        hidden,
        ORIGIN
      )
    ).toBeNull();
  });
});
