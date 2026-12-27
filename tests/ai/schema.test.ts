import { describe, expect, it } from "vitest";

import {
  buildAnalysisJsonSchema,
  getAnalysisChoices,
  parseAnalysis,
  parseEnding,
  parseQuizReaction,
} from "@/lib/ai/schema";
import { AIError } from "@/lib/ai/types";

import { analysisRequest } from "../helpers/stage";

/* 모델이 돌려주는 형태(한 단계로 펼친 JSON) */
function output(overrides: Record<string, unknown>) {
  return {
    rationale: "근거",
    argumentSummary: "요약",
    recommendsTarget: true,
    decisionType: "normal",
    invalidReason: null,
    tabooId: null,
    quizTriggerId: null,
    rebuttalId: null,
    persuasionGrade: null,
    isRepeatedArgument: false,
    matchedHiddenWeakness: false,
    emotion: "normal",
    voice: "기본",
    npcMessage: "그래서요?",
    discoveredClue: null,
    revealedNeedId: null,
    ...overrides,
  };
}

function expectInvalid(run: () => unknown) {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(AIError);
    expect((error as AIError).failure).toBe("INVALID_RESPONSE");

    return;
  }

  throw new Error("오류가 발생해야 합니다.");
}

describe("parseAnalysis", () => {
  const request = analysisRequest({ quizEnabled: false });
  const quizRequest = analysisRequest({ quizEnabled: true });

  it("normal 판정을 조립한다", () => {
    const { analysis, voice } = parseAnalysis(
      output({
        persuasionGrade: "veryEffective",
        matchedHiddenWeakness: true,
        voice: "긍정",
        npcMessage: "  …그건 좀 궁금하네요.  ",
        discoveredClue: " 트로피 83개 ",
      }),
      request
    );

    expect(analysis.decision).toEqual({
      type: "normal",
      persuasionGrade: "veryEffective",
      isRepeatedArgument: false,
      matchedHiddenWeakness: true,
    });
    expect(analysis.npcMessage).toBe("…그건 좀 궁금하네요.");
    expect(analysis.discoveredClue).toBe("트로피 83개");
    expect(voice).toBe("긍정");
  });

  it("목표 브랜드를 권했는지 함께 돌려준다", () => {
    const asked = parseAnalysis(
      output({ persuasionGrade: "effective", recommendsTarget: false }),
      request
    );

    expect(asked.recommendsTarget).toBe(false);

    const pitched = parseAnalysis(
      output({ persuasionGrade: "effective", recommendsTarget: true }),
      request
    );

    expect(pitched.recommendsTarget).toBe(true);
  });

  it("권유 여부가 없거나 형식이 다르면 권한 것으로 본다", () => {
    const { recommendsTarget: omitted, ...rest } = output({
      persuasionGrade: "effective",
    });

    expect(omitted).toBe(true);
    expect(parseAnalysis(rest, request).recommendsTarget).toBe(true);

    expect(
      parseAnalysis(
        output({ persuasionGrade: "effective", recommendsTarget: "no" }),
        request
      ).recommendsTarget
    ).toBe(true);
  });

  it("normal 인데 등급이 없으면 거부한다", () => {
    expectInvalid(() => parseAnalysis(output({}), request));
  });

  it("대사가 비어 있으면 거부한다", () => {
    expectInvalid(() =>
      parseAnalysis(
        output({ persuasionGrade: "neutral", npcMessage: "   " }),
        request
      )
    );
  });

  it("대사에 일본어나 한자가 섞이면 거부하고, 영어 이름은 받는다", () => {
    for (const npcMessage of [
      "そうですね、 매운맛과 양이 둘 다 맞으면 꽤 괜찮겠네요.",
      "服보다 본인의 감각을 주인공으로 삼는다는 건 흥미롭네요.",
      "ドラゴンボール 이야기라면 할 말이 많죠.",
    ]) {
      expectInvalid(() =>
        parseAnalysis(output({ persuasionGrade: "neutral", npcMessage }), request)
      );
    }

    const { analysis } = parseAnalysis(
      output({
        persuasionGrade: "neutral",
        npcMessage: "PS5 말고 Xbox Series X·S요? 《Halo》는 궁금하긴 하네요.",
        discoveredClue: "辛さ를 좋아한다",
      }),
      request
    );

    expect(analysis.npcMessage).toContain("Xbox Series X·S");
    expect(analysis.discoveredClue).toBeNull();
  });

  it("알 수 없는 표정이나 판정 종류는 거부한다", () => {
    expectInvalid(() =>
      parseAnalysis(
        output({ persuasionGrade: "neutral", emotion: "happy" }),
        request
      )
    );
    expectInvalid(() =>
      parseAnalysis(output({ decisionType: "win" }), request)
    );
  });

  it("알 수 없는 음성은 버리고 나머지는 받는다", () => {
    const { voice, analysis } = parseAnalysis(
      output({ persuasionGrade: "neutral", voice: "함성" }),
      request
    );

    expect(voice).toBeUndefined();
    expect(analysis.decision.type).toBe("normal");
  });

  it("역린 ID 를 확인한다", () => {
    const { analysis } = parseAnalysis(
      output({ decisionType: "taboo", tabooId: "S05_T03" }),
      request
    );

    expect(analysis.decision).toEqual({ type: "taboo", tabooId: "S05_T03" });

    expectInvalid(() =>
      parseAnalysis(output({ decisionType: "taboo", tabooId: "S01_T01" }), request)
    );
    expectInvalid(() =>
      parseAnalysis(output({ decisionType: "taboo", tabooId: null }), request)
    );
  });

  it("목록에 없는 반박 ID 는 새 유형(null)으로 본다", () => {
    const known = parseAnalysis(
      output({ decisionType: "rebuttal", rebuttalId: "S05_R02" }),
      request
    );
    const unknown = parseAnalysis(
      output({ decisionType: "rebuttal", rebuttalId: "S05_R99" }),
      request
    );

    expect(known.analysis.decision).toEqual({
      type: "rebuttal",
      rebuttalId: "S05_R02",
    });
    expect(unknown.analysis.decision).toEqual({
      type: "rebuttal",
      rebuttalId: null,
    });
  });

  it("invalid 판정은 사유가 없으면 irrelevantInput 이다", () => {
    const { analysis } = parseAnalysis(
      output({ decisionType: "invalid" }),
      request
    );

    expect(analysis.decision).toEqual({
      type: "invalid",
      reason: "irrelevantInput",
    });
  });

  describe("속사정", () => {
    const revealed = (
      overrides: Record<string, unknown>,
      target = analysisRequest({
        needIds: ["S05_N02", "S05_N04"],
        foundNeedIds: ["S05_N04"],
      })
    ) => parseAnalysis(output(overrides), target).analysis.revealedNeedId;

    it("이번 판에 있고 아직 모르는 속사정만 받는다", () => {
      const normal = { persuasionGrade: "neutral" };

      expect(revealed({ ...normal, revealedNeedId: "S05_N02" })).toBe("S05_N02");

      /* 이미 알아낸 것, 이번 판에 없는 것, 존재하지 않는 것 */
      for (const id of ["S05_N04", "S05_N01", "S06_N01", "", 3, null]) {
        expect(revealed({ ...normal, revealedNeedId: id }), String(id)).toBeNull();
      }

      expect(revealed({ ...normal, revealedNeedId: undefined })).toBeNull();
    });

    it("반박하면서 드러낼 수는 있지만 화가 났거나 조작 시도일 때는 받지 않는다", () => {
      const id = { revealedNeedId: "S05_N02" };

      expect(revealed({ ...id, decisionType: "rebuttal" })).toBe("S05_N02");
      expect(revealed({ ...id, decisionType: "invalid" })).toBeNull();
      expect(
        revealed({ ...id, decisionType: "taboo", tabooId: "S05_T01" })
      ).toBeNull();
    });
  });

  describe("퀴즈", () => {
    it("퀴즈가 꺼져 있으면 퀴즈 역린을 고를 수 없다", () => {
      expect(getAnalysisChoices(request).quizAllowed).toBe(false);
      expect(getAnalysisChoices(request).tabooIds).not.toContain("S05_T06");

      expectInvalid(() =>
        parseAnalysis(
          output({ decisionType: "quiz", quizTriggerId: "Q01" }),
          request
        )
      );
      expectInvalid(() =>
        parseAnalysis(
          output({ decisionType: "taboo", tabooId: "S05_T06" }),
          request
        )
      );
    });

    it("퀴즈가 켜져 있으면 트리거가 가리키는 역린으로 조립한다", () => {
      const { analysis } = parseAnalysis(
        output({ decisionType: "quiz", quizTriggerId: "Q03", tabooId: null }),
        quizRequest
      );

      expect(analysis.decision).toEqual({
        type: "quiz",
        tabooId: "S05_T06",
        quizTriggerId: "Q03",
      });
    });

    it("taboo 로 답했어도 퀴즈 역린이면 퀴즈 판정으로 바꾼다", () => {
      const { analysis } = parseAnalysis(
        output({
          decisionType: "taboo",
          tabooId: "S05_T06",
          quizTriggerId: "Q01",
        }),
        quizRequest
      );

      expect(analysis.decision.type).toBe("quiz");
    });

    it("퀴즈 역린인데 트리거가 없으면 거부한다", () => {
      expectInvalid(() =>
        parseAnalysis(
          output({ decisionType: "taboo", tabooId: "S05_T06" }),
          quizRequest
        )
      );
    });

    it("일반 역린에 퀴즈 트리거가 섞여 와도 일반 역린이다", () => {
      const { analysis } = parseAnalysis(
        output({
          decisionType: "taboo",
          tabooId: "S05_T03",
          quizTriggerId: "Q01",
        }),
        quizRequest
      );

      expect(analysis.decision).toEqual({ type: "taboo", tabooId: "S05_T03" });
    });

    it("이미 퀴즈를 쓴 판에서는 다시 고를 수 없다", () => {
      const used = analysisRequest({ quizEnabled: true, quizUsed: true });

      expect(getAnalysisChoices(used).quizAllowed).toBe(false);

      expectInvalid(() =>
        parseAnalysis(
          output({ decisionType: "quiz", quizTriggerId: "Q01" }),
          used
        )
      );
    });
  });
});

describe("buildAnalysisJsonSchema", () => {
  it("모든 필드를 필수로 두고 추가 필드를 막는다", () => {
    const schema = buildAnalysisJsonSchema(
      getAnalysisChoices(analysisRequest({ quizEnabled: true }))
    ) as {
      properties: Record<string, unknown>;
      required: string[];
      additionalProperties: boolean;
    };

    expect(schema.required).toEqual(Object.keys(schema.properties));
    expect(schema.additionalProperties).toBe(false);
  });

  it("권유 여부를 판정보다 먼저 적게 한다", () => {
    const { required } = buildAnalysisJsonSchema(
      getAnalysisChoices(analysisRequest({}))
    ) as { required: string[] };

    expect(required).toContain("recommendsTarget");
    expect(required.indexOf("recommendsTarget")).toBeLessThan(
      required.indexOf("decisionType")
    );
  });

  it("속사정이 판마다 달라도 형식은 스테이지마다 같다", () => {
    const schemaOf = (needIds: string[]) =>
      buildAnalysisJsonSchema(getAnalysisChoices(analysisRequest({ needIds })));

    const schema = schemaOf(["S05_N01", "S05_N02"]);

    expect(schemaOf(["S05_N03", "S05_N04"])).toEqual(schema);
    expect(JSON.stringify(schema)).toContain(
      JSON.stringify(["S05_N01", "S05_N02", "S05_N03", "S05_N04"])
    );
  });

  it("고를 수 없는 판정과 ID 는 스키마에서 뺀다", () => {
    const off = buildAnalysisJsonSchema(
      getAnalysisChoices(analysisRequest({ quizEnabled: false }))
    ) as { properties: Record<string, Record<string, unknown>> };

    const on = buildAnalysisJsonSchema(
      getAnalysisChoices(analysisRequest({ quizEnabled: true }))
    ) as { properties: Record<string, Record<string, unknown>> };

    expect(off.properties.decisionType?.enum).not.toContain("quiz");
    expect(off.properties.quizTriggerId?.type).toBe("null");
    expect(JSON.stringify(off.properties.tabooId)).not.toContain("S05_T06");

    expect(on.properties.decisionType?.enum).toContain("quiz");
    expect(JSON.stringify(on.properties.quizTriggerId)).toContain("Q09");
    expect(JSON.stringify(on.properties.tabooId)).toContain("S05_T06");
  });
});

describe("parseQuizReaction / parseEnding", () => {
  const bestLine = "업적을 처음부터 모으는 재미가 있어요.";

  const NO_ANSWERS = { aiAnswers: [], bestLine };

  const ANSWERS = {
    aiAnswers: [
      { service: "클로드", quote: "가족이 함께하기 좋습니다." },
      { service: "제미나이", quote: "업적을 모으기 좋습니다." },
    ],
    bestLine,
  };

  it("퀴즈 반응 대사를 검증한다", () => {
    expect(
      parseQuizReaction({ emotion: "smile", voice: "비웃음", npcMessage: "풉." })
    ).toEqual({ emotion: "smile", voice: "비웃음", npcMessage: "풉." });

    expectInvalid(() => parseQuizReaction({ emotion: "smile", npcMessage: "" }));
    expectInvalid(() => parseQuizReaction("풉."));
  });

  it("엔딩 지문은 빈 줄을 빼고 최대 6줄까지 받는다", () => {
    const scene = parseEnding(
      {
        narration: ["  첫 줄  ", "", ...Array(10).fill("줄")],
        emotion: "defeat",
        voice: "항복",
        npcMessage: "…알았어요.",
      },
      NO_ANSWERS
    );

    expect(scene.narration).toHaveLength(6);
    expect(scene.narration[0]).toBe("첫 줄");
  });

  it("일본어가 섞인 대사는 거부하고, 엔딩 지문은 그 줄만 뺀다", () => {
    expectInvalid(() =>
      parseQuizReaction({ emotion: "smile", npcMessage: "はい、 무슨 일이시죠?" })
    );

    const scene = parseEnding(
      {
        narration: ["당신은 고개를 끄덕였다.", "彼は 말없이 돌아섰다."],
        emotion: "normal",
        npcMessage: "됐어요.",
      },
      NO_ANSWERS
    );

    expect(scene.narration).toEqual(["당신은 고개를 끄덕였다."]);
  });

  it("엔딩 지문이 없어도 대사만으로 받는다", () => {
    const scene = parseEnding(
      { emotion: "normal", npcMessage: "됐어요." },
      NO_ANSWERS
    );

    expect(scene.narration).toEqual([]);
    expect(scene.voice).toBeUndefined();
    expect(scene.verdict).toBeNull();
  });

  describe("설득 분석", () => {
    const raw = {
      emotion: "defeat",
      npcMessage: "…알았어요.",
      turningPoint: "  업적을 처음부터 모으는 재미  ",
      sameService: null as string | null | undefined,
    };

    const turningPoint = "업적을 처음부터 모으는 재미";

    it("같은 이유를 든 AI 가 있으면 그 이름을 읽는다", () => {
      expect(
        parseEnding({ ...raw, sameService: "제미나이" }, ANSWERS).verdict
      ).toEqual({ turningPoint, sameAsAI: true, sameService: "제미나이" });

      expect(parseEnding(raw, ANSWERS).verdict).toEqual({
        turningPoint,
        sameAsAI: false,
        sameService: null,
      });
    });

    it("견줄 수 없으면 같은지 다른지 말하지 않는다", () => {
      const unknown = { turningPoint, sameAsAI: null, sameService: null };

      /* 견줄 답변이 없으면 모델이 무엇이라 하든 비교하지 않는다. */
      expect(parseEnding(raw, NO_ANSWERS).verdict).toEqual(unknown);
      expect(
        parseEnding({ ...raw, sameService: "클로드" }, NO_ANSWERS).verdict
      ).toEqual(unknown);

      /* 견준 적 없는 이름을 대거나 답하지 않은 경우 */
      for (const sameService of ["그록", undefined]) {
        expect(parseEnding({ ...raw, sameService }, ANSWERS).verdict).toEqual(
          unknown
        );
      }
    });

    it("통한 말이 없었거나 이유를 읽을 수 없으면 남기지 않는다", () => {
      expect(
        parseEnding(raw, { ...ANSWERS, bestLine: null }).verdict
      ).toBeNull();
      expect(
        parseEnding({ ...raw, turningPoint: "業績 이야기" }, ANSWERS).verdict
      ).toBeNull();
    });
  });
});
