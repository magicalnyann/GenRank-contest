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
    colors: ["#FFD600", "#FF7200", "#C22200"],
    icon: "soup",
    face: art("1_메인", 474, 0, 480, 425),
    portrait: art("1_메인", 480, 0, 860, 420),
  },
  {
    id: 2,
    og: true,
    title: "바이럴 검거반",
    versus: ["BBQ", "페리카나"],
    colors: ["#FFF200", "#FFAD00", "#E04E00"],
    icon: "drumstick",
    face: art("2_메인", 545, 0, 500, 500, { left: 322 }),
    portrait: art("2_메인", 480, 0, 760, 500),
  },
  {
    id: 3,
    og: true,
    title: "매운맛이 필요해",
    versus: ["엽기떡볶이", "감탄떡볶이"],
    colors: ["#FF8A7A", "#FF1744", "#9C003D"],
    icon: "flame",
    face: art("3_메인", 435, 0, 480, 440),
    portrait: art("3_메인", 440, 0, 540, 420),
  },
  {
    id: 4,
    og: true,
    title: "가방의 품격",
    versus: ["샤넬", "롱샴"],
    colors: ["#FF9BDC", "#FF288C", "#97005F"],
    icon: "handbag",
    face: art("4_메인", 520, 0, 470, 460),
    portrait: art("4_메인", 560, 0, 540, 460),
  },
  {
    id: 5,
    og: true,
    title: "방구석 콘솔 전쟁",
    versus: ["PS5", "Xbox Series X"],
    colors: ["#D94DFF", "#8500E8", "#36008C"],
    icon: "gamepad-2",
    face: art("5_비웃음", 480, 10, 530, 590),
    portrait: art("5_비웃음", 520, 10, 570, 600),
  },
  {
    id: 6,
    og: true,
    title: "사과교 탈퇴 프로젝트",
    versus: ["아이폰", "갤럭시"],
    colors: ["#35DFFF", "#2364FF", "#14268A"],
    icon: "smartphone",
    face: art("6_메인", 480, 0, 500, 430),
    portrait: art("6_메인", 480, 0, 780, 460),
  },
  {
    /* 숨겨진 스테이지는 링크 미리보기를 만들지 않는다. */
    id: 7,
    og: false,
    colors: ["#FFE066", "#DB9A00", "#5A3300"],
    icon: "baseball",
    face: art("7_의심", 392, 100, 520, 540, { right: 612 }),
  },
];

/* 메인 화면의 링크 미리보기 */
export const OG_DEFAULT = {
  id: 0,
  title: "최애뺏기!",
  colors: ["#FFF04D", "#FFB300", "#FF0074"],
};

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
  colors: STAGES[stageId - 1].colors,
}));
