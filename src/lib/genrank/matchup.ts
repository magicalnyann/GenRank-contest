import {
  findAllies,
  findSilentServices,
  MAX_ALLIES,
  PROOF_LIMIT,
  startBonusOf,
} from "@/lib/game/allies";
import { countOf, josa, withJosa } from "@/lib/korean";

import { orderText } from "./format";
import { GENRANK_STAGE_SOURCES } from "./stages";
import {
  genRankCategoryUrl,
  genRankEntityUrl,
  genRankQuestionUrl,
} from "./view";

import type { GenRankBrandSnapshot, GenRankStageSnapshot } from "./types";
import type { Ally, StartBonus } from "@/lib/game/allies";
import type { Stage } from "@/types/game";

/* ========================================
   최애뺏기! - 이번 주 대결

   GenRank 스냅샷 하나를 게임이 쓰는 모양으로 정리한다.
   홈, 스테이지 선택, 플레이, 결과 화면이 모두 이 값을 쓴다.

   순위와 횟수는 GenRank 가 발표한 그대로이고,
   allies 의 points 와 startBonus, proofLimit 은 게임의 규칙이다.
======================================== */

export interface MatchupBrand {
  /* 게임에서 부르는 이름. 예: 갤럭시 */
  brand: string;

  /* 순위가 가리키는 대상을 부르는 이름. 예: 갤럭시 S26 울트라 */
  label: string;

  /* GenRank 에 등록된 이름 */
  name: string;

  rank: number | null;
  previousRank: number | null;

  /* GenRank.com 의 이 항목 페이지 */
  url: string;
}

export interface MatchupFact {
  /* 이번 주 답변에서 눈에 띄는 사실 한 문장 */
  headline: string;

  /* 덧붙이는 설명. 없으면 빈 문자열 */
  detail: string;
}

export interface Matchup {
  /* 측정 기준 주를 시작하는 일요일, YYYY-MM-DD */
  weekStart: string;

  category: { key: string; name: string; total: number; url: string };

  question: {
    slug: string;
    text: string;
    fromWeek: string;
    toWeek: string;
    url: string;
  } | null;

  current: MatchupBrand;
  target: MatchupBrand;

  /* 권하는 브랜드를 꺼낸 AI 와 꺼내지 않은 AI */
  allies: Ally[];
  silent: Array<{ modelId: string; label: string; name: string }>;

  startBonus: StartBonus;

  /* 지원군 없이 올릴 수 있는 설득도. 이번 주에 지원군이 없으면 null */
  proofLimit: number | null;

  /* 한 판에 부를 수 있는 지원군의 수 */
  maxCalls: number;

  fact: MatchupFact;
}

type StageBrands = Pick<Stage, "id" | "currentBrand" | "targetBrand">;

function toBrand(
  brand: string,
  label: string,
  item: GenRankBrandSnapshot
): MatchupBrand {
  return {
    brand,
    label,
    name: item.name,
    rank: item.rank,
    previousRank: item.previousRank,
    url: genRankEntityUrl(item.slug),
  };
}

function listOf(labels: string[]): string {
  if (labels.length <= 1) return labels[0] ?? "";

  const last = labels.at(-1)!;
  const rest = labels.slice(0, -1);
  const joint = rest.at(-1)!;

  return `${rest.join(", ")}${josa(joint, "과/와")} ${last}`;
}

/* ========================================
   이번 주 답변에서 눈에 띄는 사실

   집계된 횟수와 순서만으로 문장을 만든다. 까닭을 짐작하지 않는다.
======================================== */

export function matchupFact(
  snapshot: GenRankStageSnapshot,
  labels: { current: string; target: string }
): MatchupFact {
  const { current, target } = labels;
  const allies = findAllies(snapshot);
  const silent = findSilentServices(snapshot);
  const total = allies.length + silent.length;

  if (total === 0) return { headline: "", detail: "" };

  const silentDetail =
    silent.length === 0
      ? ""
      : `${withJosa(listOf(silent.map((item) => item.label)), "은/는")} ${withJosa(target, "을/를")} 한 번도 꺼내지 않았습니다.`;

  if (allies.length === 0) {
    return {
      headline: `AI ${countOf(total, "곳")} 가운데 ${withJosa(target, "을/를")} 꺼낸 곳이 한 곳도 없습니다.`,
      detail: "",
    };
  }

  const currentAnswerOf = (modelId: string) =>
    snapshot.current.answers.find((item) => item.modelId === modelId);

  const leading = allies.filter((ally) => ally.ahead);
  const only = allies.length === 1 ? allies[0]! : null;

  if (only) {
    const own = currentAnswerOf(only.modelId);

    if (
      only.ahead &&
      only.meanRank !== null &&
      own?.meanRank !== null &&
      own?.meanRank !== undefined
    ) {
      return {
        headline: `${withJosa(only.label, "은/는")} ${current}(평균 ${orderText(own.meanRank)})보다 ${target}(평균 ${orderText(only.meanRank)})${josa(target, "을/를")} 먼저 꺼냈습니다.`,
        detail:
          silent.length > 0
            ? `나머지 ${countOf(silent.length, "곳")}은 ${withJosa(target, "을/를")} 한 번도 꺼내지 않았습니다.`
            : "",
      };
    }

    return {
      headline: `AI ${countOf(total, "곳")} 가운데 ${withJosa(target, "을/를")} 꺼낸 곳은 ${only.label} 한 곳뿐입니다.`,
      detail: `${countOf(only.trials, "번")} 물어 ${countOf(only.mentions, "번")} 꺼냈습니다.`,
    };
  }

  if (leading.length > 0) {
    return {
      headline: `AI ${countOf(total, "곳")} 가운데 ${countOf(leading.length, "곳")}이 ${current}보다 ${withJosa(target, "을/를")} 먼저 꺼냈습니다.`,
      detail: `${listOf(leading.map((ally) => ally.label))}입니다.`,
    };
  }

  /* 먼저 꺼낸 곳은 없어도 더 자주 꺼낸 곳이 있으면 그것을 알린다. */
  const oftener = allies.find((ally) => {
    const own = currentAnswerOf(ally.modelId);

    return own !== undefined && ally.mentions > own.mentions;
  });

  if (oftener) {
    const own = currentAnswerOf(oftener.modelId)!;

    return {
      headline: `${withJosa(oftener.label, "은/는")} ${countOf(oftener.trials, "번")} 물어 ${withJosa(target, "을/를")} ${countOf(oftener.mentions, "번")}, ${withJosa(current, "은/는")} ${countOf(own.mentions, "번")} 꺼냈습니다.`,
      detail: silentDetail,
    };
  }

  return {
    headline: `AI ${countOf(total, "곳")} 가운데 ${countOf(allies.length, "곳")}이 ${withJosa(target, "을/를")} 꺼냈지만, ${current}보다 먼저 꺼낸 곳은 없습니다.`,
    detail: silentDetail,
  };
}

/* ========================================
   대결 정보 만들기
======================================== */

export function buildMatchup(
  snapshot: GenRankStageSnapshot,
  stage: StageBrands
): Matchup {
  const source = GENRANK_STAGE_SOURCES[stage.id];

  const labels = {
    current: source.current.names[0] ?? stage.currentBrand,
    target: source.target.names[0] ?? stage.targetBrand,
  };

  const allies = findAllies(snapshot);
  const { category, question } = snapshot;

  return {
    weekStart: snapshot.weekStart,
    category: { ...category, url: genRankCategoryUrl(category.key) },
    question: question
      ? { ...question, url: genRankQuestionUrl(question.slug) }
      : null,
    current: toBrand(stage.currentBrand, labels.current, snapshot.current),
    target: toBrand(stage.targetBrand, labels.target, snapshot.target),
    allies,
    silent: findSilentServices(snapshot),
    startBonus: startBonusOf(snapshot),
    proofLimit: allies.length > 0 ? PROOF_LIMIT : null,
    maxCalls: MAX_ALLIES,
    fact: matchupFact(snapshot, labels),
  };
}
