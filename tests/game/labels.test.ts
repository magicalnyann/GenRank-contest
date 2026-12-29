import { describe, expect, it } from "vitest";

import { sharePath, shareText } from "@/lib/client/shareCard";
import {
  cardNumber,
  CHARACTER_NAMES,
  formatDuration,
  formatRate,
  stageLabel,
} from "@/lib/game/labels";
import { buildMatchup } from "@/lib/genrank/matchup";
import { ALL_STAGE_IDS, getStageBundle } from "@/lib/server/characters";

import { stage5Snapshot } from "../helpers/genrank";
import { bundleOf } from "../helpers/stage";

import type { GameResultResponse } from "@/lib/server/contracts";

describe("화면에 쓰는 이름과 숫자", () => {
  it("캐릭터 이름표는 캐릭터 데이터와 같다", () => {
    for (const stageId of ALL_STAGE_IDS) {
      expect(CHARACTER_NAMES[stageId]).toBe(
        getStageBundle(stageId)!.character.strategy.characterName
      );
    }
  });

  it("번호는 자릿수를 맞춰 적는다", () => {
    expect(stageLabel(5)).toBe("STAGE 05");
    expect(cardNumber(7)).toBe("No.007");
    expect(cardNumber(36)).toBe("No.036");
  });

  it.each([
    [0, "0초"],
    [-500, "0초"],
    [59_400, "59초"],
    [59_600, "1분 0초"],
    [192_000, "3분 12초"],
    [3_600_000, "1시간 0분"],
    [5_430_000, "1시간 30분"],
  ])("걸린 시간 %i ms 는 %s", (ms, text) => {
    expect(formatDuration(ms)).toBe(text);
  });

  it.each([
    [0, "0%"],
    [0.004, "0.4%"],
    [0.05, "5%"],
    [0.0999, "10%"],
    [0.125, "13%"],
    [1, "100%"],
  ])("성공률 %f 는 %s", (rate, text) => {
    expect(formatRate(rate)).toBe(text);
  });
});

describe("결과 공유", () => {
  const result = (
    stageId: GameResultResponse["stageId"],
    endingType: GameResultResponse["endingType"],
    matchup: GameResultResponse["matchup"] = null
  ) =>
    ({
      stageId,
      endingType,
      turnsUsed: 4,
      matchup,
      taboos: [],
    }) as unknown as GameResultResponse;

  it("결과마다 문구가 다르다", () => {
    expect(shareText(result(5, "success"))).toBe(
      "[최애뺏기!] 대화 4번 만에 콘솔 게이머의 최애를 Xbox Series X로 바꿨습니다."
    );
    expect(shareText(result(1, "failure"))).toBe(
      "[최애뺏기!] 이 과장은 끝까지 신라면 편이었습니다. 대신 설득해 주세요."
    );
    expect(shareText(result(6, "special"))).toBe(
      "[최애뺏기!] 박 차장의 역린을 밟고 말았습니다. 대신 설득해 주세요."
    );

    expect(shareText(result(5, "hidden"))).toBe(
      "[최애뺏기!] 콘솔 게이머의 최애를 Xbox Series X로 바꾸고 히든 엔딩까지 열었습니다."
    );

    /* 역린 때문에 진 판 */
    expect(
      shareText({
        ...result(5, "failure"),
        taboos: [{ level: "instant" }] as GameResultResponse["taboos"],
      })
    ).toBe(
      "[최애뺏기!] 콘솔 게이머의 역린을 밟고 말았습니다. 대신 설득해 주세요."
    );
  });

  it("이번 주 순위를 출처, 측정 주와 함께 적는다", () => {
    const matchup = buildMatchup(stage5Snapshot(), bundleOf(5).stage);

    expect(shareText(result(5, "success", matchup))).toBe(
      "[최애뺏기!] 대화 4번 만에 콘솔 게이머의 최애를 Xbox Series X로 바꿨습니다. " +
        "AI 추천 순위 PS5 8위, Xbox Series X 50위 (GenRank.com, 12월 20일 주)"
    );
  });

  it("공개된 스테이지는 소개 페이지로, 히든 스테이지는 첫 화면으로 보낸다", () => {
    expect(sharePath(result(5, "success"))).toBe("/stages/5");
    expect(sharePath(result(7, "success"))).toBe("/");
  });

  it("히든 스테이지의 상대와 브랜드는 알리지 않는다", () => {
    const { stage } = bundleOf(7);
    const matchup = buildMatchup(stage5Snapshot(), stage);

    for (const endingType of ["success", "failure", "special", "hidden"] as const) {
      const text = shareText(result(7, endingType, matchup));

      expect(text).toContain("숨은 상대");
      expect(text).not.toContain(CHARACTER_NAMES[7]);
      expect(text).not.toContain(stage.currentBrand);
      expect(text).not.toContain(stage.targetBrand);
      expect(text).not.toContain("위");
    }
  });
});
