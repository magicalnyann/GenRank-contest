import type { Metadata } from "next";

import CollectionPage from "@/components/collection/CollectionPage";
import TabooCollection from "@/components/collection/TabooCollection";
import { TabooLevelTag } from "@/components/common/Tags";
import { countOf } from "@/lib/korean";
import { ogImage } from "@/lib/ogImage";
import { ALL_TABOOS } from "@/lib/server/characters";
import { tabooCollectionOf } from "@/lib/server/collections";
import { isQuizEnabled } from "@/lib/server/config";

import type { Taboo, TabooLevel } from "@/types/taboo";

/* ========================================
   최애뺏기! - 역린 도감
   src/app/collection/taboos/page.tsx
======================================== */

const TITLE = "역린 도감";

const DESCRIPTION =
  "최애뺏기!에서 건드리면 안 되는 말, 역린을 모아 봅니다. 등급마다 설득력이 얼마나 깎이는지도 볼 수 있습니다.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/collection/taboos" },
  openGraph: ogImage({
    path: "/collection/taboos",
    file: "taboos",
    title: TITLE,
  }),
};

const LEVELS: TabooLevel[] = [
  "normal",
  "danger",
  "critical",
  "instant",
  "special",
];

/* 등급이 같은 역린은 벌도 같다. */
function penaltyText({ eventType, penalty }: Taboo): string {
  switch (eventType) {
    case "specialEnding":
    case "gameOver":
      return "그 자리에서 대화가 끝남";
    case "quiz":
      return "퀴즈로 맞서야 함";
    case "penalty": {
      const loss = `설득력 ${penalty.persuasionChange}`;

      return penalty.turnChange === 0
        ? loss
        : `${loss}, 대화 ${countOf(-penalty.turnChange, "번")}을 잃음`;
    }
  }
}

export default function TabooCollectionPage() {
  /* 아무것도 밟지 않은 도감. 내 기록은 화면이 열린 뒤에 받는다. */
  const initial = tabooCollectionOf([], isQuizEnabled());
  const shown = new Set(initial.items.map((item) => item.id));

  const rules = LEVELS.flatMap((level) => {
    const taboo = ALL_TABOOS.find(
      (item) => item.level === level && shown.has(item.id)
    );

    return taboo ? [{ level, text: penaltyText(taboo) }] : [];
  });

  return (
    <CollectionPage
      title={TITLE}
      path="/collection/taboos"
      color="#FF6B78"
      intro={
        <>
          <p>
            상대마다 건드리면 안 되는 말이 있습니다. 대화하다 밟으면 벌을 받고
            여기에 남습니다.
          </p>

          <ul className="mt-3 space-y-1.5">
            {rules.map(({ level, text }) => (
              <li key={level} className="flex items-center gap-2">
                <TabooLevelTag level={level} />
                {text}
              </li>
            ))}
          </ul>
        </>
      }
    >
      <TabooCollection initial={initial} />
    </CollectionPage>
  );
}
