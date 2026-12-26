import "server-only";

import OpenAI from "openai";

import { getAIConfig } from "@/lib/server/config";

import {
  buildAnalysisPrompt,
  buildEndingPrompt,
  buildOpeningPrompt,
  buildQuizReactionPrompt,
} from "./prompt";
import {
  buildAnalysisJsonSchema,
  ENDING_JSON_SCHEMA,
  getAnalysisChoices,
  OPENING_JSON_SCHEMA,
  QUIZ_REACTION_JSON_SCHEMA,
} from "./schema";
import { AIError } from "./types";

import type { PromptPair } from "./prompt";
import type { AICallOptions, NpcAIProvider } from "./types";

/* ========================================
   최애뺏기! - OpenAI 호출

   Chat Completions + 구조화 출력(JSON Schema)을 쓴다.
   OPENAI_BASE_URL 을 지정하면 같은 형식을 지원하는
   다른 엔드포인트로도 보낼 수 있다.

   재시도는 dialogue.ts 가 남은 시간을 보고 직접 한다.
======================================== */

const REASONING_EFFORTS = [
  "none",
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
] as const;

type ReasoningEffort = (typeof REASONING_EFFORTS)[number];

/* OPENAI_MODEL 을 지정하지 않았을 때 쓰는 모델과 추론 강도.
   2026-12 에 STAGE 05 판정 22종과 한 판 진행을 실제 호출로 확인한 조합이다.
   (판정 전부 일치, 응답 시간 중앙값 약 2.3초. tests/live 로 다시 확인할 수 있다)
   모델을 직접 지정하면 추론 강도는 OPENAI_REASONING_EFFORT 로만 정해진다. */
export const DEFAULT_OPENAI_MODEL = "gpt-6-luna";

const DEFAULT_REASONING_EFFORT: ReasoningEffort = "low";

interface OpenAISettings {
  apiKey: string;
  model: string;
  baseURL?: string;
  reasoningEffort?: ReasoningEffort;
  maxOutputTokens: number;
}

function readSettings(): OpenAISettings {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const customModel = process.env.OPENAI_MODEL?.trim();
  const baseURL = process.env.OPENAI_BASE_URL?.trim();
  const customEffort = process.env.OPENAI_REASONING_EFFORT?.trim().toLowerCase();

  if (!apiKey) {
    throw new AIError("CONFIG", "OPENAI_API_KEY 가 설정되지 않았습니다.");
  }

  if (
    customEffort &&
    !REASONING_EFFORTS.includes(customEffort as ReasoningEffort)
  ) {
    throw new AIError(
      "CONFIG",
      `OPENAI_REASONING_EFFORT 값이 올바르지 않습니다: ${customEffort}`
    );
  }

  const model = customModel || DEFAULT_OPENAI_MODEL;

  const effort =
    (customEffort as ReasoningEffort | undefined) ||
    (customModel ? undefined : DEFAULT_REASONING_EFFORT);

  let maxOutputTokens: number;

  try {
    maxOutputTokens = getAIConfig().maxOutputTokens;
  } catch (cause) {
    throw new AIError("CONFIG", "AI 환경변수 값이 올바르지 않습니다.", cause);
  }

  return {
    apiKey,
    model,
    maxOutputTokens,
    ...(baseURL ? { baseURL } : {}),
    ...(effort ? { reasoningEffort: effort } : {}),
  };
}

let cached: { key: string; client: OpenAI } | null = null;

function getClient(settings: OpenAISettings): OpenAI {
  const key = `${settings.apiKey}|${settings.baseURL ?? ""}`;

  if (cached?.key !== key) {
    cached = {
      key,
      client: new OpenAI({
        apiKey: settings.apiKey,
        maxRetries: 0,
        ...(settings.baseURL ? { baseURL: settings.baseURL } : {}),
      }),
    };
  }

  return cached.client;
}

function toAIError(error: unknown): AIError {
  if (error instanceof AIError) return error;

  if (error instanceof OpenAI.APIConnectionTimeoutError) {
    return new AIError("TIMEOUT", "AI 응답 시간이 초과되었습니다.", error);
  }

  if (
    error instanceof OpenAI.APIConnectionError ||
    error instanceof OpenAI.RateLimitError ||
    error instanceof OpenAI.InternalServerError
  ) {
    return new AIError("UNAVAILABLE", error.message, error);
  }

  /* 그 밖의 4xx 는 키, 모델명, 요청 형식의 문제다. 다시 보내도 해결되지 않는다. */
  if (error instanceof OpenAI.APIError) {
    return new AIError(
      "CONFIG",
      `AI 요청이 거부되었습니다 (HTTP ${error.status}): ${error.message}`,
      error
    );
  }

  return new AIError(
    "UNAVAILABLE",
    error instanceof Error ? error.message : "알 수 없는 AI 오류",
    error
  );
}

async function callStructured(args: {
  label: string;
  schemaName: string;
  schema: Record<string, unknown>;
  prompt: PromptPair;
  options: AICallOptions;
}): Promise<unknown> {
  const settings = readSettings();
  const client = getClient(settings);
  const startedAt = Date.now();
  const { timeoutMs, retryReason } = args.options;

  let completion;

  try {
    completion = await client.chat.completions.create(
      {
        model: settings.model,
        messages: [
          { role: "system", content: args.prompt.system },
          { role: "user", content: args.prompt.user },
          ...(retryReason
            ? [
                {
                  role: "system" as const,
                  content: `직전 응답은 쓸 수 없었다. 이유: ${retryReason}\n규칙을 지켜 처음부터 다시 답한다.`,
                },
              ]
            : []),
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: args.schemaName,
            strict: true,
            schema: args.schema,
          },
        },
        max_completion_tokens: settings.maxOutputTokens,
        ...(settings.reasoningEffort
          ? { reasoning_effort: settings.reasoningEffort }
          : {}),
      },
      { timeout: timeoutMs, maxRetries: 0 }
    );
  } catch (error) {
    throw toAIError(error);
  }

  /* 비용 산정을 위한 사용량 기록. 대화 내용은 남기지 않는다. */
  const usage = completion.usage;

  console.info(
    `[ai] ${args.label} model=${completion.model} ms=${Date.now() - startedAt}` +
      ` in=${usage?.prompt_tokens ?? "?"}` +
      ` cached=${usage?.prompt_tokens_details?.cached_tokens ?? 0}` +
      ` out=${usage?.completion_tokens ?? "?"}`
  );

  const choice = completion.choices[0];

  if (!choice) {
    throw new AIError("INVALID_RESPONSE", "AI 응답이 비어 있습니다.");
  }

  if (choice.message.refusal || choice.finish_reason === "content_filter") {
    throw new AIError("REFUSED", "모델이 응답을 거부했습니다.");
  }

  if (choice.finish_reason === "length") {
    throw new AIError(
      "INVALID_RESPONSE",
      "출력 토큰 상한에 걸려 응답이 잘렸습니다. AI_MAX_OUTPUT_TOKENS 를 늘려야 합니다."
    );
  }

  const content = choice.message.content;

  if (!content) {
    throw new AIError("INVALID_RESPONSE", "AI 응답 본문이 없습니다.");
  }

  try {
    return JSON.parse(content) as unknown;
  } catch (cause) {
    throw new AIError("INVALID_RESPONSE", "AI 응답이 JSON 이 아닙니다.", cause);
  }
}

export const openAIProvider: NpcAIProvider = {
  name: "openai",

  analyzeTurn(request, options) {
    return callStructured({
      label: `analyze stage=${request.gameContext.stageId}`,
      schemaName: "turn_analysis",
      schema: buildAnalysisJsonSchema(getAnalysisChoices(request)),
      prompt: buildAnalysisPrompt(request),
      options,
    });
  },

  generateOpening(request, options) {
    return callStructured({
      label: `opening stage=${request.character.strategy.stageId}`,
      schemaName: "opening_line",
      schema: OPENING_JSON_SCHEMA,
      prompt: buildOpeningPrompt(request),
      options,
    });
  },

  generateEnding(request, options) {
    return callStructured({
      label: `ending stage=${request.gameContext.stageId} type=${request.ending.type}`,
      schemaName: "ending_scene",
      schema: ENDING_JSON_SCHEMA,
      prompt: buildEndingPrompt(request),
      options,
    });
  },

  generateQuizReaction(request, options) {
    return callStructured({
      label: `quiz-reaction stage=${request.character.stageId} correct=${request.correctCount}`,
      schemaName: "quiz_reaction",
      schema: QUIZ_REACTION_JSON_SCHEMA,
      prompt: buildQuizReactionPrompt(request),
      options,
    });
  },
};
