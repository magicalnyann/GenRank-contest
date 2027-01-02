import { Crown, Gem, Medal, type LucideIcon } from "lucide-react";

import { NewTag } from "@/components/common/Tags";
import {
  SOCIAL_ACHIEVEMENTS,
  type SocialAchievement,
} from "@/data/achievements";

/* ========================================
   최애뺏기! - 사회생활 성적표

   역린을 얼마나 밟았는지로 매기는 업적이다.
======================================== */

/* 목록의 순서대로 쓰는 그림과 색. 이루기 전에는 회색이다. */
const BADGES: Array<{ icon: LucideIcon; color: string }> = [
  { icon: Medal, color: "#FF9955" },
  { icon: Medal, color: "#D5D9ED" },
  { icon: Medal, color: "#FFD600" },
  { icon: Gem, color: "#00E5FF" },
  { icon: Crown, color: "#FF4081" },
];

export default function SocialReport({
  counts,
}: {
  /* 발견한 역린의 수와 역린을 밟은 횟수. 내 기록을 받기 전에는 null 이다. */
  counts: Record<SocialAchievement["counts"], number> | null;
}) {
  const rows = SOCIAL_ACHIEVEMENTS.map((achievement, index) => {
    const count = Math.min(
      counts?.[achievement.counts] ?? 0,
      achievement.target
    );

    return {
      ...achievement,
      ...BADGES[index]!,
      count,
      isDone: count >= achievement.target,
    };
  });

  return (
    <section className="mt-10">
      <h2 className="flex items-baseline justify-between gap-3 px-1 text-xl font-black">
        사회생활 성적표
        <span className="shrink-0 text-base tabular-nums">
          {counts ? rows.filter((row) => row.isDone).length : "?"}/{rows.length}
        </span>
      </h2>

      <ul className="mt-2 divide-y-[3px] divide-game-black overflow-hidden rounded-2xl border-4 border-game-black bg-white">
        {rows.map(({ id, title, description, icon: Icon, ...row }) => (
          <li key={id} className="flex items-center gap-3 p-3">
            <span
              aria-hidden="true"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-[3px] border-game-black text-game-black"
              style={{ backgroundColor: row.isDone ? row.color : "#E5E1EC" }}
            >
              <Icon size={30} strokeWidth={2.5} />
            </span>

            <div className="min-w-0 flex-1">
              <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-black leading-tight">
                {title}
                {row.isDone && <NewTag>달성</NewTag>}
              </h3>

              <p className="mt-0.5 text-sm font-bold leading-snug">
                {description}
              </p>

              <div className="mt-1.5 flex items-center gap-2">
                <div
                  aria-hidden="true"
                  className="h-4 min-w-0 flex-1 overflow-hidden rounded-md border-[3px] border-game-black bg-[#E5E1EC]"
                >
                  <div
                    className="h-full origin-left transition-transform duration-500 ease-out"
                    style={{
                      backgroundColor: row.color,
                      transform: `scaleX(${row.count / row.target})`,
                    }}
                  />
                </div>

                <span className="w-16 shrink-0 text-right text-sm font-black tabular-nums">
                  {counts ? row.count : "?"}/{row.target}
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
