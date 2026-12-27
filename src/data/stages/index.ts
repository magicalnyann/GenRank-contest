import type { Stage } from "@/types/game";

export const stages: Stage[] = [
  /* STAGE 01 - 이 과장 */
  {
    id: 1,
    title: "라면 하나만큼은",
    difficulty: 2,
    description: "그가 진라면을 선택하게 하세요!",
    quote: "라면은 역시 신라면이지. 다른 걸 왜 먹어?",

    currentBrand: "신라면",
    targetBrand: "진라면",

    characterImage: "/images/characters/stage1card.webp",
    chibiImage: "/images/characters/stage01_sd.webp",
    backgroundImage: "/images/backgrounds/stage01.webp",

    themeColor: "#FF8126",

    maxTurns: 18,
    tabooCount: 5,
    endingCount: 3,

    isHidden: false,
    genRank: null,
  },

  /* STAGE 02 - 정 사원 */
  {
    id: 2,
    title: "바이럴 검거반",
    difficulty: 3,
    description: "그가 페리카나를 선택하게 하세요!",
    quote: "ㅋㅋ 그래서 얼마 받고 글 쓰시는 건데요?",

    currentBrand: "BBQ",
    targetBrand: "페리카나",

    characterImage: "/images/characters/stage2card.webp",
    chibiImage: "/images/characters/stage02_sd.webp",
    backgroundImage: "/images/backgrounds/stage02.webp",

    themeColor: "#FFC21A",

    maxTurns: 15,
    tabooCount: 5,
    endingCount: 3,

    isHidden: false,
    genRank: null,
  },

  /* STAGE 03 - 최 대리 */
  {
    id: 3,
    title: "매운맛이 필요해",
    difficulty: 3,
    description: "그녀가 감탄떡볶이를 선택하게 하세요!",
    quote: "스트레스 받을 때는 엽떡만 한 게 없거든요?",

    currentBrand: "엽기떡볶이",
    targetBrand: "감탄떡볶이",

    characterImage: "/images/characters/stage3card.webp",
    chibiImage: "/images/characters/stage03_sd.webp",
    backgroundImage: "/images/backgrounds/stage03.webp",

    themeColor: "#FF4B5C",

    maxTurns: 12,
    tabooCount: 5,
    endingCount: 3,

    isHidden: false,
    genRank: null,
  },

  /* STAGE 04 - 명품 애호가 */
  {
    id: 4,
    title: "가방의 품격",
    difficulty: 4,
    description: "그녀가 롱샴을 선택하게 하세요!",
    quote: "샤넬이 왜 샤넬인지 모르시나 봐요.",

    currentBrand: "샤넬",
    targetBrand: "롱샴",

    characterImage: "/images/characters/stage4card.webp",
    chibiImage: "/images/characters/stage04_sd.webp",
    backgroundImage: "/images/backgrounds/stage04.webp",

    themeColor: "#FF8AC4",

    maxTurns: 10,
    tabooCount: 5,
    endingCount: 3,

    isHidden: false,
    genRank: null,
  },

  /* STAGE 05 - 콘솔 게이머 */
  {
    id: 5,
    title: "방구석 콘솔 전쟁",
    difficulty: 4,
    description: "그녀가 Xbox Series X를 선택하게 하세요!",
    quote: "엑박이요…? 풉.",

    currentBrand: "PS5",
    targetBrand: "Xbox Series X",

    characterImage: "/images/characters/stage5card.webp",
    chibiImage: "/images/characters/stage05_sd.webp",
    backgroundImage: "/images/backgrounds/stage05.webp",

    themeColor: "#2ED47A",

    maxTurns: 7,
    tabooCount: 6,
    endingCount: 3,

    isHidden: false,
    genRank: null,
  },

  /* STAGE 06 - 박 차장 */
  {
    id: 6,
    title: "사과교 탈퇴 프로젝트",
    difficulty: 5,
    description: "그가 갤럭시를 선택하게 하세요!",
    quote: "갤럭시요? 일단 생태계부터 이해하고 오시죠.",

    currentBrand: "아이폰",
    targetBrand: "갤럭시",

    characterImage: "/images/characters/stage6card.webp",
    chibiImage: "/images/characters/stage06_sd.webp",
    backgroundImage: "/images/backgrounds/stage06.webp",

    themeColor: "#4DA6FF",

    maxTurns: 5,
    tabooCount: 5,
    endingCount: 3,

    isHidden: false,
    genRank: null,
  },

  /* HIDDEN STAGE 07 - 김 부장 */
  {
    id: 7,
    title: "부산 사나이의 순정",
    difficulty: 5,
    description: "그가 삼성 라이온즈를 응원하게 하세요!",
    quote: "내 손자도 롯데 팬이다. 무슨 말인지 알겠나?",

    currentBrand: "롯데 자이언츠",
    targetBrand: "삼성 라이온즈",

    characterImage: "/images/characters/stage7card.webp",
    chibiImage: "/images/characters/stage07_sd.webp",
    backgroundImage: "/images/backgrounds/stage07.webp",

    themeColor: "#E8B100",

    maxTurns: 3,
    tabooCount: 5,
    endingCount: 3,

    isHidden: true,
    genRank: null,
  },
];

/* 스테이지 조회 함수 */

export function getStageById(id: number): Stage | undefined {
  return stages.find((stage) => stage.id === id);
}

export const normalStages = stages.filter(
  (stage) => !stage.isHidden
);

export const hiddenStages = stages.filter(
  (stage) => stage.isHidden
);

export const totalStages = stages.length;

export const totalTaboos = stages.reduce(
  (sum, stage) => sum + stage.tabooCount,
  0
);

export const totalEndings = stages.reduce(
  (sum, stage) => sum + stage.endingCount,
  0
);