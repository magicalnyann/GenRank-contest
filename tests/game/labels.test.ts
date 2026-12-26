import { describe, expect, it } from "vitest";

import { sharePath, shareText } from "@/lib/client/shareCard";
import {
  cardNumber,
  CHARACTER_NAMES,
  formatDuration,
  formatRate,
  stageLabel,
} from "@/lib/game/labels";
import { ALL_STAGE_IDS, getStageBundle } from "@/lib/server/characters";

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
    endingType: GameResultResponse["endingType"]
  ) =>
    ({
      stageId,
      endingType,
      ending: { title: "엔딩 제목" },
      turnsUsed: 4,
    }) as GameResultResponse;

  it("결과마다 문구가 다르다", () => {
    expect(shareText(result(5, "success"))).toBe(
      "[최애뺏기!] STAGE 05 「엔딩 제목」 대화 4번 만에 콘솔 게이머 설득 성공!"
    );
    expect(shareText(result(1, "failure"))).toBe(
      "[최애뺏기!] STAGE 01 「엔딩 제목」 이 과장 설득 실패."
    );
    expect(shareText(result(6, "special"))).toBe(
      "[최애뺏기!] STAGE 06 「엔딩 제목」 박 차장의 특수 엔딩을 봤습니다."
    );
  });

  it("공개된 스테이지는 소개 페이지로, 히든 스테이지는 첫 화면으로 보낸다", () => {
    expect(sharePath(result(5, "success"))).toBe("/stages/5");
    expect(sharePath(result(7, "success"))).toBe("/");
    expect(shareText(result(7, "failure"))).toContain("히든 스테이지");
  });
});
