import type {
  GenRankBrandSnapshot,
  GenRankStageSnapshot,
  GenRankSurfaceAnswer,
} from "./types";
import type {
  GenRankBrandView,
  GenRankDetail,
  StageGenRankResponse,
} from "@/lib/server/contracts";
import type { AIGenRankBrand, AIGenRankData } from "@/types/ai";
import type { GenRankData, Stage, StageId } from "@/types/game";

/* ========================================
   최애뺏기! - GenRank 스냅샷을 쓰는 곳에 맞게 옮기기

   - 화면: 브리핑 패널의 GenRankData, 세부 값 GenRankDetail
   - NPC : 프롬프트에 넣는 AIGenRankData

   숫자는 표시용 반올림 말고는 손대지 않는다.
======================================== */

export const GENRANK_SITE_URL = "https://www.genrank.com";

/* GenRank 이용 약관이 정한 출처 표기 */
export const GENRANK_ATTRIBUTION = {
  text: "출처: GenRank.com",
  url: GENRANK_SITE_URL,
} as const;

/* GenRank.com 한국어판의 공개 페이지 주소 */
const PAGE_BASE = `${GENRANK_SITE_URL}/ko-kr`;

export function genRankCategoryUrl(categoryKey: string): string {
  return `${PAGE_BASE}/c/${encodeURIComponent(categoryKey)}`;
}

export function genRankQuestionUrl(questionSlug: string): string {
  return `${PAGE_BASE}/q/${encodeURIComponent(questionSlug)}`;
}

export function genRankEntityUrl(entitySlug: string): string {
  return `${PAGE_BASE}/e/${encodeURIComponent(entitySlug)}`;
}

/* 점수는 소수 첫째 자리까지만 보여 준다. */
function displayScore(score: number | null): number | null {
  return score === null ? null : Math.round(score * 10) / 10;
}

/* ========================================
   화면용
======================================== */

export function toStageGenRank(snapshot: GenRankStageSnapshot): GenRankData {
  const brand = (item: GenRankBrandSnapshot) => ({
    name: item.name,
    rank: item.rank,
    score: displayScore(item.score),
  });

  return {
    category: snapshot.category.name,
    currentBrand: brand(snapshot.current),
    targetBrand: brand(snapshot.target),
    referenceDate: snapshot.weekStart,
    sourceUrl: genRankCategoryUrl(snapshot.category.key),
  };
}

function toBrandView(
  brand: string,
  item: GenRankBrandSnapshot
): GenRankBrandView {
  return {
    brand,
    name: item.name,
    rank: item.rank,
    previousRank: item.previousRank,
    score: displayScore(item.score),
    url: genRankEntityUrl(item.slug),
    answers: item.answers,
  };
}

function toDetail(
  snapshot: GenRankStageSnapshot,
  stage: Pick<Stage, "currentBrand" | "targetBrand">
): GenRankDetail {
  const { category, question } = snapshot;

  return {
    weekStart: snapshot.weekStart,
    methodologyVersion: snapshot.methodologyVersion,
    category: { ...category, url: genRankCategoryUrl(category.key) },
    question: question
      ? { ...question, url: genRankQuestionUrl(question.slug) }
      : null,
    current: toBrandView(stage.currentBrand, snapshot.current),
    target: toBrandView(stage.targetBrand, snapshot.target),
    evidence: snapshot.evidence ?? [],
  };
}

export function toStageGenRankResponse(
  stageId: StageId,
  stage: Pick<Stage, "currentBrand" | "targetBrand">,
  snapshot: GenRankStageSnapshot | null
): StageGenRankResponse {
  return {
    stageId,
    genRank: snapshot ? toStageGenRank(snapshot) : null,
    detail: snapshot ? toDetail(snapshot, stage) : null,
    attribution: GENRANK_ATTRIBUTION,
  };
}

/* ========================================
   NPC 프롬프트용
======================================== */

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/* 집계 기간이 몇 주인지 */
function windowWeeks(fromWeek: string, toWeek: string): number {
  const span = Date.parse(toWeek) - Date.parse(fromWeek);

  return Number.isFinite(span) && span >= 0 ? Math.round(span / WEEK_MS) + 1 : 1;
}

function ordinal(rank: number): string {
  return Number.isInteger(rank) ? String(rank) : rank.toFixed(1);
}

function answerPhrase(answer: GenRankSurfaceAnswer): string {
  const order =
    answer.meanRank === null ? "" : `, 평균 ${ordinal(answer.meanRank)}번째`;

  return `${answer.name}(${answer.trials}회 중 ${answer.mentions}회${order})`;
}

/* 측정 질문에서 AI 서비스들이 이 브랜드를 얼마나 언급했는지 */
function answersSentence(
  snapshot: GenRankStageSnapshot,
  item: GenRankBrandSnapshot
): string {
  const { question } = snapshot;

  if (!question || item.answers.length === 0) return "";

  const weeks = windowWeeks(question.fromWeek, question.toWeek);
  const period = weeks > 1 ? `최근 ${weeks}주 동안` : "이번 측정에서";
  const total = item.answers.length;
  const mentioned = item.answers.filter((answer) => answer.mentions > 0);
  const silent = item.answers.filter((answer) => answer.mentions === 0);

  if (mentioned.length === 0) {
    return `측정 질문의 답변에서는 ${period} AI 서비스 ${total}곳 가운데 어느 곳도 이 브랜드를 언급하지 않았다.`;
  }

  const head = `측정 질문의 답변에서는 ${period} AI 서비스 ${total}곳 가운데 ${mentioned.length}곳이 이 브랜드를 언급했다: ${mentioned
    .map(answerPhrase)
    .join(", ")}.`;

  const tail =
    silent.length > 0
      ? ` 언급하지 않은 곳: ${silent.map((answer) => answer.name).join(", ")}.`
      : "";

  return head + tail;
}

function rankSentence(item: GenRankBrandSnapshot): string {
  if (item.rank === null) return "이 카테고리 순위에는 오르지 않았다.";
  if (item.previousRank === null) return "";

  return item.previousRank === item.rank
    ? "카테고리 순위는 지난주에도 같았다."
    : `카테고리 순위는 지난주 ${item.previousRank}위였다.`;
}

function sameName(a: string, b: string): boolean {
  const normalize = (value: string) => value.replace(/\s+/g, "").toLowerCase();

  return normalize(a) === normalize(b);
}

function toAIBrand(
  brand: string,
  snapshot: GenRankStageSnapshot,
  item: GenRankBrandSnapshot
): AIGenRankBrand {
  const summary = [rankSentence(item), answersSentence(snapshot, item)]
    .filter(Boolean)
    .join(" ");

  return {
    /* 게임에서 부르는 이름과 GenRank 항목 이름이 다르면 둘 다 알려 준다. */
    brandName: sameName(brand, item.name)
      ? brand
      : `${brand} (GenRank 항목: ${item.name})`,
    rank: item.rank,
    score: displayScore(item.score),
    ...(summary ? { summary } : {}),
  };
}

export function toAIGenRankData(
  snapshot: GenRankStageSnapshot,
  stage: Pick<Stage, "currentBrand" | "targetBrand">
): AIGenRankData {
  return {
    category: `${snapshot.category.name} (순위에 오른 항목 ${snapshot.category.total}개)`,
    query: snapshot.question?.text ?? "",
    currentBrand: toAIBrand(stage.currentBrand, snapshot, snapshot.current),
    targetBrand: toAIBrand(stage.targetBrand, snapshot, snapshot.target),
    collectedAt: snapshot.weekStart,
    sourceUrl: genRankCategoryUrl(snapshot.category.key),
  };
}
