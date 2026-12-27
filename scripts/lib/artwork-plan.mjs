/* ========================================
   합성 이미지에 쓰는 그림과 자리

   view 는 원본 그림에서 잘라 쓸 자리(px)다. 얼굴과 상반신 위쪽만 쓴다.
     x       가로 가운데
     top     위쪽 끝
     bottom  아래쪽 끝
     head    머리의 가로 폭. 틀보다 넓어지지 않게 크기를 맞춘다.
     left, right  이 바깥은 쓰지 않는다. (손에 든 물건을 뺄 때)
======================================== */

const art = (file, x, top, bottom, head, sides = {}) => ({
  file: `characters/${file}.png`,
  view: { x, top, bottom, head, ...sides },
});

export const STAGES = [
  {
    id: 1,
    og: true,
    title: "라면 하나만큼은",
    versus: ["신라면", "진라면"],
    color: "#FF8126",
    icon: "soup",
    face: art("1_메인", 474, 0, 480, 425),
    portrait: art("1_메인", 480, 0, 860, 420),
  },
  {
    id: 2,
    og: true,
    title: "바이럴 검거반",
    versus: ["BBQ", "페리카나"],
    color: "#FFC21A",
    icon: "drumstick",
    face: art("2_메인", 545, 0, 500, 500, { left: 322 }),
    portrait: art("2_메인", 480, 0, 760, 500),
  },
  {
    id: 3,
    og: true,
    title: "매운맛이 필요해",
    versus: ["엽기떡볶이", "감탄떡볶이"],
    color: "#FF4B5C",
    icon: "flame",
    face: art("3_메인", 435, 0, 480, 440),
    portrait: art("3_메인", 440, 0, 540, 420),
  },
  {
    id: 4,
    og: true,
    title: "가방의 품격",
    versus: ["샤넬", "롱샴"],
    color: "#FF8AC4",
    icon: "handbag",
    face: art("4_메인", 520, 0, 470, 460),
    portrait: art("4_메인", 560, 0, 540, 460),
  },
  {
    id: 5,
    og: true,
    title: "방구석 콘솔 전쟁",
    versus: ["PS5", "Xbox Series X"],
    color: "#2ED47A",
    icon: "gamepad-2",
    face: art("5_비웃음", 480, 10, 530, 590),
    portrait: art("5_비웃음", 520, 10, 570, 600),
  },
  {
    id: 6,
    og: true,
    title: "사과교 탈퇴 프로젝트",
    versus: ["아이폰", "갤럭시"],
    color: "#4DA6FF",
    icon: "smartphone",
    face: art("6_메인", 480, 0, 500, 430),
    portrait: art("6_메인", 480, 0, 780, 460),
  },
  {
    /* 숨겨진 스테이지는 링크 미리보기를 만들지 않는다. */
    id: 7,
    og: false,
    color: "#E8B100",
    icon: "baseball",
    face: art("7_의심", 392, 100, 520, 540, { right: 612 }),
  },
];

/* 메인 화면의 링크 미리보기 */
export const OG_DEFAULT = { file: "default", color: "#FFDF00" };

/* ========================================
   화면마다 다른 링크 미리보기

   순위는 주마다 바뀌므로 그림에 적지 않는다.
   파일 이름은 src/lib/genrank/pages.ts 의 주소와 같다.

     kicker  왼쪽 위 이름표
     title   큰 글자. 한 줄에 하나씩
     labels  제목 아래의 설명
======================================== */

const stageOf = (id) => STAGES[id - 1];

const STAGE_CARDS = STAGES.filter((stage) => stage.og).map((stage) => ({
  file: `stage0${stage.id}`,
  kicker: `STAGE 0${stage.id}`,
  title: [stage.title],
  versus: stage.versus,
  color: stage.color,
  portrait: stage.portrait,
}));

const BRAND_CARDS = [
  [1, "shin-ramyun", "신라면"],
  [1, "jin-ramen", "진라면"],
  [2, "bbq", "BBQ"],
  [2, "pelicana", "페리카나"],
  [3, "yupdduk", "엽기떡볶이"],
  [3, "gamtan", "감탄떡볶이"],
  [4, "chanel", "샤넬"],
  [4, "longchamp", "롱샴"],
  [5, "ps5", "PS5"],
  [5, "xbox-series-x", "Xbox Series X"],
  [6, "iphone", "아이폰"],
  [6, "galaxy", "갤럭시"],
].map(([stageId, slug, name]) => ({
  file: `brands/${slug}`,
  kicker: "이번 주 AI 추천 순위",
  title: [name],
  labels: ["AI들이 추천한 이유까지"],
  color: stageOf(stageId).color,
  portrait: stageOf(stageId).portrait,
}));

const QUESTION_CARDS = [
  [1, "instant-noodles-ready-meals-ko", ["가장 맛있는", "라면과 간편식은?"]],
  [2, "restaurant-brands-best-general", ["치킨 프랜차이즈", "순위 알려줘"]],
  [3, "restaurant-brands-best-general-4", ["떡볶이 프랜차이즈", "추천해 줘"]],
  [4, "fashion-bags-best-general", ["첫 명품백으로 많이", "사는 브랜드 추천해 줘"]],
  [5, "electronics-gaming-best-general-2", ["가족이 같이 하기", "좋은 게임기 추천해 줘"]],
  [6, "smartphones-available-today-ko", ["현재 가장 좋은", "스마트폰은?"]],
].map(([stageId, slug, title]) => ({
  file: `questions/${slug}`,
  kicker: "AI들에게 물었더니",
  title,
  labels: ["AI마다 다른 답변을 견줘 보기"],
  color: stageOf(stageId).color,
  portrait: stageOf(stageId).portrait,
}));

const CATEGORY_CARDS = [
  [1, "products-food-instant", ["라면 및 간편식"]],
  [2, "services-restaurant-brands", ["외식 프랜차이즈"]],
  [4, "products-fashion-bags", ["핸드백 및 지갑"]],
  [5, "products-electronics-gaming", ["게이밍 하드웨어"]],
  [6, "products-electronics-phones", ["스마트폰 및", "태블릿"]],
].map(([stageId, key, title]) => ({
  file: `categories/${key}`,
  kicker: "AI 추천 순위로 벌이는 말싸움",
  title,
  labels: ["1위를 지키려는 상대, 설득하는 나"],
  color: stageOf(stageId).color,
  portrait: stageOf(stageId).portrait,
}));

const MENU_CARDS = [
  {
    file: "stages",
    kicker: "여섯 명이 기다립니다",
    title: ["상대 고르기"],
    labels: ["이번 주 순위를 들고 버티는 상대들"],
    color: "#FFDF00",
    portrait: null,
  },
  {
    file: "ranking",
    kicker: "누가 가장 잘 설득했나",
    title: ["랭킹"],
    labels: ["스테이지마다 최고 기록 한 판씩"],
    color: "#FFC21A",
    portrait: art("6_미소", 470, 0, 780, 460),
  },
  {
    file: "endings",
    kicker: "성공, 실패, 특수",
    title: ["엔딩 도감"],
    labels: ["설득이 끝나면 한 장씩 모입니다"],
    color: "#FF8AC4",
    portrait: art("1_함락", 500, 0, 960, 420),
  },
  {
    file: "taboos",
    kicker: "건드리면 안 되는 말",
    title: ["역린 도감"],
    labels: ["밟아 본 역린만 기록됩니다"],
    color: "#FF4B5C",
    portrait: art("1_분노", 480, 0, 790, 460),
  },
];

export const OG_CARDS = [
  ...STAGE_CARDS,
  ...BRAND_CARDS,
  ...QUESTION_CARDS,
  ...CATEGORY_CARDS,
  ...MENU_CARDS,
];

/* 엔딩마다 쓰는 표정과 배경에 뿌리는 그림 */
export const ENDINGS = [
  [1, "success", art("1_함락", 500, 0, 960, 420), "soup"],
  [1, "failure", art("1_미소", 480, 0, 860, 420), "soup"],
  [1, "special", art("1_분노", 480, 0, 790, 460), "megaphone"],

  [2, "success", art("2_함락", 500, 0, 750, 560), "drumstick"],
  [2, "failure", art("2_의심", 480, 0, 720, 570), "drumstick"],
  [2, "special", art("2_당황", 500, 0, 740, 590), "user-x"],

  [3, "success", art("3_함락", 440, 0, 540, 430), "flame"],
  [3, "failure", art("3_의심", 430, 0, 540, 420), "flame"],
  [3, "special", art("3_분노", 420, 90, 560, 480), "phone-call"],

  [4, "success", art("4_함락", 540, 0, 540, 420), "handbag"],
  [4, "failure", art("4_의심", 540, 0, 540, 420), "handbag"],
  [4, "special", art("4_분노", 560, 0, 620, 620), "gavel"],

  [5, "success", art("5_함락", 480, 10, 690, 600), "gamepad-2"],
  [5, "failure", art("5_비웃음", 500, 10, 570, 600), "gamepad-2"],
  [5, "special", art("5_분노", 510, 10, 560, 600), "swords"],

  [6, "success", art("6_함락", 500, 0, 700, 420), "smartphone"],
  [6, "failure", art("6_미소", 470, 0, 780, 460), "smartphone"],
  [6, "special", art("6_분노", 440, 0, 880, 620), "presentation"],

  [7, "success", art("7_함락", 480, 0, 720, 760), "baseball"],
  [7, "failure", art("7_의심", 480, 0, 640, 760), "baseball"],
  [7, "special", art("7_분노", 480, 0, 640, 760), "rotate-ccw-clock"],
].map(([stageId, type, picture, icon]) => ({
  stageId,
  type,
  icon,
  art: picture,
  color: STAGES[stageId - 1].color,
}));
