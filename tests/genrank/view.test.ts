import { describe, expect, it } from "vitest";

import {
  GENRANK_ATTRIBUTION,
  toAIGenRankData,
  toStageGenRank,
  toStageGenRankResponse,
} from "@/lib/genrank/view";

import { stage5Snapshot } from "../helpers/genrank";

/* ========================================
   GenRank 스냅샷을 화면과 NPC 프롬프트에 맞게 옮기기
======================================== */

const STAGE5 = { currentBrand: "PS5", targetBrand: "Xbox Series X" };

describe("브리핑 화면용 데이터", () => {
  it("화면이 쓰는 GenRankData 형태로 만든다", () => {
    expect(toStageGenRank(stage5Snapshot())).toEqual({
      category: "게이밍 하드웨어",
      currentBrand: { name: "플레이스테이션 5", rank: 8, score: 41.1 },
      targetBrand: { name: "Xbox Series X", rank: 50, score: 9 },
      referenceDate: "2026-12-20",
      sourceUrl:
        "https://www.genrank.com/ko-kr/c/products-electronics-gaming",
    });
  });

  it("순위가 없으면 null 그대로 둔다", () => {
    const snapshot = stage5Snapshot();

    snapshot.target = { ...snapshot.target, rank: null, score: null };

    expect(toStageGenRank(snapshot).targetBrand).toEqual({
      name: "Xbox Series X",
      rank: null,
      score: null,
    });
  });
});

describe("API 응답", () => {
  it("데이터가 없으면 출처만 싣는다", () => {
    expect(toStageGenRankResponse(5, STAGE5, null)).toEqual({
      stageId: 5,
      genRank: null,
      detail: null,
      attribution: { text: "출처: GenRank.com", url: "https://www.genrank.com" },
    });
  });

  it("측정 질문과 AI 서비스별 결과, GenRank 페이지 주소를 싣는다", () => {
    const snapshot = stage5Snapshot();
    const response = toStageGenRankResponse(5, STAGE5, snapshot);

    expect(response.genRank).toEqual(toStageGenRank(snapshot));
    expect(response.attribution).toBe(GENRANK_ATTRIBUTION);

    expect(response.detail).toMatchObject({
      weekStart: "2026-12-20",
      methodologyVersion: "7.2",
      category: {
        key: "products-electronics-gaming",
        name: "게이밍 하드웨어",
        total: 286,
        url: "https://www.genrank.com/ko-kr/c/products-electronics-gaming",
      },
      question: {
        text: "가족이 같이 하기 좋은 게임기 추천해 줘",
        fromWeek: "2026-11-29",
        toWeek: "2026-12-20",
        url: "https://www.genrank.com/ko-kr/q/electronics-gaming-best-general-2",
      },
      current: {
        brand: "PS5",
        name: "플레이스테이션 5",
        rank: 8,
        previousRank: 8,
        score: 41.1,
        url: `https://www.genrank.com/ko-kr/e/${encodeURIComponent("플레이스테이션-5")}`,
      },
      target: {
        brand: "Xbox Series X",
        name: "Xbox Series X",
        rank: 50,
        previousRank: 42,
        score: 9,
        url: "https://www.genrank.com/ko-kr/e/xbox-series-x-2",
      },
    });

    expect(response.detail?.current.answers).toEqual(snapshot.current.answers);
    expect(response.detail?.evidence).toEqual(snapshot.evidence);
  });

  it("발췌가 없던 예전 스냅샷은 발췌를 빈 목록으로 싣는다", () => {
    const response = toStageGenRankResponse(
      5,
      STAGE5,
      stage5Snapshot({ evidence: undefined })
    );

    expect(response.detail?.evidence).toEqual([]);
  });

  it("측정 질문이 없는 스냅샷은 question 이 null 이다", () => {
    const response = toStageGenRankResponse(
      5,
      STAGE5,
      stage5Snapshot({ question: null })
    );

    expect(response.detail?.question).toBeNull();
  });
});

describe("NPC 프롬프트용 데이터", () => {
  it("카테고리 순위와 측정 질문의 결과를 구분해서 적는다", () => {
    const data = toAIGenRankData(stage5Snapshot(), STAGE5);

    expect(data).toMatchObject({
      category: "게이밍 하드웨어 (순위에 오른 항목 286개)",
      query: "가족이 같이 하기 좋은 게임기 추천해 줘",
      collectedAt: "2026-12-20",
      sourceUrl: "https://www.genrank.com/ko-kr/c/products-electronics-gaming",
    });

    expect(data.currentBrand).toEqual({
      brandName: "PS5 (GenRank 항목: 플레이스테이션 5)",
      rank: 8,
      score: 41.1,
      summary:
        "카테고리 순위는 지난주에도 같았다. 측정 질문의 답변에서는 최근 4주 동안 AI 서비스 6곳 가운데 5곳이 이 브랜드를 언급했다: " +
        "GPT-6 Luna(4회 중 4회, 평균 5.3번째), Naver AI Briefing(4회 중 2회, 평균 5번째), " +
        "Claude Haiku 5.5(4회 중 4회, 평균 5.3번째), Gemini 3.5 Flash-Lite(4회 중 3회, 평균 9번째), " +
        "Naver AI Tab(4회 중 1회, 평균 1번째). 언급하지 않은 곳: Google AI Overviews.",
    });

    expect(data.targetBrand).toEqual({
      /* 게임에서 부르는 이름과 GenRank 항목 이름이 같으면 한 번만 적는다. */
      brandName: "Xbox Series X",
      rank: 50,
      score: 9,
      summary:
        "카테고리 순위는 지난주 42위였다. 측정 질문의 답변에서는 최근 4주 동안 AI 서비스 6곳 가운데 2곳이 이 브랜드를 언급했다: " +
        "Naver AI Briefing(4회 중 1회, 평균 5번째), Claude Haiku 5.5(4회 중 2회, 평균 5번째). " +
        "언급하지 않은 곳: GPT-6 Luna, Gemini 3.5 Flash-Lite, Google AI Overviews, Naver AI Tab.",
    });
  });

  it("어느 AI 서비스도 언급하지 않은 브랜드", () => {
    const snapshot = stage5Snapshot();

    snapshot.target = {
      ...snapshot.target,
      previousRank: null,
      answers: snapshot.target.answers.map((answer) => ({
        ...answer,
        mentions: 0,
        meanRank: null,
        latestRank: null,
      })),
    };

    expect(toAIGenRankData(snapshot, STAGE5).targetBrand.summary).toBe(
      "측정 질문의 답변에서는 최근 4주 동안 AI 서비스 6곳 가운데 어느 곳도 이 브랜드를 언급하지 않았다."
    );
  });

  it("순위에 없는 브랜드는 없다고 적는다", () => {
    const snapshot = stage5Snapshot({ question: null });

    snapshot.target = {
      ...snapshot.target,
      rank: null,
      score: null,
      previousRank: null,
      answers: [],
    };

    const data = toAIGenRankData(snapshot, STAGE5);

    expect(data.query).toBe("");
    expect(data.targetBrand).toEqual({
      brandName: "Xbox Series X",
      rank: null,
      score: null,
      summary: "이 카테고리 순위에는 오르지 않았다.",
    });
  });

  it("덧붙일 내용이 없으면 요약을 넣지 않는다", () => {
    const snapshot = stage5Snapshot({ question: null });

    snapshot.current = { ...snapshot.current, previousRank: null, answers: [] };

    expect(toAIGenRankData(snapshot, STAGE5).currentBrand).toEqual({
      brandName: "PS5 (GenRank 항목: 플레이스테이션 5)",
      rank: 8,
      score: 41.1,
    });
  });

  it("집계 기간이 한 주뿐이면 그렇게 적는다", () => {
    const snapshot = stage5Snapshot();

    snapshot.question = { ...snapshot.question!, fromWeek: "2026-12-20" };

    expect(toAIGenRankData(snapshot, STAGE5).currentBrand.summary).toContain(
      "측정 질문의 답변에서는 이번 측정에서 AI 서비스 6곳 가운데 5곳이 이 브랜드를 언급했다"
    );
  });
});
