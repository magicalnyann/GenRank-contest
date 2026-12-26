import { describe, expect, it } from "vitest";

import { buildStageSnapshot, parseStageSnapshot } from "@/lib/genrank/snapshot";
import { GENRANK_STAGE_IDS, GENRANK_STAGE_SOURCES } from "@/lib/genrank/stages";
import { getStageBundle } from "@/lib/server/characters";

import {
  historyBody,
  NEXT_WEEK,
  PREVIOUS_WEEK,
  questionBody,
  rankingsBody,
  STAGE5_QUOTE,
  stage5Snapshot,
  WEEK,
} from "../helpers/genrank";

import type { StageSnapshotInput } from "@/lib/genrank/snapshot";

/* ========================================
   GenRank 응답 → 스테이지 스냅샷
======================================== */

const SOURCE = GENRANK_STAGE_SOURCES[5];
const FETCHED_AT = "2026-12-23T03:00:00.000Z";

function build(overrides: Partial<StageSnapshotInput> = {}) {
  return buildStageSnapshot({
    stageId: 5,
    source: SOURCE,
    rankings: rankingsBody(SOURCE.categoryKey),
    question: questionBody(5),
    fetchedAt: FETCHED_AT,
    ...overrides,
  });
}

describe("스냅샷 만들기", () => {
  it("순위, 점수, 측정 질문의 AI 서비스별 결과를 그대로 옮긴다", () => {
    expect(build()).toEqual(stage5Snapshot());
  });

  it("AI 서비스는 가중치가 큰 순서로 싣는다", () => {
    expect(build().current.answers.map((answer) => answer.name)).toEqual([
      "GPT-6 Luna",
      "Naver AI Briefing",
      "Claude Haiku 5.5",
      "Gemini 3.5 Flash-Lite",
      "Google AI Overviews",
      "Naver AI Tab",
    ]);
  });

  it("언급 횟수와 순서는 GenRank 가 준 값이다", () => {
    const { current, target } = build();

    expect(current.answers[0]).toEqual({
      modelId: "openai/gpt-6-luna",
      name: "GPT-6 Luna",
      trials: 4,
      mentions: 4,
      meanRank: 5.25,
      latestRank: 6,
    });

    /* 한 번도 언급하지 않은 서비스 */
    expect(target.answers[0]).toEqual({
      modelId: "openai/gpt-6-luna",
      name: "GPT-6 Luna",
      trials: 4,
      mentions: 0,
      meanRank: null,
      latestRank: null,
    });
  });

  it("집계 기간에 한 번도 나오지 않은 항목은 언급 0회로 싣는다", () => {
    const question = questionBody(5);

    /* GenRank 는 그런 항목의 칸을 아예 주지 않는다. */
    question.cells_4w.cells = question.cells_4w.cells.filter(
      (cell) => cell.entity_id !== SOURCE.target.id
    );
    question.entities = question.entities.filter(
      (item) => item.id !== SOURCE.target.id
    );

    const { target } = build({ question });

    expect(target.rank).toBe(50);
    expect(target.answers).toHaveLength(6);

    for (const answer of target.answers) {
      expect(answer).toMatchObject({
        trials: 4,
        mentions: 0,
        meanRank: null,
        latestRank: null,
      });
    }
  });

  it("집계가 없는 AI 서비스는 싣지 않는다", () => {
    const question = questionBody(5);

    question.cells_4w.cells = question.cells_4w.cells.filter(
      (cell) => cell.model_id !== "serpapi/naver-ai-mode"
    );

    expect(build({ question }).current.answers.map((item) => item.name)).toEqual(
      [
        "GPT-6 Luna",
        "Naver AI Briefing",
        "Claude Haiku 5.5",
        "Gemini 3.5 Flash-Lite",
        "Google AI Overviews",
      ]
    );
  });

  it("측정 질문이 다른 주의 결과면 싣지 않는다", () => {
    const snapshot = build({ question: questionBody(5, PREVIOUS_WEEK) });

    expect(snapshot.weekStart).toBe(WEEK);
    expect(snapshot.question).toBeNull();
    expect(snapshot.current.answers).toEqual([]);
    expect(snapshot.current.rank).toBe(8);
  });

  it("아직 측정된 적이 없는 질문은 싣지 않는다", () => {
    const snapshot = build({
      question: {
        ...questionBody(5),
        week_start: null,
        cells_4w: { from_week: null, to_week: null, cells: [] },
      },
    });

    expect(snapshot.question).toBeNull();
    expect(snapshot.current.answers).toEqual([]);
  });

  it("집계 기간이 비어 있으면 기준 주 한 주로 본다", () => {
    const question = questionBody(5);

    const snapshot = build({
      question: {
        ...question,
        cells_4w: { ...question.cells_4w, from_week: null, to_week: null },
      },
    });

    expect(snapshot.question).toMatchObject({ fromWeek: WEEK, toWeek: WEEK });
    expect(parseStageSnapshot(snapshot)).toEqual(snapshot);
  });

  it("GenRank 가 비워 둔 값은 지어내지 않고 비워 둔다", () => {
    const rankings = rankingsBody(SOURCE.categoryKey);
    const row = rankings.rankings.find((item) => item.id === SOURCE.target.id)!;

    const snapshot = build({
      rankings: {
        ...rankings,
        category: { ...rankings.category, name_ko: null },
        methodology_version: null,
        rankings: [
          { id: "00000000-0000-4000-8000-00000000000a", slug: null, name: "", rank: 1, score: null, previous_rank: null },
          ...rankings.rankings.filter((item) => item !== row),
          { ...row, slug: null, score: null, previous_rank: null },
        ],
      },
      question: null,
    });

    expect(snapshot.methodologyVersion).toBe("");

    /* 한국어 이름이 없는 카테고리는 영어 이름으로 부른다. */
    expect(snapshot.category.name).toBe("English name");

    /* 순위는 있지만 점수와 지난주 순위는 없다. slug 는 매핑에 적어 둔 값을 쓴다. */
    expect(snapshot.target).toMatchObject({
      entityId: SOURCE.target.id,
      slug: "xbox-series-x-2",
      name: "Xbox Series X",
      rank: 50,
      score: null,
      previousRank: null,
    });
    expect(snapshot.current).toMatchObject({ rank: 8, score: 41.1365 });
    expect(parseStageSnapshot(snapshot)).toEqual(snapshot);
  });

  it("측정 질문 결과가 없어도 순위는 싣는다", () => {
    const snapshot = build({ question: null });

    expect(snapshot.question).toBeNull();
    expect(snapshot.target).toMatchObject({ rank: 50, score: 9.0206, answers: [] });
  });

  it("id 가 바뀐 항목은 slug 로 찾는다", () => {
    const rankings = rankingsBody(SOURCE.categoryKey);
    const row = rankings.rankings.find((item) => item.id === SOURCE.target.id)!;

    row.id = "00000000-0000-4000-8000-000000000001";

    const { target } = build({ rankings, question: null });

    expect(target).toMatchObject({
      entityId: "00000000-0000-4000-8000-000000000001",
      slug: "xbox-series-x-2",
      rank: 50,
    });
  });
});

describe("AI 답변 발췌와 출처", () => {
  it("GenRank 가 그 답변에서 찾은 브랜드만 발췌한다", () => {
    const { evidence } = build();

    /* PS5 는 최근 답변 두 곳에만 나왔다. */
    expect(
      evidence!.map((item) => [item.name, item.currentQuote, item.targetQuote])
    ).toEqual([
      ["GPT-6 Luna", STAGE5_QUOTE, null],
      ["Naver AI Briefing", null, null],
      ["Claude Haiku 5.5", STAGE5_QUOTE, null],
      ["Gemini 3.5 Flash-Lite", null, null],
      ["Google AI Overviews", null, null],
      ["Naver AI Tab", null, null],
    ]);
  });

  it("같은 사이트는 한 번만, 네 곳까지 싣고 전체 개수를 함께 알려 준다", () => {
    const question = questionBody(5);
    const long = "가".repeat(100);

    question.responses[0]!.citations = [
      { url: "https://a.example/1", domain: "a.example", title: long, type: "other" },
      { url: "https://a.example/2", domain: "a.example", title: "두 번째", type: "other" },
      { url: "http://b.example/", domain: "b.example", title: "  여러   칸 ", type: "other" },
      { url: "https://c.example/", domain: "c.example", title: "", type: "other" },
      { url: "https://d.example/", domain: "d.example", title: "D", type: "other" },
      { url: "https://e.example/", domain: "e.example", title: "E", type: "other" },
      { url: "ftp://f.example/", domain: "f.example", title: "F", type: "other" },
    ];

    const found = build({ question }).evidence!.find(
      (item) => item.modelId === question.responses[0]!.model_id
    )!;

    expect(found.sourceCount).toBe(6);
    expect(found.sources).toEqual([
      {
        title: `${"가".repeat(80)}…`,
        domain: "a.example",
        url: "https://a.example/1",
      },
      { title: "여러 칸", domain: "b.example", url: "http://b.example/" },
      { title: "c.example", domain: "c.example", url: "https://c.example/" },
      { title: "D", domain: "d.example", url: "https://d.example/" },
    ]);
  });

  it("답변 원문은 스냅샷에 남기지 않는다", () => {
    expect(JSON.stringify(build())).not.toContain("1순위는 스위치 2");
  });

  it("답변이 없는 AI 서비스는 싣지 않는다", () => {
    const question = questionBody(5);

    question.responses = question.responses.filter(
      (item) => item.model_id !== "openai/gpt-6-luna"
    );

    expect(build({ question }).evidence!.map((item) => item.name)).not.toContain(
      "GPT-6 Luna"
    );
  });

  it("측정 질문의 결과가 없으면 비워 둔다", () => {
    expect(build({ question: null }).evidence).toEqual([]);
  });
});

describe("순위표 첫 장에 없는 항목", () => {
  const hidden = new Set([SOURCE.target.id]);

  it("기록에서 기준 주의 순위와 점수를 읽는다", () => {
    const { target, current } = build({
      rankings: rankingsBody(SOURCE.categoryKey, WEEK, { hidden }),
      history: {
        target: historyBody(SOURCE.categoryKey, SOURCE.target.id),
      },
    });

    expect(target).toMatchObject({
      entityId: SOURCE.target.id,
      name: "Xbox Series X",
      rank: 50,
      score: 9.0206,
    });
    expect(current.rank).toBe(8);
  });

  it("측정 방식의 주 버전이 같을 때만 지난주 순위를 싣는다", () => {
    const rankings = rankingsBody(SOURCE.categoryKey, WEEK, { hidden });
    const history = historyBody(SOURCE.categoryKey, SOURCE.target.id);

    /* 7.1 → 7.2 는 이어지는 버전이다. */
    expect(build({ rankings, history: { target: history } }).target.previousRank).toBe(
      42
    );

    history.weeks[0]!.methodology_version = "6.3";

    expect(
      build({ rankings, history: { target: history } }).target.previousRank
    ).toBeNull();

    /* 버전을 알 수 없는 주와도 비교하지 않는다. */
    expect(
      build({
        rankings,
        history: {
          target: {
            ...history,
            weeks: history.weeks.map((item) => ({
              ...item,
              methodology_version: null,
            })),
          },
        },
      }).target.previousRank
    ).toBeNull();

    expect(
      build({
        rankings: { ...rankings, methodology_version: null },
        history: { target: historyBody(SOURCE.categoryKey, SOURCE.target.id) },
      }).target.previousRank
    ).toBeNull();
  });

  it("기록에도 없으면 순위를 지어내지 않는다", () => {
    const { target } = build({
      rankings: rankingsBody(SOURCE.categoryKey, WEEK, { hidden }),
    });

    expect(target).toMatchObject({
      entityId: SOURCE.target.id,
      name: "Xbox Series X",
      rank: null,
      score: null,
      previousRank: null,
    });

    /* 측정 질문의 결과는 순위와 별개로 싣는다. */
    expect(target.answers).toHaveLength(6);
  });

  it("어디에도 없는 항목은 이름을 slug 로 대신한다", () => {
    const question = questionBody(5);

    question.entities = question.entities.filter(
      (item) => item.id !== SOURCE.target.id
    );
    question.cells_4w.cells = question.cells_4w.cells.filter(
      (cell) => cell.entity_id !== SOURCE.target.id
    );

    const { target } = build({
      rankings: rankingsBody(SOURCE.categoryKey, WEEK, { hidden }),
      question,
    });

    expect(target).toMatchObject({
      name: "xbox series x 2",
      rank: null,
      score: null,
    });
  });
});

describe("전 스테이지", () => {
  it("스테이지마다 다른 카테고리·질문·항목을 가리킨다", () => {
    const questions = new Set<string>();
    const entities = new Set<string>();

    for (const stageId of GENRANK_STAGE_IDS) {
      const source = GENRANK_STAGE_SOURCES[stageId];

      expect(getStageBundle(stageId)).not.toBeNull();
      expect(source.current.id).not.toBe(source.target.id);

      questions.add(source.questionSlug);
      entities.add(source.current.id);
      entities.add(source.target.id);
    }

    expect(questions.size).toBe(7);
    expect(entities.size).toBe(14);
  });

  it("같은 카테고리를 쓰는 스테이지도 각자의 브랜드를 찾는다", () => {
    const rankings = rankingsBody("services-restaurant-brands");

    const chicken = buildStageSnapshot({
      stageId: 2,
      source: GENRANK_STAGE_SOURCES[2],
      rankings,
      question: questionBody(2),
      fetchedAt: FETCHED_AT,
    });

    const tteokbokki = buildStageSnapshot({
      stageId: 3,
      source: GENRANK_STAGE_SOURCES[3],
      rankings,
      question: questionBody(3),
      fetchedAt: FETCHED_AT,
    });

    expect(chicken.current).toMatchObject({ name: "BBQ", rank: 5 });
    expect(chicken.target).toMatchObject({ name: "페리카나", rank: 39 });
    expect(chicken.question?.text).toBe("치킨 프랜차이즈 순위 알려줘");
    expect(tteokbokki.current).toMatchObject({ name: "동대문 엽기떡볶이", rank: 4 });
    expect(tteokbokki.target).toMatchObject({ name: "감탄떡볶이", rank: 87 });
    expect(tteokbokki.category).toEqual({
      key: "services-restaurant-brands",
      name: "외식 프랜차이즈",
      total: 236,
    });
  });
});

describe("보관한 스냅샷 읽기", () => {
  it("JSON 으로 저장했다가 읽어도 같다", () => {
    const snapshot = stage5Snapshot();

    expect(parseStageSnapshot(JSON.parse(JSON.stringify(snapshot)))).toEqual(
      snapshot
    );
  });

  it("순위가 없는 스냅샷도 받아들인다", () => {
    const snapshot = stage5Snapshot({ question: null });

    snapshot.target = {
      ...snapshot.target,
      rank: null,
      score: null,
      previousRank: null,
      answers: [],
    };

    expect(parseStageSnapshot(snapshot)).toEqual(snapshot);
  });

  it("형식이 맞지 않으면 없는 것으로 본다", () => {
    const withoutWeek: Record<string, unknown> = { ...stage5Snapshot() };

    delete withoutWeek.weekStart;

    expect(parseStageSnapshot(null)).toBeNull();
    expect(parseStageSnapshot("스냅샷")).toBeNull();
    expect(parseStageSnapshot({})).toBeNull();
    expect(parseStageSnapshot(withoutWeek)).toBeNull();
    expect(parseStageSnapshot({ ...stage5Snapshot(), stageId: 8 })).toBeNull();
    expect(
      parseStageSnapshot({ ...stage5Snapshot(), weekStart: "12/20/2026" })
    ).toBeNull();
    expect(
      parseStageSnapshot({
        ...stage5Snapshot(),
        current: { ...stage5Snapshot().current, rank: "8위" },
      })
    ).toBeNull();
  });

  it("발췌가 없던 예전 스냅샷도 읽고, 발췌의 형식만 다르면 발췌만 버린다", () => {
    const { evidence, ...old } = stage5Snapshot();

    expect(parseStageSnapshot(old)).toEqual(old);

    const broken = parseStageSnapshot({
      ...old,
      evidence: [
        {
          ...evidence![0]!,
          sources: [{ title: "X", domain: "x", url: "javascript:alert(1)" }],
        },
      ],
    });

    expect(broken).not.toBeNull();
    expect(broken!.evidence).toBeUndefined();
    expect(broken!.current).toEqual(old.current);
  });

  it("다음 주 스냅샷도 같은 형식이다", () => {
    const snapshot = build({
      rankings: rankingsBody(SOURCE.categoryKey, NEXT_WEEK),
      question: questionBody(5, NEXT_WEEK),
    });

    expect(snapshot.weekStart).toBe(NEXT_WEEK);
    expect(snapshot.current).toMatchObject({ rank: 9, previousRank: 8 });
    expect(parseStageSnapshot(snapshot)).toEqual(snapshot);
  });
});
