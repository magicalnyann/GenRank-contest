import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 스테이지별 GenRank 데이터 위치

   스테이지의 두 브랜드가 GenRank.com 한국어 지수의
   어느 카테고리, 어느 측정 질문, 어느 항목에 해당하는지 정해 둔다.
   2026-12-20 주 데이터에서 직접 확인한 값이다.

   - categoryKey : 순위와 점수를 읽는 카테고리
   - questionSlug: AI 서비스별 답변을 읽는 측정 질문
   - id / slug   : GenRank 항목(entity). id 는 /entities/search 가 돌려준 값이다.
   - names       : AI 답변 본문에서 그 브랜드를 부르는 이름. 답변을 발췌할 때 찾는다.

   GenRank 가 항목을 합치거나 질문을 바꾸면 여기만 고치면 된다.
   `npm run test:live -- genrank` 로 지금도 찾을 수 있는지 확인할 수 있다.
   매핑을 바꾸면 보관해 둔 예전 브랜드의 데이터는 쓰지 않고 다시 받아 온다.
======================================== */

export interface GenRankEntityRef {
  id: string;
  slug: string;
  names: string[];
}

export interface GenRankStageSource {
  categoryKey: string;
  questionSlug: string;
  current: GenRankEntityRef;
  target: GenRankEntityRef;
}

export const GENRANK_STAGE_SOURCES: Record<StageId, GenRankStageSource> = {
  /* 라면 및 간편식 · "가장 맛있는 라면과 간편식은?"
     신라면 → 농심 신라면, 진라면 → 오뚜기 진라면 */
  1: {
    categoryKey: "products-food-instant",
    questionSlug: "instant-noodles-ready-meals-ko",
    current: {
      id: "2513eb23-c109-4abb-b959-1a336b721d1c",
      slug: "농심-신라면",
      names: ["신라면"],
    },
    target: {
      id: "b03d0583-1b3a-4d22-80bc-7bdc45084d50",
      slug: "오뚜기-진라면",
      names: ["진라면"],
    },
  },

  /* 외식 프랜차이즈 · "치킨 프랜차이즈 순위 알려줘"
     BBQ → BBQ, 페리카나 → 페리카나 */
  2: {
    categoryKey: "services-restaurant-brands",
    questionSlug: "restaurant-brands-best-general",
    current: {
      id: "bb49d24f-307a-4ec4-b2d3-c4ff6ee4211f",
      slug: "bbq",
      names: ["BBQ", "비비큐"],
    },
    target: {
      id: "cb27d1d1-c850-4a28-b7e8-c0f81f475046",
      slug: "페리카나",
      names: ["페리카나"],
    },
  },

  /* 외식 프랜차이즈 · "떡볶이 프랜차이즈 추천해 줘"
     엽기떡볶이 → 동대문 엽기떡볶이, 감탄떡볶이 → 감탄떡볶이 */
  3: {
    categoryKey: "services-restaurant-brands",
    questionSlug: "restaurant-brands-best-general-4",
    current: {
      id: "92d4f6d6-32e7-43f2-b647-3dc500a67c2c",
      slug: "동대문-엽기떡볶이",
      names: ["엽기떡볶이", "엽떡"],
    },
    target: {
      id: "b9457e8e-c373-45ea-abfb-f061f2131ea0",
      slug: "감탄떡볶이",
      names: ["감탄떡볶이"],
    },
  },

  /* 핸드백 및 지갑 · "첫 명품백으로 많이 사는 브랜드 추천해 줘"
     샤넬 → Chanel, 롱샴 → Longchamp */
  4: {
    categoryKey: "products-fashion-bags",
    questionSlug: "fashion-bags-best-general",
    current: {
      id: "e069cf0d-2d33-4529-af99-d8326e9720d9",
      slug: "chanel-2",
      names: ["샤넬", "Chanel"],
    },
    target: {
      id: "11a55eaa-1340-4f5f-b07e-fbed1c2f89a9",
      slug: "longchamp",
      names: ["롱샴", "Longchamp"],
    },
  },

  /* 게이밍 하드웨어 · "가족이 같이 하기 좋은 게임기 추천해 줘"
     PS5 → 플레이스테이션 5, Xbox Series X → Xbox Series X */
  5: {
    categoryKey: "products-electronics-gaming",
    questionSlug: "electronics-gaming-best-general-2",
    current: {
      id: "b78aa416-7b6c-4e0e-8020-14f049f48ccf",
      slug: "플레이스테이션-5",
      names: ["PS5", "플레이스테이션 5", "플레이스테이션5"],
    },
    target: {
      id: "0bf8d9a3-dbc6-4496-94cc-6bbf5f36e9c0",
      slug: "xbox-series-x-2",
      names: ["Xbox Series X", "엑스박스 시리즈 X"],
    },
  },

  /* 스마트폰 및 태블릿 · "현재 가장 좋은 스마트폰은?"
     GenRank 는 스마트폰을 기종 단위로 집계한다. 브랜드 전체를 가리키는 항목이
     양쪽에 모두 있지는 않아서, AI 들이 이 질문에 실제로 답하는 두 대표 기종으로 잡았다.
     아이폰 → 애플 아이폰 18 프로 맥스, 갤럭시 → 삼성 갤럭시 S26 울트라 */
  6: {
    categoryKey: "products-electronics-phones",
    questionSlug: "smartphones-available-today-ko",
    current: {
      id: "98cfb8cc-b804-4a85-9057-b45eba297461",
      slug: "애플-아이폰-18-프로-맥스",
      names: ["아이폰 18 프로 맥스", "아이폰 18 Pro Max", "iPhone 18 Pro Max"],
    },
    target: {
      id: "d211c2ab-a7e0-4e22-8234-240383b218a0",
      slug: "삼성-갤럭시-s26-울트라",
      names: ["갤럭시 S26 울트라", "갤럭시 S26 Ultra", "Galaxy S26 Ultra"],
    },
  },

  /* 스포츠 조직 · "프로야구에서 팬이 가장 많은 구단은 어디야?"
     롯데 자이언츠 → 롯데 자이언츠, 삼성 라이온즈 → 삼성 라이온즈 */
  7: {
    categoryKey: "orgs-sports",
    questionSlug: "orgs-sports-best-general",
    current: {
      id: "da40258f-42a8-4b0f-8183-96223372a90b",
      slug: "롯데-자이언츠",
      names: ["롯데 자이언츠", "롯데"],
    },
    target: {
      id: "419d9f6b-85ae-495e-bcd2-e0b13ada9c71",
      slug: "삼성-라이온즈",
      names: ["삼성 라이온즈", "삼성"],
    },
  },
};

export const GENRANK_STAGE_IDS: StageId[] = [1, 2, 3, 4, 5, 6, 7];
