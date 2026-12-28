import "server-only";

import { ALL_ENDINGS, ALL_TABOOS, isQuizTaboo } from "./characters";
import { PLAYER_ENDINGS } from "@/data/taboos/player";

import type {
  EndingCollectionResponse,
  TabooCollectionResponse,
} from "./contracts";
import type { CollectionRecord } from "./repository";
import type { Taboo } from "@/types/taboo";

/* ========================================
   최애뺏기! - 도감 만들기

   찾은 기록에 게임 데이터를 붙인다. 아직 찾지 못한 것의 내용은 싣지 않는다.
   저장소를 읽지 않으므로, 기록 없이 부르면 처음 온 사람이 보는 도감이 된다.
======================================== */

export function indexById(
  records: CollectionRecord[]
): Map<string, CollectionRecord> {
  return new Map(records.map((record) => [record.id, record]));
}

/* 도감에 보여 줄 역린 목록.
   퀴즈 역린은 퀴즈가 켜져 있거나 이미 발견한 사용자에게만 보인다. */
export function visibleTaboos(
  found: Map<string, CollectionRecord>,
  quizEnabled: boolean
): Taboo[] {
  return ALL_TABOOS.filter(
    (taboo) => !isQuizTaboo(taboo) || quizEnabled || found.has(taboo.id)
  );
}

export function tabooCollectionOf(
  records: CollectionRecord[],
  quizEnabled: boolean
): TabooCollectionResponse {
  const found = indexById(records);

  const items = visibleTaboos(found, quizEnabled).map((taboo) => {
    const record = found.get(taboo.id);

    return {
      id: taboo.id,
      collectionNumber: taboo.collectionNumber,
      stageId: taboo.stageId,
      discovered: Boolean(record),
      title: record ? taboo.title : null,
      level: record ? taboo.level : null,
      description: record ? taboo.collectionDescription : null,
      discoveredAt: record?.firstAt ?? null,
      triggerCount: record?.count ?? 0,
    };
  });

  return {
    total: items.length,
    discoveredCount: items.filter((item) => item.discovered).length,
    items,
  };
}

export function endingCollectionOf(
  records: CollectionRecord[]
): EndingCollectionResponse {
  const found = indexById(records);

  const items = ALL_ENDINGS.map((ending) => {
    const record = found.get(ending.id);

    return {
      id: ending.id,
      collectionNumber: ending.collectionNumber,
      stageId: ending.stageId,
      type: ending.type,
      unlocked: Boolean(record),
      title: record ? ending.title : null,
      description: record ? ending.collectionDescription : null,
      achievementTitle: record ? (ending.achievementTitle ?? null) : null,
      imagePath: record ? ending.imagePath : null,
      unlockedAt: record?.firstAt ?? null,
      unlockCount: record?.count ?? 0,
    };
  });
    /* 주인공 엔딩 6종 */

  const playerItems = PLAYER_ENDINGS.map((ending) => {
    const record = found.get(ending.id);

    return {
      id: ending.id,
      collectionNumber: ending.collectionNumber,
      type: ending.type,
      unlocked: Boolean(record),
      title: record ? ending.title : null,
      description: record ? ending.description : null,
      achievementTitle: record ? ending.achievementTitle : null,
      imagePath: record ? ending.imagePath : null,
      bgmPath: record ? `/audio/bgm/${ending.bgm}` : null,
      unlockedAt: record?.firstAt ?? null,
      unlockCount: record?.count ?? 0,
    };
  });

      return {
    total: items.length + playerItems.length,

    unlockedCount:
      items.filter((item) => item.unlocked).length +
      playerItems.filter((item) => item.unlocked).length,

    items,
    playerItems,
  };
}