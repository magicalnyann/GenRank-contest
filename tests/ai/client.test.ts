import { createServer } from "node:http";

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { toAICharacterStrategy, toAIEndingContext } from "@/lib/ai/context";
import { DEFAULT_OPENAI_MODEL, openAIProvider } from "@/lib/ai/client";
import { AIError } from "@/lib/ai/types";

import { analysisRequest, bundleOf } from "../helpers/stage";

import type { AIFailure } from "@/lib/ai/types";
import type { AddressInfo } from "node:net";

/* ========================================
   OpenAI 호출부

   실제 SDK 로 로컬 가짜 서버에 요청을 보내
   전송 형식, 응답 해석, 오류 분류를 확인한다.
   (실제 OpenAI 서버가 스키마를 받아들이는지는 여기서 알 수 없다)
======================================== */

interface Received {
  path: string;
  authorization: string | undefined;
  body: Record<string, unknown>;
}

interface Reply {
  status?: number;
  delayMs?: number;
  body: unknown;
}

let received: Received[] = [];
let reply: Reply;

function completion(message: Record<string, unknown>, finishReason = "stop") {
  return {
    id: "chatcmpl-test",
    object: "chat.completion",
    created: 0,
    model: "test-model",
    choices: [
      {
        index: 0,
        message: { role: "assistant", refusal: null, ...message },
        finish_reason: finishReason,
        logprobs: null,
      },
    ],
    usage: { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120 },
  };
}

const server = createServer((request, response) => {
  const chunks: Buffer[] = [];

  request.on("data", (chunk: Buffer) => chunks.push(chunk));

  request.on("end", () => {
    received.push({
      path: request.url ?? "",
      authorization: request.headers.authorization,
      body: JSON.parse(Buffer.concat(chunks).toString("utf8")),
    });

    const current = reply;

    setTimeout(() => {
      response.writeHead(current.status ?? 200, {
        "Content-Type": "application/json",
      });
      response.end(JSON.stringify(current.body));
    }, current.delayMs ?? 0);
  });
});

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));

  const { port } = server.address() as AddressInfo;

  vi.stubEnv("OPENAI_BASE_URL", `http://127.0.0.1:${port}/v1`);
  vi.stubEnv("OPENAI_API_KEY", "test-key");
  vi.stubEnv("OPENAI_MODEL", "test-model");
  vi.stubEnv("OPENAI_REASONING_EFFORT", "");
  vi.stubEnv("AI_MAX_OUTPUT_TOKENS", "");
});

afterAll(async () => {
  vi.unstubAllEnvs();

  await new Promise((resolve) => server.close(resolve));
});

beforeEach(() => {
  received = [];
  reply = { body: completion({ content: "{}" }) };

  vi.spyOn(console, "info").mockImplementation(() => {});
});

async function expectFailure(promise: Promise<unknown>, failure: AIFailure) {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(AIError);
    expect((error as AIError).failure).toBe(failure);

    return;
  }

  throw new Error(`${failure} 오류가 발생해야 합니다.`);
}

const analyze = (timeoutMs = 5_000) =>
  openAIProvider.analyzeTurn(
    analysisRequest({ playerMessage: '가장 어려웠던 "트로피"가 뭐예요?' }),
    { timeoutMs }
  );

describe("요청 형식", () => {
  it("구조화 출력으로 턴 분석을 요청한다", async () => {
    const answer = { decisionType: "normal", npcMessage: "그래서요?" };

    reply = { body: completion({ content: JSON.stringify(answer) }) };

    await expect(analyze()).resolves.toEqual(answer);

    expect(received).toHaveLength(1);

    const { path, authorization, body } = received[0]!;

    expect(path).toBe("/v1/chat/completions");
    expect(authorization).toBe("Bearer test-key");
    expect(body.model).toBe("test-model");
    expect(body.max_completion_tokens).toBe(2000);
    expect(body).not.toHaveProperty("temperature");
    expect(body).not.toHaveProperty("reasoning_effort");
    expect(body).not.toHaveProperty("stream");

    const messages = body.messages as { role: string; content: string }[];

    expect(messages.map((message) => message.role)).toEqual(["system", "user"]);
    expect(messages[0]!.content).toContain("콘솔 게이머");
    expect(JSON.parse(messages[1]!.content).player_message).toBe(
      '가장 어려웠던 "트로피"가 뭐예요?'
    );

    const format = body.response_format as {
      type: string;
      json_schema: {
        name: string;
        strict: boolean;
        schema: { required: string[]; additionalProperties: boolean };
      };
    };

    expect(format.type).toBe("json_schema");
    expect(format.json_schema.name).toBe("turn_analysis");
    expect(format.json_schema.strict).toBe(true);
    expect(format.json_schema.schema.additionalProperties).toBe(false);
    expect(format.json_schema.schema.required).toContain("npcMessage");
    expect(format.json_schema.schema.required).toContain("decisionType");
  });

  it("다시 요청할 때는 직전 응답을 쓸 수 없었던 이유를 덧붙인다", async () => {
    await openAIProvider.analyzeTurn(analysisRequest({}), {
      timeoutMs: 5_000,
      retryReason: "npcMessage 가 비어 있습니다.",
    });

    const messages = received[0]!.body.messages as {
      role: string;
      content: string;
    }[];

    expect(messages.map((message) => message.role)).toEqual([
      "system",
      "user",
      "system",
    ]);
    expect(messages[2]!.content).toContain("npcMessage 가 비어 있습니다.");
  });

  it("추론 강도와 출력 상한 설정을 반영한다", async () => {
    vi.stubEnv("OPENAI_REASONING_EFFORT", "low");
    vi.stubEnv("AI_MAX_OUTPUT_TOKENS", "900");

    try {
      await analyze();

      expect(received[0]!.body.reasoning_effort).toBe("low");
      expect(received[0]!.body.max_completion_tokens).toBe(900);
    } finally {
      vi.stubEnv("OPENAI_REASONING_EFFORT", "");
      vi.stubEnv("AI_MAX_OUTPUT_TOKENS", "");
    }
  });

  it("모델을 지정하지 않으면 기본 모델과 추론 강도를 쓴다", async () => {
    vi.stubEnv("OPENAI_MODEL", "");

    try {
      await analyze();

      expect(received[0]!.body.model).toBe(DEFAULT_OPENAI_MODEL);
      expect(received[0]!.body.reasoning_effort).toBe("low");

      /* 추론 강도를 직접 지정하면 그 값을 쓴다. */
      vi.stubEnv("OPENAI_REASONING_EFFORT", "none");

      await analyze();

      expect(received[1]!.body.reasoning_effort).toBe("none");
    } finally {
      vi.stubEnv("OPENAI_MODEL", "test-model");
      vi.stubEnv("OPENAI_REASONING_EFFORT", "");
    }
  });

  it("퀴즈 결과 반응을 요청한다", async () => {
    await openAIProvider.generateQuizReaction(
      {
        character: toAICharacterStrategy(bundleOf(5).character),
        quizTriggerId: "Q01",
        category: "worldHistory",
        totalCount: 5,
        correctCount: 4,
        score: 80,
        conversationHistory: [],
        reward: { turnChange: 1, persuasionChange: 0 },
        gameContinues: true,
        referenceLine: "네 개? 잠깐, 틀린 거 하나만 다시 봐요.",
      },
      { timeoutMs: 5_000 }
    );

    const { body } = received[0]!;

    const format = body.response_format as {
      json_schema: { name: string; schema: { required: string[] } };
    };

    expect(format.json_schema.name).toBe("quiz_reaction");
    expect(format.json_schema.schema.required).toContain("npcMessage");

    const messages = body.messages as { role: string; content: string }[];
    const user = JSON.parse(messages[1]!.content);

    expect(user.quiz).toMatchObject({ totalCount: 5, correctCount: 4 });
    expect(user.continues).toBe(true);
  });

  it("엔딩은 장면과 설득 분석을 함께 받는 스키마로 요청한다", async () => {
    const { character } = bundleOf(5);
    const { gameContext } = analysisRequest({});

    await openAIProvider.generateEnding(
      {
        character: toAICharacterStrategy(character),
        ending: toAIEndingContext(character.strategy.endings.success),
        gameContext,
        conversationHistory: [],
        lastPlayerMessage: "업적부터 같이 모아 봐요.",
        bestLine: "가족이 다 같이 할 게임이 많아요.",
        triggeredTabooId: null,
        triggeredTaboo: null,
        quizOutcome: null,
        aiAnswers: [{ service: "클로드", quote: "가족이 함께하기 좋습니다." }],
      },
      { timeoutMs: 5_000 }
    );

    const { body } = received[0]!;

    const format = body.response_format as {
      json_schema: {
        name: string;
        schema: { required: string[]; properties: Record<string, unknown> };
      };
    };

    expect(format.json_schema.name).toBe("ending_scene");
    expect(format.json_schema.schema.required).toEqual([
      "narration",
      "emotion",
      "voice",
      "npcMessage",
      "turningPoint",
      "sameService",
    ]);

    /* 견줄 답변에 있는 이름만 고를 수 있다. */
    expect(format.json_schema.schema.properties.sameService).toMatchObject({
      anyOf: [{ type: "string", enum: ["클로드"] }, { type: "null" }],
    });

    const messages = body.messages as { role: string; content: string }[];

    expect(JSON.parse(messages[1]!.content)).toMatchObject({
      best_player_line: "가족이 다 같이 할 게임이 많아요.",
      ai_answers: [{ service: "클로드", quote: "가족이 함께하기 좋습니다." }],
    });
  });
});

describe("응답 해석", () => {
  it("거부 응답과 콘텐츠 필터는 REFUSED 다", async () => {
    reply = { body: completion({ content: null, refusal: "못 합니다." }) };

    await expectFailure(analyze(), "REFUSED");

    reply = { body: completion({ content: null }, "content_filter") };

    await expectFailure(analyze(), "REFUSED");
  });

  it("잘린 응답, 빈 응답, JSON 이 아닌 응답은 INVALID_RESPONSE 다", async () => {
    reply = { body: completion({ content: '{"npcMessage":"그래' }, "length") };

    await expectFailure(analyze(), "INVALID_RESPONSE");

    reply = { body: completion({ content: null }) };

    await expectFailure(analyze(), "INVALID_RESPONSE");

    reply = { body: completion({ content: "그래서요?" }) };

    await expectFailure(analyze(), "INVALID_RESPONSE");

    reply = { body: { ...completion({ content: "{}" }), choices: [] } };

    await expectFailure(analyze(), "INVALID_RESPONSE");
  });
});

describe("오류 분류", () => {
  const errorBody = (message: string) => ({
    error: { message, type: "test_error", code: null, param: null },
  });

  it.each([
    [500, "UNAVAILABLE"],
    [503, "UNAVAILABLE"],
    [429, "UNAVAILABLE"],
    [400, "CONFIG"],
    [401, "CONFIG"],
    [404, "CONFIG"],
  ] as const)("HTTP %i 는 %s 다", async (status, failure) => {
    reply = { status, body: errorBody(`status ${status}`) };

    await expectFailure(analyze(), failure);

    /* 재시도는 dialogue.ts 가 하므로 SDK 는 한 번만 보낸다. */
    expect(received).toHaveLength(1);
  });

  it("제한 시간을 넘기면 TIMEOUT 이다", async () => {
    reply = { delayMs: 400, body: completion({ content: "{}" }) };

    await expectFailure(analyze(100), "TIMEOUT");
  });

  it("서버에 연결할 수 없으면 UNAVAILABLE 이다", async () => {
    vi.stubEnv("OPENAI_BASE_URL", "http://127.0.0.1:9/v1");

    try {
      await expectFailure(analyze(), "UNAVAILABLE");
    } finally {
      const { port } = server.address() as AddressInfo;

      vi.stubEnv("OPENAI_BASE_URL", `http://127.0.0.1:${port}/v1`);
    }
  });

  it("키나 추론 강도 설정이 잘못되면 요청을 보내지 않는다", async () => {
    for (const [name, value] of [
      ["OPENAI_API_KEY", ""],
      ["OPENAI_REASONING_EFFORT", "turbo"],
    ] as const) {
      const original = process.env[name] ?? "";

      vi.stubEnv(name, value);

      try {
        await expectFailure(analyze(), "CONFIG");
      } finally {
        vi.stubEnv(name, original);
      }
    }

    expect(received).toHaveLength(0);
  });
});
