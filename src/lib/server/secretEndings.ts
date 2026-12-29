import "server-only";

import { PLAYER_ENDINGS } from "@/data/taboos/player";

import { ALL_ENDINGS, ALL_STAGE_IDS, ALL_TABOOS } from "./characters";

import type { EndingFacts } from "./repository";
import type { PlayerEndingId } from "@/data/taboos/player";
import type { StageId } from "@/types/game";
import type { EndingType } from "@/types/taboo";

/* ========================================
   최애뺏기! - 숨은 엔딩의 조건

   캐릭터의 히든 엔딩은 설득에 성공한 판에서,
   주인공 엔딩은 판이 끝날 때마다 판정한다.

   조건은 여기에만 둔다. 저장소는 기록을 모아 주고 결과를 남기기만 하므로
   메모리 저장소와 Supabase 저장소가 언제나 같은 답을 낸다.
   사람이 읽는 설명은 src/data/taboos 의 condition 에 있다.
======================================== */

/* 지금 끝난 판. EndingFacts 에는 이 판이 들어 있지 않다. */
export interface FinishedGame {
  turnsUsed: number;
  remainingTurns: number;

  /* 이번 판에서 밟은 역린과 부른 AI 지원군의 수 */
  tabooCount: number;
  allyCount: number;
}

type Rule = (game: FinishedGame, facts: EndingFacts) => boolean;

const tabooOf = ({ taboos }: EndingFacts, id: string) =>
  taboos.find((taboo) => taboo.id === id);

const triggersOf = (facts: EndingFacts, id: string) =>
  tabooOf(facts, id)?.count ?? 0;

/* 역린을 모두 밟아 본 뒤로 이긴 판의 수. 이번 판도 센다.
   아직 밟지 않은 역린이 있으면 0 */
function winsSince(
  facts: EndingFacts,
  tabooIds: string[],
  counts: (win: EndingFacts["wins"][number]) => boolean = () => true
): number {
  const found = tabooIds.map((id) => tabooOf(facts, id)?.firstAt);

  if (found.some((firstAt) => firstAt === undefined)) return 0;

  const since = Math.max(...(found as number[]));

  return facts.wins.filter((win) => win.at >= since && counts(win)).length + 1;
}

const HIDDEN_RULES: Record<StageId, Rule> = {
  /* 사모님 몰래 대주주 */
  1: (_, facts) =>
    triggersOf(facts, "S01_T04") > 0 && triggersOf(facts, "S01_T05") > 0,

  /* 광고 문의는 DM으로
     이번 주에 지원군이 있으면 한 곳은 불러야 90%를 넘는다. (src/lib/game/allies.ts)
     그래서 지원군을 아예 부르지 않는 것이 아니라 한 곳까지만 부른 판을 찾는다. */
  2: (game, facts) => triggersOf(facts, "S02_T01") > 0 && game.allyCount <= 1,

  /* 청첩장에 떡볶이를 담아 */
  3: (_, facts) =>
    triggersOf(facts, "S03_T04") >= 10 && triggersOf(facts, "S03_T05") >= 10,

  /* 청담동의 신데렐라 */
  4: (game, facts) =>
    game.tabooCount === 0 &&
    winsSince(
      facts,
      ["S04_T04", "S04_T05"],
      (win) => win.tabooCount === 0
    ) >= 5,

  /* 고양이가 세상을 구한다 */
  5: (game, facts) =>
    triggersOf(facts, "S05_T07") > 0 &&
    facts.actions.catView >= 444 &&
    game.remainingTurns === 0,

  /* 통화 녹음이 살렸다 */
  6: (game) => game.turnsUsed <= 3,

  /* 부산 갈매기의 마지막 비행 */
  7: (_, facts) =>
    winsSince(facts, ["S07_T05"]) >= 20 && facts.actions.stadiumClick >= 100,
};

/* 설득에 성공한 이 판에서 캐릭터의 히든 엔딩이 열리는지 */
export function opensHiddenEnding(
  stageId: StageId,
  game: FinishedGame,
  facts: EndingFacts
): boolean {
  return HIDDEN_RULES[stageId](game, facts);
}

/* 이번 판으로 처음 열리는 주인공 엔딩. 도감 번호 순서로 돌려준다. */
export function newPlayerEndings(
  facts: EndingFacts,
  thisGame: {
    /* 이번 판에서 본 캐릭터 엔딩. 히든 엔딩이 열렸으면 성공 엔딩과 함께 둘이다. */
    endingIds: string[];

    /* 판을 끝낸 발언이 밟은 역린. 아직 기록에 들어가지 않았다. */
    tabooId: string | null;
  }
): PlayerEndingId[] {
  const seen = new Set([...facts.endingIds, ...thisGame.endingIds]);
  const collected = ALL_ENDINGS.filter((ending) => seen.has(ending.id));

  const countOf = (type: EndingType) =>
    collected.filter((ending) => ending.type === type).length;

  const tabooIds = new Set(facts.taboos.map((taboo) => taboo.id));
  let triggers = facts.taboos.reduce((sum, taboo) => sum + taboo.count, 0);

  if (thisGame.tabooId) {
    tabooIds.add(thisGame.tabooId);
    triggers += 1;
  }

  const everyone = ALL_STAGE_IDS.length;
  const wonEveryone = countOf("success") >= everyone;

  const opened: Record<PlayerEndingId, boolean> = {
    player_normal: wonEveryone,
    player_true: wonEveryone && tabooIds.size >= ALL_TABOOS.length,
    player_bad: countOf("special") >= everyone,
    player_hidden: countOf("hidden") >= everyone,
    player_special: collected.length >= ALL_ENDINGS.length,
    player_beastED: triggers >= 100,
  };

  return PLAYER_ENDINGS.map((ending) => ending.id).filter(
    (id) => opened[id] && !seen.has(id)
  );
}
