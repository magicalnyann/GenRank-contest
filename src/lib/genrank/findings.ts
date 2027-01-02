import { serviceLabel } from "@/lib/game/allies";
import { countOf, josa, withJosa } from "@/lib/korean";

import { orderText } from "./format";

import type { Matchup, MatchupBrand } from "./matchup";
import type { GenRankStageSnapshot, GenRankSurfaceAnswer } from "./types";
import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 이번 주 AI 답을 모두 세어 본 것

   대결 하나의 사실(matchupFact)과 달리 여섯 대결의 답을 한데 모아 센다.
   카테고리 순위만 보아서는 알 수 없고, AI 서비스마다의 답을
   견주어야 보이는 것만 적는다.

   GenRank.com 이 집계한 횟수와 순서만 쓰고 까닭은 짐작하지 않는다.
======================================== */

export interface WeekFindingsInput {
  stageId: StageId;
  matchup: Matchup;
  snapshot: GenRankStageSnapshot;
}

export type WeekFindingKey =
  | "coverage"
  | "oftener"
  | "earlier"
  | "spread"
  | "absent";

export interface WeekFinding {
  key: WeekFindingKey;
  text: string;

  /* 이 사실만 떼어 제목으로 쓸 수 있을 때의 짧은 한 줄 */
  headline?: string;

  /* 이 숫자가 나온 대결. 여러 대결을 합친 숫자면 null */
  stageId: StageId | null;

  /* 이 숫자를 확인할 수 있는 GenRank.com 페이지 */
  source: { label: string; url: string } | null;
}

export interface WeekFindings {
  weekStart: string;

  /* 답을 모은 기간의 첫 주와 마지막 주 */
  fromWeek: string;
  toWeek: string;

  duels: number;
  services: number;

  /* AI 서비스에 질문한 횟수를 모두 더한 값. 한 번 물으면 답이 하나다. */
  answers: number;

  /* 그중 상대의 최애가 나온 답과, 권할 브랜드가 나온 답 */
  currentMentions: number;
  targetMentions: number;

  /* 순위가 더 낮은 브랜드를 권해야 하는 대결의 수 */
  underdogDuels: number;

  /* 순위표와 가장 어긋난 답 하나. 그런 답이 없는 주에는 null */
  headline: string | null;

  items: WeekFinding[];
}

/* AI 서비스 한 곳이 한 대결의 두 브랜드를 꺼낸 횟수 */
interface Cell {
  modelId: string;
  label: string;
  trials: number;
  target: GenRankSurfaceAnswer;
  current: GenRankSurfaceAnswer | undefined;
}

interface Row extends WeekFindingsInput {
  cells: Cell[];
  isUnderdog: boolean;
}

/* "GPT, 제미나이, 클로드" */
function namesOf(labels: string[]): string {
  return labels.join(", ");
}

function ranked(item: MatchupBrand): string {
  return item.rank === null ? item.label : `${item.rank}위 ${item.label}`;
}

function sourceOf(row: Row): WeekFinding["source"] {
  const { question, category } = row.matchup;

  return question
    ? { label: `GenRank.com에서 “${question.text}” 답 보기`, url: question.url }
    : { label: `GenRank.com에서 ${category.name} 순위 보기`, url: category.url };
}

function toRow(input: WeekFindingsInput): Row {
  const { snapshot, matchup } = input;
  const { current, target } = matchup;

  return {
    ...input,
    cells: snapshot.target.answers
      .filter((answer) => answer.trials > 0)
      .map((answer) => ({
        modelId: answer.modelId,
        label: serviceLabel(answer),
        trials: answer.trials,
        target: answer,
        current: snapshot.current.answers.find(
          (item) => item.modelId === answer.modelId
        ),
      })),
    isUnderdog:
      current.rank !== null &&
      (target.rank === null || target.rank > current.rank),
  };
}

/* 순위 차이. 순위 밖이면 가장 크게 벌어진 것으로 본다. */
function gapOf({ matchup: { current, target } }: Row): number {
  if (current.rank === null) return 0;

  return target.rank === null
    ? Number.MAX_SAFE_INTEGER
    : target.rank - current.rank;
}

/* ========================================
   문장 만들기
======================================== */

/* 순위가 낮은 쪽을 권하는 대결에서도 그 브랜드를 꺼낸 AI 가 있었는지 */
function coverage(underdogs: Row[], duels: number): WeekFinding | null {
  if (underdogs.length === 0) return null;

  const covered = underdogs.filter((row) =>
    row.cells.some((cell) => cell.target.mentions > 0)
  );

  const head = `${countOf(duels, "대결")} 가운데 ${countOf(underdogs.length, "대결")}은 순위가 더 낮은 브랜드를 권해야 합니다.`;

  if (covered.length === 0) {
    return {
      key: "coverage",
      text: `${head} 그 브랜드를 꺼낸 AI는 한 곳도 없습니다.`,
      stageId: null,
      source: null,
    };
  }

  /* 순위가 가장 벌어졌는데도 꺼낸 AI 가 있는 대결 */
  const widest = covered.reduce((best, row) =>
    gapOf(row) > gapOf(best) ? row : best
  );

  /* 아무도 꺼내지 않은 대결이 더 벌어져 있으면 "가장 벌어진"은 꺼낸 대결 안에서만 맞다. */
  const isWidestOfAll = underdogs.every((row) => gapOf(row) <= gapOf(widest));

  const top = widest.cells.reduce((best, cell) =>
    cell.target.mentions > best.target.mentions ? cell : best
  );

  const { current, target } = widest.matchup;

  const count =
    covered.length === underdogs.length
      ? `그 ${countOf(covered.length, "대결")} 모두에서`
      : `그중 ${countOf(covered.length, "대결")}에서`;

  return {
    key: "coverage",
    text: `${head} ${count} AI가 한 곳 이상 그 브랜드를 꺼냈습니다. ${isWidestOfAll ? "" : "그 가운데 "}순위가 가장 벌어진 ${ranked(target)} 대 ${ranked(current)}에서도 ${withJosa(top.label, "은/는")} ${countOf(top.trials, "번")} 물어 ${countOf(top.target.mentions, "번")} ${withJosa(target.label, "을/를")} 꺼냈습니다.`,
    stageId: widest.stageId,
    source: sourceOf(widest),
  };
}

/* 순위가 낮은 브랜드를 순위가 높은 브랜드보다 더 자주 꺼낸 AI */
function oftener(underdogs: Row[]): WeekFinding | null {
  let best: { row: Row; cell: Cell; diff: number } | null = null;

  for (const row of underdogs) {
    for (const cell of row.cells) {
      const diff = cell.target.mentions - (cell.current?.mentions ?? 0);

      if (diff > 0 && (!best || diff > best.diff)) best = { row, cell, diff };
    }
  }

  if (!best) return null;

  const { row, cell } = best;
  const { current, target } = row.matchup;
  const own = cell.current?.mentions ?? 0;

  return {
    key: "oftener",
    text: `${withJosa(cell.label, "은/는")} 같은 질문을 ${countOf(cell.trials, "번")} 받아 ${withJosa(ranked(target), "을/를")} ${countOf(cell.target.mentions, "번")} 꺼냈고, ${
      own > 0
        ? `${withJosa(ranked(current), "은/는")} ${countOf(own, "번")} 꺼냈습니다.`
        : `${withJosa(ranked(current), "은/는")} 한 번도 꺼내지 않았습니다.`
    }`,
    headline: `${withJosa(cell.label, "은/는")} ${ranked(current)}보다 ${withJosa(ranked(target), "을/를")} 더 자주 꺼냈습니다`,
    stageId: row.stageId,
    source: sourceOf(row),
  };
}

/* 둘 다 꺼냈지만 순위가 낮은 브랜드를 먼저 꺼낸 AI. skip 은 이미 적은 대결 */
function earlier(underdogs: Row[], skip: StageId | null): WeekFinding | null {
  let best: { row: Row; cell: Cell; lead: number } | null = null;

  for (const row of underdogs) {
    if (row.stageId === skip) continue;

    for (const cell of row.cells) {
      const mine = cell.target.meanRank;
      const theirs = cell.current?.meanRank ?? null;

      if (
        cell.target.mentions === 0 ||
        (cell.current?.mentions ?? 0) === 0 ||
        mine === null ||
        theirs === null
      ) {
        continue;
      }

      const lead = theirs - mine;

      if (lead > 0 && (!best || lead > best.lead)) best = { row, cell, lead };
    }
  }

  if (!best) return null;

  const { row, cell } = best;
  const { current, target } = row.matchup;

  return {
    key: "earlier",
    text: `${withJosa(cell.label, "은/는")} ${ranked(current)}(평균 ${orderText(cell.current!.meanRank!)})보다 ${ranked(target)}(평균 ${orderText(cell.target.meanRank!)})${josa(target.label, "을/를")} 먼저 꺼냈습니다.`,
    headline: `${withJosa(cell.label, "은/는")} ${ranked(current)}보다 ${withJosa(ranked(target), "을/를")} 먼저 꺼냈습니다`,
    stageId: row.stageId,
    source: sourceOf(row),
  };
}

/* 순위가 낮은 쪽을 꺼낸 대결의 수가 AI 마다 얼마나 다른지 */
function spread(underdogs: Row[]): WeekFinding | null {
  if (underdogs.length < 2) return null;

  const counts = new Map<string, { label: string; count: number }>();

  for (const row of underdogs) {
    for (const cell of row.cells) {
      const item = counts.get(cell.modelId) ?? { label: cell.label, count: 0 };

      if (cell.target.mentions > 0) item.count += 1;
      counts.set(cell.modelId, item);
    }
  }

  const all = [...counts.values()];
  if (all.length < 2) return null;

  const most = Math.max(...all.map((item) => item.count));
  const least = Math.min(...all.map((item) => item.count));
  if (most === least) return null;

  const top = all.filter((item) => item.count === most);
  const bottom = all.filter((item) => item.count === least);

  return {
    key: "spread",
    text: `순위가 낮은 쪽을 꺼낸 대결의 수는 AI마다 다릅니다. ${withJosa(namesOf(top.map((item) => item.label)), "은/는")} 그 ${countOf(underdogs.length, "대결")} 중 ${countOf(most, "곳")}에서 꺼냈고, ${withJosa(namesOf(bottom.map((item) => item.label)), "은/는")} ${
      least === 0 ? "한 곳에서도 꺼내지 않았습니다." : `${countOf(least, "곳")}에서만 꺼냈습니다.`
    }`,
    stageId: null,
    source: null,
  };
}

/* 순위가 높은데도 어떤 AI 의 답에는 한 번도 나오지 않은 브랜드 */
function absent(rows: Row[]): WeekFinding | null {
  let best: { row: Row; cells: Cell[] } | null = null;

  for (const row of rows) {
    const rank = row.matchup.current.rank;
    if (rank === null) continue;

    const cells = row.cells.filter((cell) => cell.current?.mentions === 0);
    if (cells.length === 0) continue;

    if (!best || rank < best.row.matchup.current.rank!) best = { row, cells };
  }

  if (!best) return null;

  /* 물은 횟수는 AI 마다 다를 수 있다. 같은 횟수를 받은 곳만 함께 적는다. */
  const { row } = best;
  const trials = best.cells[0]!.trials;
  const cells = best.cells.filter((cell) => cell.trials === trials);

  return {
    key: "absent",
    text: `순위가 높다고 모든 AI가 꺼내지는 않습니다. ${withJosa(namesOf(cells.map((cell) => cell.label)), "은/는")} 같은 질문을 ${countOf(trials, "번")} 받고도 ${withJosa(ranked(row.matchup.current), "을/를")} 한 번도 꺼내지 않았습니다.`,
    headline: `${withJosa(namesOf(cells.map((cell) => cell.label)), "은/는")} ${withJosa(ranked(row.matchup.current), "을/를")} 한 번도 꺼내지 않았습니다`,
    stageId: row.stageId,
    source: sourceOf(row),
  };
}

/* ========================================
   한 주의 답을 모두 세기
======================================== */

export function weekFindings(inputs: WeekFindingsInput[]): WeekFindings | null {
  const rows = inputs.map(toRow).filter((row) => row.cells.length > 0);
  const [first] = rows;

  /* 견줄 대결이 둘은 있어야 한데 모아 셀 것이 있다. */
  if (!first || rows.length < 2) return null;

  const cells = rows.flatMap((row) => row.cells);
  const underdogs = rows.filter((row) => row.isUnderdog);

  const weeks = rows.flatMap(({ matchup }) =>
    matchup.question ? [matchup.question] : []
  );

  const often = oftener(underdogs);
  const early = earlier(underdogs, often?.stageId ?? null);
  const none = absent(rows);

  return {
    weekStart: rows.map(({ matchup }) => matchup.weekStart).sort().at(-1)!,

    fromWeek: weeks.map((item) => item.fromWeek).sort()[0] ?? first.matchup.weekStart,
    toWeek:
      weeks.map((item) => item.toWeek).sort().at(-1) ?? first.matchup.weekStart,

    duels: rows.length,
    services: new Set(cells.map((cell) => cell.modelId)).size,

    answers: cells.reduce((sum, cell) => sum + cell.trials, 0),
    currentMentions: cells.reduce(
      (sum, cell) => sum + Math.min(cell.trials, cell.current?.mentions ?? 0),
      0
    ),
    targetMentions: cells.reduce(
      (sum, cell) => sum + Math.min(cell.trials, cell.target.mentions),
      0
    ),

    underdogDuels: underdogs.length,

    headline: often?.headline ?? early?.headline ?? none?.headline ?? null,

    items: [
      coverage(underdogs, rows.length),
      often,
      early,
      spread(underdogs),
      none,
    ].filter((item): item is WeekFinding => item !== null),
  };
}
