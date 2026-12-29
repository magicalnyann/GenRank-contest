/* ========================================
   최애뺏기! - 사회생활 성적표

   역린 도감 아래에 붙는 업적이다. 화면에서 바로 계산하고 따로 저장하지 않는다.
   마지막 업적은 업적 엔딩(player_beastED)의 조건과 같다.
======================================== */

export interface SocialAchievement {
  id: string;
  title: string;

  /* 발견한 역린의 종류 수로 세는지, 밟은 횟수를 모두 더해 세는지 */
  counts: "discovered" | "triggered";

  target: number;
  description: string;
}

export const SOCIAL_ACHIEVEMENTS: SocialAchievement[] = [
  {
    id: "SOCIAL_01",
    title: "눈치 좀 챙겨!",
    counts: "discovered",
    target: 10,
    description: "역린 10종 발견",
  },
  {
    id: "SOCIAL_02",
    title: "인간관계 파괴자",
    counts: "discovered",
    target: 20,
    description: "역린 20종 발견",
  },
  {
    id: "SOCIAL_03",
    title: "지뢰밭의 파수꾼",
    counts: "discovered",
    target: 30,
    description: "역린 30종 발견",
  },
  {
    id: "SOCIAL_04",
    title: "사회생활 불가능",
    counts: "discovered",
    target: 37,
    description: "역린 37종 발견",
  },
  {
    id: "SOCIAL_05",
    title: "인간실격 짐승합격!",
    counts: "triggered",
    target: 100,
    description: "같은 역린을 다시 밟은 것까지 모두 100번",
  },
];
