import { existsSync } from "node:fs";
import { join } from "node:path";

import { beforeAll, describe, expect, it, vi } from "vitest";

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { groupByStage } from "@/components/collection/CollectionParts";
import { normalStages, stages } from "@/data/stages";
import {
  answerSummary,
  missingQuoteText,
  testimonyLine,
} from "@/lib/game/testimony";
import {
  hookRanks,
  moveText,
  startBonusReasons,
} from "@/lib/game/weekStory";
import { serviceAnswers } from "@/lib/genrank/answers";
import {
  dayLabel,
  nextRankText,
  nextWeekDay,
  orderText,
  rankLabel,
  rankMove,
  weekLabel,
} from "@/lib/genrank/format";
import { buildMatchup } from "@/lib/genrank/matchup";
import {
  BRAND_PAGES,
  brandPath,
  CATEGORY_PAGES,
  categoryPath,
  QUESTION_PAGES,
  questionPath,
} from "@/lib/genrank/pages";
import { GENRANK_STAGE_SOURCES } from "@/lib/genrank/stages";
import { toStageGenRankResponse } from "@/lib/genrank/view";
import { getGameRepository } from "@/lib/server/repository";
import { SITE_URL } from "@/lib/site";

import {
  snapshotOf,
  stage5Snapshot,
  STAGE5_QUOTE,
  WEEK,
} from "../helpers/genrank";
import { bundleOf } from "../helpers/stage";

/* ========================================
   GenRank 데이터를 옮겨 적는 화면들
======================================== */

describe("날짜와 순위", () => {
  it("측정 주를 읽기 쉽게 적고, 해가 바뀌어도 다음 일요일을 맞힌다", () => {
    expect(weekLabel("2026-12-27")).toBe("2026년 12월 27일 주");
    expect(dayLabel("2027-01-03")).toBe("1월 3일");
    expect(nextWeekDay("2026-12-27")).toBe("1월 3일");
    expect(nextWeekDay("2027-02-22")).toBe("3월 1일");
  });

  it("다음 순위가 나올 날이 지났으면 지나간 날짜를 적지 않는다", () => {
    expect(nextRankText("2026-12-27", false)).toBe(
      "다음 순위는 1월 3일에 나옵니다."
    );
    expect(nextRankText("2026-12-27", true)).toBe(
      "받는 대로 새 순위로 바뀝니다."
    );
  });

  it("순위가 없으면 순위 밖이라고 적고, 오르내림을 따지지 않는다", () => {
    expect(rankLabel(25)).toBe("25위");
    expect(rankLabel(null)).toBe("순위 밖");

    expect(rankMove({ rank: 25, previousRank: 23 })).toBe("down");
    expect(rankMove({ rank: 1, previousRank: 2 })).toBe("up");
    expect(rankMove({ rank: 1, previousRank: 1 })).toBe("same");
    expect(rankMove({ rank: null, previousRank: 1 })).toBeNull();
    expect(rankMove({ rank: 1, previousRank: null })).toBeNull();
  });

  it("평균 순서는 소수 첫째 자리까지만 적는다", () => {
    expect(orderText(5)).toBe("5번째");
    expect(orderText(2.6666)).toBe("2.7번째");
  });
});

describe("한 주 사이에 바뀐 것", () => {
  const matchup = buildMatchup(stage5Snapshot(), bundleOf(5).stage);
  const { target } = matchup;

  it("지난주와 견준 순위를 적는다", () => {
    expect(moveText(target)).toBe("지난주 42위에서 50위로 내려감");
    expect(moveText({ ...target, rank: 40 })).toBe("지난주 42위에서 40위로 올라감");
    expect(moveText({ ...target, rank: 42 })).toBe("지난주와 같은 42위");
    expect(moveText({ ...target, previousRank: null })).toBe("50위");
    expect(moveText({ ...target, rank: null })).toBe("순위 밖");
  });

  it("상대의 최애가 앞서 있는 대결만 첫 화면의 물음에 순위를 댄다", () => {
    const { current } = matchup;
    const line = { brand: "PS5가", rank: `${current.rank}위` };

    expect(hookRanks([matchup])).toEqual([line]);
    expect(
      hookRanks([{ ...matchup, target: { ...target, rank: null } }])
    ).toEqual([line]);

    expect(hookRanks([{ ...matchup, target: { ...target, rank: 1 } }])).toEqual(
      []
    );
    expect(
      hookRanks([{ ...matchup, current: { ...current, rank: null } }])
    ).toEqual([]);

    /* 받지 못한 대결은 건너뛰고, 받은 대결은 차례를 지킨다. */
    const other = { ...matchup, current: { ...current, label: "샤넬", rank: 5 } };

    expect(hookRanks([null, matchup, null, other])).toEqual([
      line,
      { brand: "샤넬이", rank: "5위" },
    ]);
  });

  it("좁은 휴대폰에서 한 줄을 넘는 이름은 첫 화면의 물음에 쓰지 않는다", () => {
    const { current } = matchup;
    const withLabel = (label: string) =>
      hookRanks([{ ...matchup, current: { ...current, label } }]);

    expect(withLabel("엽기떡볶이")).toHaveLength(1);
    expect(withLabel("아이폰 18 프로 맥스")).toEqual([]);
  });

  it("먼저 얻고 시작하는 점수마다 까닭을 적는다", () => {
    expect(startBonusReasons(matchup)).toEqual([]);
    expect(
      startBonusReasons({
        ...matchup,
        startBonus: {
          points: 8,
          reasons: [
            { type: "leading", points: 5 },
            { type: "currentFell", points: 3 },
          ],
        },
      })
    ).toEqual([
      { text: "Xbox Series X가 PS5보다 앞서 있음", points: 5 },
      { text: "PS5가 지난주보다 내려감", points: 3 },
    ]);
  });
});

describe("AI 의 답변을 글로 적기", () => {
  const answer = { label: "클로드", trials: 4, mentions: 2, meanRank: 5 };

  it("물은 횟수와 꺼낸 횟수, 순서를 그대로 적는다", () => {
    expect(answerSummary(answer)).toBe("네 번 물어 두 번 꺼냄 · 평균 5번째");
    expect(answerSummary({ ...answer, mentions: 4 })).toBe(
      "네 번 물어 모두 꺼냄 · 평균 5번째"
    );
    expect(answerSummary({ ...answer, mentions: 0, meanRank: null })).toBe(
      "네 번 물어 한 번도 안 꺼냄"
    );
  });

  it("지원군만 붙였을 때 대신 하는 말도 횟수를 부풀리지 않는다", () => {
    expect(testimonyLine(answer, "Xbox Series X")).toBe(
      "클로드에 네 번 물었더니 두 번은 Xbox Series X를 꺼냈어요. 이 답변 한번 보세요."
    );
  });

  it("옮길 글이 없는 까닭을 나눠 적는다", () => {
    expect(missingQuoteText(false)).toContain("꺼내지 않아");
    expect(missingQuoteText(true)).toContain("아직 받지 못했습니다");
  });

  it("AI 서비스를 내 편, 상대 편, 둘 다 아닌 곳으로 나눈다", () => {
    const { stage } = bundleOf(5);
    const { detail } = toStageGenRankResponse(5, stage, stage5Snapshot());
    const answers = serviceAnswers(detail!);

    expect(answers.map(({ label, side }) => [label, side])).toEqual([
      ["클로드", "ally"],
      ["네이버 AI 브리핑", "ally"],
      ["GPT", "rival"],
      ["제미나이", "rival"],
      ["네이버 AI 탭", "rival"],
      ["구글 AI 개요", "silent"],
    ]);
    expect(answers[0]).toMatchObject({
      target: { trials: 4, mentions: 2, meanRank: 5, latestRank: null },
      targetQuote: null,
      currentQuote: STAGE5_QUOTE,
      sourceCount: 3,
    });
  });
});

describe("브랜드, 질문, 카테고리 페이지", () => {
  it("공개된 대결마다 두 브랜드와 질문 페이지가 있고, 주소가 겹치지 않는다", () => {
    expect(BRAND_PAGES).toHaveLength(normalStages.length * 2);
    expect(new Set(BRAND_PAGES.map((page) => page.slug)).size).toBe(
      BRAND_PAGES.length
    );

    for (const { id } of normalStages) {
      expect(brandPath(id, "current")).not.toBeNull();
      expect(brandPath(id, "target")).not.toBeNull();
      expect(questionPath(id)).toBe(
        `/questions/${GENRANK_STAGE_SOURCES[id].questionSlug}`
      );
    }

    expect(QUESTION_PAGES).toHaveLength(normalStages.length);
  });

  it("모든 대결이 카테고리 페이지 하나에 들어 있다", () => {
    const listed = CATEGORY_PAGES.flatMap((page) =>
      page.stages.map((stage) => stage.id)
    );

    expect(listed.sort()).toEqual(normalStages.map((stage) => stage.id));

    for (const { id } of normalStages) {
      expect(
        CATEGORY_PAGES.some((page) => categoryPath(id) === `/categories/${page.key}`)
      ).toBe(true);
    }
  });

  it("히든 스테이지의 브랜드와 질문은 페이지로 만들지 않는다", () => {
    expect(brandPath(7, "current")).toBeNull();
    expect(brandPath(7, "target")).toBeNull();
    expect(questionPath(7)).toBeNull();
  });
});

describe("검색 엔진에 알리는 주소", () => {
  beforeAll(async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("GENRANK_API_KEY", "");

    await getGameRepository().saveGenRankSnapshot(snapshotOf(3));
  });

  it("공개된 페이지를 모두 담고, 히든 스테이지와 개인 화면은 뺀다", async () => {
    const urls = (await sitemap()).map((item) =>
      item.url.replace(SITE_URL, "") || "/"
    );

    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toEqual(
      expect.arrayContaining([
        "/",
        "/stages",
        "/ranking",
        "/collection/endings",
        "/collection/taboos",
        ...normalStages.flatMap(({ id }) => [`/stages/${id}`, `/play/${id}`]),
        ...BRAND_PAGES.map((page) => `/brands/${page.slug}`),
        ...QUESTION_PAGES.map((page) => `/questions/${page.slug}`),
        ...CATEGORY_PAGES.map((page) => `/categories/${page.key}`),
      ])
    );

    expect(urls).not.toContain("/play/7");
    expect(urls).not.toContain("/stages/7");
    expect(urls.some((url) => url.startsWith("/result"))).toBe(false);
  });

  it("순위가 담긴 화면은 그 순위를 잰 주를 고친 날로 적는다", async () => {
    const items = await sitemap();
    const dateOf = (path: string) =>
      items.find((item) => item.url === `${SITE_URL}${path}`)?.lastModified;

    expect(dateOf("/stages/3")).toBe(WEEK);
    expect(dateOf(brandPath(3, "target")!)).toBe(WEEK);
    expect(dateOf(questionPath(3)!)).toBe(WEEK);

    /* 데이터를 받지 못한 대결은 날짜를 지어내지 않는다. */
    expect(dateOf("/stages/5")).toBeUndefined();
  });

  it("알려 준 공유 그림이 모두 실제로 있다", async () => {
    const images = (await sitemap()).flatMap((item) => item.images ?? []);
    const more = ["ranking", "endings", "taboos"].map(
      (name) => `${SITE_URL}/images/og/${name}.jpg`
    );

    expect(images.length).toBeGreaterThan(30);
    expect(
      [...images, ...more].filter(
        (url) =>
          !existsSync(join(process.cwd(), "public", url.replace(SITE_URL, "")))
      )
    ).toEqual([]);
  });

  it("검색 로봇에게 막는 것은 내부 API 뿐이다", () => {
    expect(robots()).toEqual({
      rules: { userAgent: "*", allow: "/", disallow: "/api/" },
      sitemap: `${SITE_URL}/sitemap.xml`,
    });
  });
});

describe("도감 묶음", () => {
  const items = stages.map((stage) => ({
    collectionNumber: stage.id,
    stageId: stage.id,
    found: false,
  }));

  it("숨은 상대는 하나라도 찾기 전까지 이름을 알리지 않는다", () => {
    const before = groupByStage(items, (item) => item.found);

    expect(before.map((group) => group.title)).toEqual([
      "이 과장",
      "정 사원",
      "최 대리",
      "명품 애호가",
      "콘솔 게이머",
      "박 차장",
      "숨은 상대",
    ]);

    const after = groupByStage(
      items.map((item) => ({ ...item, found: item.stageId === 7 })),
      (item) => item.found
    );

    expect(after.at(-1)).toMatchObject({ title: "김 부장", foundCount: 1 });
  });
});
