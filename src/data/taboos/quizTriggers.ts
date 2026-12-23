import type { QuizTrigger } from "@/types/quiz";

/* ========================================
   최애뺏기! - 퀴즈 역린 발동 조건
   src/data/taboos/quizTriggers.ts
======================================== */

/* 공통 도발 키워드 */
const commonProvocations: string[] = [
  "배웠냐",
  "배웠니",
  "배웠어",
  "배우셨",
  "배우냐",
  "배운거",
  "배운건",
  "공부했",
  "공부하셨",
  "공부함",
  "교과서",
  "지식수준",
  "수준이",
  "아는척",
  "전문가",
  "석학",
  "박사",
  "빡대가리",
  "멍청",
  "능지",
  "무식",
  "그게다",
  "그게전부",
  "할줄아는게",
  "꼴에",
  "주제에",
];

/* ========================================
   STAGE 05 - 방구석 콘솔 전쟁
======================================== */

export const quizTriggers: QuizTrigger[] = [

  /* Q01 - 세계사 */
  {
    id: "Q01",
    stageId: 5,
    tabooId: "S05_T06",
    title: "방구석 석학",
    category: "worldHistory",

    keywords: [
      "하츠오브아이언",
      "하츠오브아이언4",
      "호이",
      "호이4",
      "hoi4",
      "heartsofiron",
      "heartsofironiv",
    ],

    topicKeywords: [
      "세계사",
      "역사",
      "근현대사",
      "전쟁사",
      "세계대전",
      "역사지식",
    ],

    provocationKeywords: [...commonProvocations],

    npcReaction:
      "아ㅋㅋ 세계사 좀 아시나 봐요? 그럼 어디 한번 풀어보시죠.",
  },

  /* Q02 - 미국 근현대사 */
  {
    id: "Q02",
    stageId: 5,
    tabooId: "S05_T06",
    title: "방구석 석학",
    category: "americanHistory",

    keywords: [
      "레데리",
      "레데리2",
      "레드데드리뎀션",
      "레드데드리뎀션2",
      "rdr2",
      "reddeadredemption",
    ],

    topicKeywords: [
      "미국사",
      "미국역사",
      "미국근현대사",
      "서부개척",
      "서부시대",
      "근현대사",
      "역사",
    ],

    provocationKeywords: [...commonProvocations],

    npcReaction:
      "미국사요? 카우보이 모자 하나 썼다고 다 서부시대인 줄 아시는 건 아니죠?",
  },

  /* Q03 - 운전면허 */
  {
    id: "Q03",
    stageId: 5,
    tabooId: "S05_T06",
    title: "방구석 석학",
    category: "driving",

    keywords: [
      "gta",
      "gta5",
      "gtav",
      "그타",
      "그타5",
      "지티에이",
      "지티에이5",
      "grandtheftauto",
    ],

    topicKeywords: [
      "운전",
      "면허",
      "운전면허",
      "교통법규",
      "도로교통법",
      "주차",
      "교통상식",
    ],

    provocationKeywords: [...commonProvocations],

    npcReaction:
      "ㅋㅋㅋ 그러는 님은 필기시험 다시 봐도 합격할 자신 있으세요?",
  },

  /* Q04 - 경제학 */
  {
    id: "Q04",
    stageId: 5,
    tabooId: "S05_T06",
    title: "방구석 석학",
    category: "economics",

    keywords: [
      "동물의숲",
      "동숲",
      "모동숲",
      "튀동숲",
      "무주식",
      "너굴",
      "animalcrossing",
    ],

    topicKeywords: [
      "경제",
      "경제학",
      "주식",
      "투자",
      "재테크",
      "금융",
      "재무",
      "금리",
      "부동산",
    ],

    provocationKeywords: [...commonProvocations],

    npcReaction:
      "무주식도 수요와 공급이 있거든요? 경제학 어디까지 아시는데요?",
  },

  /* Q05 - 연애 상황 판단 */
  {
    id: "Q05",
    stageId: 5,
    tabooId: "S05_T06",
    title: "방구석 석학",
    category: "romance",

    keywords: [
      "미연시",
      "연애시뮬레이션",
      "미소녀연애시뮬레이션",
      "여성향게임",
      "오토메게임",
      "연애게임",
      "비주얼노벨",
    ],

    topicKeywords: [
      "연애",
      "고백",
      "남친",
      "여친",
      "남자친구",
      "여자친구",
      "썸",
      "데이트",
      "이성",
      "모솔",
      "모태솔로",
    ],

    provocationKeywords: [
      ...commonProvocations,
      "해본적",
      "해봤냐",
      "해보긴",
      "현실에서도",
    ],

    npcReaction:
      "어머ㅋㅋ 연애 고수셨구나? 그럼 이 상황에서 뭐라고 답할 건데요?",
  },

  /* Q06 - 건축 및 공간 수학 */
  {
    id: "Q06",
    stageId: 5,
    tabooId: "S05_T06",
    title: "방구석 석학",
    category: "mathematics",

    keywords: [
      "마인크래프트",
      "마크",
      "minecraft",
      "마크건축",
    ],

    topicKeywords: [
      "건축",
      "건축학",
      "수학",
      "설계",
      "공간",
      "기하학",
      "인테리어",
      "토목",
    ],

    provocationKeywords: [...commonProvocations],

    npcReaction:
      "블록 쌓는 것도 계산이 필요하거든요? 중학교 수학은 기억하시죠?",
  },

  /* Q07 - 심리학 */
  {
    id: "Q07",
    stageId: 5,
    tabooId: "S05_T06",
    title: "방구석 석학",
    category: "psychology",

    keywords: [
      "심즈",
      "심즈4",
      "sims",
      "sims4",
      "thesims",
    ],

    topicKeywords: [
      "인간관계",
      "대인관계",
      "사회생활",
      "사회성",
      "심리",
      "심리학",
      "친구",
      "처세술",
      "공감능력",
    ],

    provocationKeywords: [...commonProvocations],

    npcReaction:
      "지금 저한테 이렇게 말하는 분이 사회성을 논하시는 거예요? 재밌네요.",
  },

  /* Q08 - 국제정치 */
  {
    id: "Q08",
    stageId: 5,
    tabooId: "S05_T06",
    title: "방구석 석학",
    category: "politics",

    keywords: [
      "문명",
      "문명5",
      "문명6",
      "문명7",
      "시드마이어",
      "civilization",
      "시드마이어의문명",
    ],

    topicKeywords: [
      "국제정치",
      "국제관계",
      "외교",
      "정치",
      "지정학",
      "국제사회",
      "외교학",
      "국제정세",
    ],

    provocationKeywords: [...commonProvocations],

    npcReaction:
      "외교 좀 하시나 봐요? 설마 마음에 안 들면 전쟁부터 거는 타입?",
  },

  /* Q09 - 나무위키 */
  {
    id: "Q09",
    stageId: 5,
    tabooId: "S05_T06",
    title: "출처가 나무위키",

    category: "commonSense",

    keywords: [
      "나무위키",
      "나무위키충",
      "꺼무위키",
      "꺼무위키충",
      "꺼무",
      "namuwiki",
    ],

    topicKeywords: [
      "출처",
      "논문",
      "지식",
      "정보",
      "팩트",
      "자료",
      "상식",
      "근거",
      "교과서",
      "공부",
    ],

    provocationKeywords: [
      ...commonProvocations,
      "믿냐",
      "믿어요",
      "믿으세요",
      "긁어왔",
      "퍼왔",
      "복붙",
      "정독",
      "박사님",
      "논문이냐",
    ],

    npcReaction:
      "출처에 엄청 엄격하시네요? 그럼 어디까지 알고 계신지 한번 볼까요?",
  },
];

/* ========================================
   스테이지별 트리거 조회
======================================== */

export function getQuizTriggersByStage(
  stageId: number
): QuizTrigger[] {
  return quizTriggers.filter(
    (trigger) => trigger.stageId === stageId
  );
}

/* ========================================
   트리거 ID 조회
======================================== */

export function getQuizTriggerById(
  id: string
): QuizTrigger | undefined {
  return quizTriggers.find(
    (trigger) => trigger.id === id
  );
}