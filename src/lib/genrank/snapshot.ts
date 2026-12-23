import { z } from "zod";

import type {
  GenRankHistory,
  GenRankQuestionResult,
  GenRankRankings,
} from "./client";
import type { GenRankEntityRef, GenRankStageSource } from "./stages";
import type {
  GenRankBrandSnapshot,
  GenRankStageSnapshot,
  GenRankSurfaceAnswer,
} from "./types";
import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - GenRank 응답 → 스테이지 스냅샷

   GenRank 가 발표한 값을 그대로 옮긴다.
   순위표에서 찾지 못한 값은 null 로 두고 지어내지 않는다.
======================================== */

type RankingRow = GenRankRankings["rankings"][number];

export interface StageSnapshotInput {
  stageId: StageId;
  source: GenRankStageSource;

  /* 기준 주의 카테고리 순위표 첫 장 */
  rankings: GenRankRankings;

  /* 순위표 첫 장에 없는 항목의 최근 순위 기록 */
  history?: {
    current?: GenRankHistory;
    target?: GenRankHistory;
  };

  /* 측정 질문의 가장 최근 결과 */
  question: GenRankQuestionResult | null;

  fetchedAt: string;
}

export function findRankingRow(
  rankings: GenRankRankings,
  ref: GenRankEntityRef
): RankingRow | undefined {
  return (
    rankings.rankings.find((row) => row.id === ref.id) ??
    rankings.rankings.find((row) => row.slug === ref.slug)
  );
}

function majorVersion(version: string | null | undefined): string | null {
  return version ? (version.split(".")[0] ?? null) : null;
}

/* 측정 질문에 대한 AI 서비스별 결과. 가중치가 큰 서비스부터 싣는다. */
function buildAnswers(
  question: GenRankQuestionResult,
  entityId: string
): GenRankSurfaceAnswer[] {
  const panel = [...question.models].sort(
    (a, b) => (b.weight ?? 0) - (a.weight ?? 0)
  );

  return panel.flatMap((model) => {
    const cells = question.cells_4w.cells.filter(
      (cell) => cell.model_id === model.model_id
    );

    /* 이 서비스의 집계가 없으면 싣지 않는다. */
    if (cells.length === 0) return [];

    const own = cells.find((cell) => cell.entity_id === entityId);

    const latest = question.responses
      .find((response) => response.model_id === model.model_id)
      ?.entities.find((item) => item.id === entityId);

    return [
      {
        modelId: model.model_id,
        name: model.name,

        /* 질문한 횟수는 같은 서비스의 모든 항목이 같다.
           집계 기간에 한 번도 나오지 않은 항목은 칸이 없으므로 다른 항목의 값을 쓴다. */
        trials: own?.trials ?? Math.max(...cells.map((cell) => cell.trials)),
        mentions: own?.mentions ?? 0,
        meanRank: own?.mean_rank ?? null,
        latestRank: latest?.rank ?? null,
      },
    ];
  });
}

function buildBrand(
  ref: GenRankEntityRef,
  rankings: GenRankRankings,
  history: GenRankHistory | undefined,
  question: GenRankQuestionResult | null
): GenRankBrandSnapshot {
  const row = findRankingRow(rankings, ref);

  let identity:
    | { id: string; slug?: string | null | undefined; name: string }
    | undefined = row;
  let rank = row?.rank ?? null;
  let score = row?.score ?? null;
  let previousRank = row?.previous_rank ?? null;

  if (!row && history) {
    const found =
      history.entities.find((item) => item.id === ref.id) ??
      history.entities.find((item) => item.slug === ref.slug);

    if (found) {
      const pointAt = (weekStart: string) =>
        history.points.find(
          (point) =>
            point.entity_id === found.id && point.week_start === weekStart
        );

      const versionAt = (weekStart: string) =>
        history.weeks.find((item) => item.week_start === weekStart)
          ?.methodology_version;

      const now = pointAt(rankings.week_start);

      identity = found;
      rank = now?.rank ?? null;
      score = now?.score ?? null;

      /* 측정 방식의 주 버전이 바뀐 주와는 순위를 비교하지 않는다.
         어느 한쪽의 버전을 알 수 없을 때도 비교하지 않는다. */
      const previousWeek = rankings.previous_week;
      const currentMajor = majorVersion(rankings.methodology_version);

      const comparable =
        previousWeek != null &&
        currentMajor !== null &&
        majorVersion(versionAt(previousWeek)) === currentMajor;

      previousRank =
        now && comparable ? (pointAt(previousWeek)?.rank ?? null) : null;
    }
  }

  const inQuestion = question
    ? (question.entities.find((item) => item.id === (identity?.id ?? ref.id)) ??
      question.entities.find((item) => item.slug === ref.slug))
    : undefined;

  identity ??= inQuestion;

  const entityId = identity?.id ?? ref.id;

  return {
    entityId,
    slug: identity?.slug || ref.slug,
    name: identity?.name || ref.slug.replace(/-/g, " "),
    rank,
    score,
    previousRank,
    answers: question ? buildAnswers(question, inQuestion?.id ?? entityId) : [],
  };
}

export function buildStageSnapshot(
  input: StageSnapshotInput
): GenRankStageSnapshot {
  const { source, rankings } = input;

  /* 순위표와 같은 주에 측정된 질문 결과만 함께 싣는다. */
  const question =
    input.question && input.question.week_start === rankings.week_start
      ? input.question
      : null;

  const { category } = rankings;

  return {
    stageId: input.stageId,
    weekStart: rankings.week_start,
    methodologyVersion: rankings.methodology_version ?? "",
    fetchedAt: input.fetchedAt,
    category: {
      key: category.key,
      name: category.name_ko || category.name_en || category.key,
      total: rankings.total,
    },
    question: question
      ? {
          slug: question.question.slug,
          text: question.question.text,

          /* 집계 기간이 비어 있으면 기준 주 한 주로 본다. */
          fromWeek: question.cells_4w.from_week ?? rankings.week_start,
          toWeek: question.cells_4w.to_week ?? rankings.week_start,
        }
      : null,
    current: buildBrand(
      source.current,
      rankings,
      input.history?.current,
      question
    ),
    target: buildBrand(source.target, rankings, input.history?.target, question),
  };
}

/* ========================================
   저장된 스냅샷 검증

   DB 에서 읽은 값은 예전 형식일 수 있다.
   형식이 맞지 않으면 없는 것으로 본다.
======================================== */

const week = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const answerSchema = z.object({
  modelId: z.string().min(1),
  name: z.string().min(1),
  trials: z.number().int().nonnegative(),
  mentions: z.number().int().nonnegative(),
  meanRank: z.number().nullable(),
  latestRank: z.number().nullable(),
});

const brandSchema = z.object({
  entityId: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  rank: z.number().int().positive().nullable(),
  score: z.number().nullable(),
  previousRank: z.number().int().positive().nullable(),
  answers: z.array(answerSchema),
});

const snapshotSchema = z.object({
  stageId: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
    z.literal(6),
    z.literal(7),
  ]),
  weekStart: week,

  /* GenRank 가 알려 주지 않은 주간은 빈 문자열 */
  methodologyVersion: z.string(),
  fetchedAt: z.string().min(1),
  category: z.object({
    key: z.string().min(1),
    name: z.string().min(1),
    total: z.number().int().nonnegative(),
  }),
  question: z
    .object({
      slug: z.string().min(1),
      text: z.string().min(1),
      fromWeek: week,
      toWeek: week,
    })
    .nullable(),
  current: brandSchema,
  target: brandSchema,
});

export function parseStageSnapshot(value: unknown): GenRankStageSnapshot | null {
  const parsed = snapshotSchema.safeParse(value);

  return parsed.success ? parsed.data : null;
}
