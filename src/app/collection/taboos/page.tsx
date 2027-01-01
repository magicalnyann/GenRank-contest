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
      return "즉시 대화 종료";
    case "quiz":
      return "돌발 퀴즈 디펜스";
    case "penalty": {
      const loss = `설득력 ${penalty.persuasionChange}`;

      return penalty.turnChange === 0
        ? loss
        : `${loss}, 대화 기회 ${penalty.turnChange}`;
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
          역린(逆鱗) : 용의 목에 거꾸로 난 비늘로 누구에게나 건드리면 절대 안 되는 말 하나쯤은 있습니다.
          <br />
          대화 중 밟으면 즉시 벌을 받고 이곳에 기록됩니다.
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
