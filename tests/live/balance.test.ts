import { randomUUID } from "node:crypto";

import OpenAI from "openai";
import { describe, expect, it } from "vitest";

import { DEFAULT_OPENAI_MODEL } from "@/lib/ai/client";
import { CHARACTER_NAMES } from "@/lib/game/labels";

import { inPool, newService, reportUsage, runs, startGame } from "../helpers/live";
import { bundleOf } from "../helpers/stage";

import type { LiveService } from "../helpers/live";
import type { GameServerResponse } from "@/store/gameStore";

/* ========================================
   난이도 점검 (비용 발생)

     npm run test:live -- balance
     LIVE_GAMES=3 npm run test:live -- balance      한 조합마다 세 판씩
     LIVE_STAGES=3,4 npm run test:live -- balance   고른 스테이지만

   AI 가 플레이어를 맡아 화면에서 볼 수 있는 정보만으로 게임을 한다.
   이번 주 GenRank 데이터가 정한 시작 점수와 AI 지원군도 화면에 보이는 그대로 쓴다.
   사람의 클리어율과 같지는 않다. 아무도 깰 수 없거나 대충 해도 깨지는
   스테이지를 찾고, 점수표나 프롬프트를 바꾼 뒤 앞뒤를 비교하는 용도다.
======================================== */

const GAMES = Math.max(1, Number(process.env.LIVE_GAMES) || 1);

const STAGES = process.env.LIVE_STAGES
  ? process.env.LIVE_STAGES.split(",").map(Number)
  : [1, 2, 3, 4, 5, 6, 7];

/* 동시에 진행할 판의 수 */
const CONCURRENCY = 12;

const PLAYERS = {
  "꼼꼼한 플레이어":
    "상대를 이해하려고 한다. 처음에는 생활, 취향, 요즘 고민을 물어 속사정을 알아낸다. " +
    "그 뒤에는 상대가 직접 한 말과 알아낸 속사정에 맞춰, 목표 브랜드를 고르는 구체적인 장면이나 계획을 제안한다. " +
    "설득도가 오르지 않으면 같은 이야기를 그만두고, 상대가 흘린 말을 되묻거나 다른 이야기를 꺼낸다. " +
    "상대를 깎아내리지 않는다. " +
    "AI 지원군은 아껴 두었다가, 그 답변이 상대의 사정과 이어지는 말에 붙인다. 설득도 90 을 넘기려면 한 번은 불러야 한다는 것을 잊지 않는다.",
  "가벼운 플레이어":
    "게임을 처음 해 보는 사람이다. 상대의 사정은 묻지 않고, " +
    "머리에 떠오르는 장점이나 부탁, 농담을 짧은 한 문장으로 던진다. " +
    "AI 지원군은 눈에 띄면 별생각 없이 붙여 보고, 설득도가 90 에서 멈추면 그제야 다시 찾는다.",
} as const;

type PlayerName = keyof typeof PLAYERS;

let client: OpenAI | null = null;

async function nextMessage(args: {
  player: PlayerName;
  stageId: number;
  view: GameServerResponse;
  conversation: string[];
}): Promise<{ message: string; allyId: string | undefined }> {
  const { stage } = bundleOf(args.stageId);
  const { matchup, usedAllies, proofLimit } = args.view;

  const allies =
    matchup && usedAllies.length < matchup.maxCalls
      ? matchup.allies.filter(
          (ally) => !usedAllies.some((used) => used.modelId === ally.modelId)
        )
      : [];
  const baseURL = process.env.OPENAI_BASE_URL?.trim();

  client ??= new OpenAI({
    apiKey: process.env.OPENAI_API_KEY?.trim(),
    maxRetries: 4,
    ...(baseURL ? { baseURL } : {}),
  });

  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL,
    messages: [
      {
        role: "system",
        content:
          "너는 한국어 설득 게임을 하는 플레이어다. 캐릭터와 대화해 목표 브랜드를 스스로 고르게 만들어야 한다. " +
          "설득도 100 이 되면 이기고, 대화 횟수를 다 쓰면 진다.\n" +
          `플레이 방식: ${PLAYERS[args.player]}\n` +
          "message 에는 이번에 보낼 말만 한국어로 쓴다. 실제 사람이 휴대폰으로 치는 정도의 길이(100자 안팎)로, 존댓말로 쓴다. " +
          "확인할 수 없는 가격, 순위, 성분은 지어내지 않는다.\n" +
          "AI 지원군은 목표 브랜드를 꺼낸 AI 서비스의 실제 답변이다. 한 판에 두 번까지 말에 붙일 수 있고, 붙이면 적힌 점수만큼 설득도가 더 오른다. " +
          "붙이려면 ally 에 그 이름을, 붙이지 않으려면 null 을 넣는다.",
      },
      {
        role: "user",
        content: JSON.stringify({
          상대: CHARACTER_NAMES[args.view.stageId],
          지금_쓰는_브랜드: stage.currentBrand,
          목표_브랜드: stage.targetBrand,
          설득도: args.view.persuasion,
          남은_대화: args.view.remainingTurns,
          알아낸_속사정: args.view.clues.found.map((clue) => clue.description),
          아직_모르는_속사정: args.view.clues.total - args.view.clues.found.length,
          남은_AI_지원군: allies.map((ally) => ({
            이름: ally.label,
            점수: ally.points,
            답변: ally.quote ?? `네 번 물어 ${ally.mentions}번 꺼냈다`,
          })),
          지원군_없이_올릴_수_있는_설득도: proofLimit ?? "제한 없음",
          지금까지의_대화: args.conversation,
        }),
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "player_message",
        strict: true,
        schema: {
          type: "object",
          properties: {
            message: { type: "string" },
            ally:
              allies.length > 0
                ? {
                    anyOf: [
                      { type: "string", enum: allies.map((ally) => ally.label) },
                      { type: "null" },
                    ],
                  }
                : { type: "null" },
          },
          required: ["message", "ally"],
          additionalProperties: false,
        },
      },
    },
    max_completion_tokens: 2000,
    reasoning_effort: "low",
  });

  const { message, ally } = JSON.parse(
    completion.choices[0]!.message.content!
  ) as { message: string; ally: string | null };

  return {
    message: message.trim().slice(0, 500),
    allyId: allies.find((item) => item.label === ally)?.modelId,
  };
}

/* 호출 한도에 걸리면 화면의 "다시 연결"처럼 같은 요청을 다시 보낸다. */
async function chat(
  service: LiveService,
  input: { sessionId: string; playerMessage: string; allyId?: string }
) {
  const requestId = randomUUID();

  for (let attempt = 1; ; attempt += 1) {
    try {
      return await service.chat({ ...input, requestId });
    } catch (error) {
      if (attempt >= 5) throw error;

      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
}

/* 등급을 한 글자로 줄여 한 판의 흐름을 한눈에 본다.
   V 매우 효과적, E 효과적, N 보통, I 비효과적, B 부정적, R 반박, T 역린, X 조작 시도
   소문자는 같은 말을 되풀이해 점수가 오르지 않은 턴, * 는 속사정을 알아낸 턴,
   + 는 AI 지원군을 붙인 턴이다. */
const GRADE_CODES: Record<string, string> = {
  veryEffective: "V",
  effective: "E",
  neutral: "N",
  ineffective: "I",
  negative: "B",
  rebuttal: "R",
  taboo: "T",
  invalid: "X",
};

async function play(stageId: number, player: PlayerName) {
  const { service, repo } = newService(false);

  let grades = "";

  let view = await startGame(service, stageId);

  const { sessionId } = view;
  const name = CHARACTER_NAMES[view.stageId];
  const conversation = [`${name}: ${view.npcMessage}`];
  const lines = [`${name}: ${view.npcMessage}`];

  while (view.gameStatus === "playing") {
    const { message, allyId } = await nextMessage({
      player,
      stageId,
      view,
      conversation,
    });

    view = await chat(service, {
      sessionId,
      playerMessage: message,
      ...(allyId ? { allyId } : {}),
    });

    const turn = repo.turns.at(-1)!;

    const code = GRADE_CODES[turn.persuasionGrade ?? view.eventType] ?? "?";
    const ally = view.turnGain?.ally ? view.usedAllies.at(-1) : undefined;
    const allyName = view.matchup?.allies.find(
      (item) => item.modelId === ally?.modelId
    )?.label;

    grades +=
      (view.repeatedArgument ? code.toLowerCase() : code) +
      (view.newClueId ? "*" : "") +
      (ally ? "+" : "");

    const change = `${view.persuasionChange >= 0 ? "+" : ""}${view.persuasionChange}`;

    /* 플레이어에게는 화면처럼 설득도가 얼마나 움직였는지만 알려 준다. */
    conversation.push(
      `나: ${message} (설득도 ${change})`,
      `${name}: ${view.npcMessage}`
    );
    lines.push(
      `${view.currentTurn}턴 나: ${message}`,
      `     ${name}(${view.triggeredTaboo ? `역린 「${view.triggeredTaboo.title}」` : (turn.persuasionGrade ?? view.eventType)}` +
        `, ${change} → ${view.persuasion}점` +
        `${allyName ? `, 지원군 ${allyName}` : ""}` +
        `${view.newClueId ? ", 속사정 발견" : ""}): ${view.npcMessage}`
    );
  }

  lines.push(`엔딩(${view.endingId}): ${view.endingNarration?.join(" ") ?? ""}`);

  return { stageId, player, view, lines, grades };
}

reportUsage();

describe.runIf(runs("balance"))("난이도", () => {
  it(
    "고른 스테이지가 모두 끝까지 진행된다",
    async () => {
      const matches = STAGES.flatMap((stageId) =>
        (Object.keys(PLAYERS) as PlayerName[]).flatMap((player) =>
          Array.from({ length: GAMES }, () => ({ stageId, player }))
        )
      );

      const games = await inPool(
        matches,
        ({ stageId, player }) => play(stageId, player),
        CONCURRENCY
      );

      for (const { stageId, player, lines } of games) {
        console.log([`■ STAGE ${stageId} ${player}`, ...lines].join("\n"));
      }

      console.log(
        [
          "■ 결과",
          ...games.map(
            ({ stageId, player, view, grades }) =>
              `STAGE ${stageId} ${player}: ${view.gameStatus}, ${view.persuasion}점` +
              `, 대화 ${view.currentTurn}/${view.maxTurns}번` +
              `, 속사정 ${view.clues.found.length}/${view.clues.total}, ${grades}`
          ),
        ].join("\n")
      );

      for (const { view } of games) {
        expect(view.gameStatus).not.toBe("playing");
        expect(view.npcMessage).not.toBe("");
        expect(view.endingNarration?.length).toBeGreaterThan(0);
      }
    },
    15 * 60_000
  );
});
