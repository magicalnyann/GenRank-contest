// src/data/quizzes/americanHistory.ts
// Q02 미국사 문제은행. 서버에서만 가져오고 정답과 해설은 제출 후 공개합니다.
// AH020의 배경 연도 참고 https://store.rockstargames.com/ko/game/buy-red-dead-redemption-2
import type { QuizQuestion } from "@/types/quiz";

export type AmericanHistoryQuestion = QuizQuestion & {
  isBoss: boolean;
};

export const americanHistoryQuestions: AmericanHistoryQuestion[] = [
  {
    "id": "AH001",
    "category": "americanHistory",
    "difficulty": "easy",
    "isBoss": false,
    "question": "미국의 초대 대통령은 누구일까?",
    "options": [
      "토머스 제퍼슨",
      "조지 워싱턴",
      "존 애덤스",
      "벤저민 프랭클린"
    ],
    "correctAnswer": 2,
    "explanation": "워싱턴은 독립전쟁 때 대륙군을 지휘했고, 1789년 초대 대통령에 취임했다.",
    "sourceUrl": "https://www.mountvernon.org/george-washington/the-first-president"
  },
  {
    "id": "AH002",
    "category": "americanHistory",
    "difficulty": "easy",
    "isBoss": false,
    "question": "포카혼타스에 대한 설명 중 역사 기록과 일치하는 것은?",
    "options": [
      "19세기 서부 개척자였다",
      "영국에서 태어난 왕녀였다",
      "20세기 애니메이션의 창작 인물이다",
      "17세기 버지니아에 살았던 실존 인물이다"
    ],
    "correctAnswer": 4,
    "explanation": "포카혼타스는 포와탄의 딸로 제임스타운 식민지 초기 기록에 등장한다.",
    "sourceUrl": "https://irma.nps.gov/DataStore/FileSource/Get/2204378?filename=NPS_2006-Captain_John_Smith%2C_Chesapeake_National_Historic_Trail_Feasibility_Study_and_Environmental_Assessment.pdf#page=158"
  },
  {
    "id": "AH003",
    "category": "americanHistory",
    "difficulty": "easy",
    "isBoss": false,
    "question": "미국이 독립기념일로 기념하는 독립선언문 채택일은?",
    "options": [
      "1776년 7월 4일",
      "1776년 7월 2일",
      "1783년 9월 3일",
      "1787년 9월 17일"
    ],
    "correctAnswer": 1,
    "explanation": "대륙회의가 독립선언문을 채택한 날이 7월 4일이다. 독립 결의안 표결은 이틀 전이었다.",
    "sourceUrl": "https://www.archives.gov/milestone-documents/declaration-of-independence"
  },
  {
    "id": "AH004",
    "category": "americanHistory",
    "difficulty": "easy",
    "isBoss": false,
    "question": "1861년 남북전쟁이 발발했을 때 북부 연방의 대통령은?",
    "options": [
      "제퍼슨 데이비스",
      "율리시스 그랜트",
      "에이브러햄 링컨",
      "앤드루 존슨"
    ],
    "correctAnswer": 3,
    "explanation": "링컨이 북부 연방의 대통령이었다. 데이비스는 남부연합을 이끌었다.",
    "sourceUrl": "https://www.nps.gov/civilwar/facts.htm"
  },
  {
    "id": "AH005",
    "category": "americanHistory",
    "difficulty": "easy",
    "isBoss": false,
    "question": "뉴욕의 자유의 여신상을 미국에 선물한 국민은 어느 나라 사람들일까?",
    "options": [
      "네덜란드",
      "프랑스",
      "영국",
      "스페인"
    ],
    "correctAnswer": 2,
    "explanation": "프랑스 국민이 조각상을 선물했고 미국 측이 받침대 건설을 맡았다.",
    "sourceUrl": "https://www.nps.gov/places/000/liberty-island.htm"
  },
  {
    "id": "AH006",
    "category": "americanHistory",
    "difficulty": "normal",
    "isBoss": false,
    "question": "1614년 제임스타운에서 포카혼타스와 결혼한 영국인은?",
    "options": [
      "존 롤프",
      "존 스미스",
      "존 윈스럽",
      "존 화이트"
    ],
    "correctAnswer": 1,
    "explanation": "1614년 4월 결혼식의 신랑은 존 롤프였다. 영화에서 익숙한 존 스미스와 구분하자.",
    "sourceUrl": "https://historicjamestowne.org/archaeology/map-of-discoveries/1608-church/"
  },
  {
    "id": "AH007",
    "category": "americanHistory",
    "difficulty": "normal",
    "isBoss": false,
    "question": "캘리포니아 골드러시의 불씨가 된 서터의 제재소 금 발견은 몇 년이었나?",
    "options": [
      "1846년",
      "1849년",
      "1851년",
      "1848년"
    ],
    "correctAnswer": 4,
    "explanation": "제임스 마셜이 금을 발견한 날은 1848년 1월 24일이다. ‘포티나이너’는 이듬해 몰려온 사람들을 가리킨다.",
    "sourceUrl": "https://parks.ca.gov/?page_id=1081"
  },
  {
    "id": "AH008",
    "category": "americanHistory",
    "difficulty": "normal",
    "isBoss": false,
    "question": "1867년 미국이 알래스카를 매입한 금액은 당시 화폐로 얼마였나?",
    "options": [
      "150만 달러",
      "1500만 달러",
      "720만 달러",
      "7200만 달러"
    ],
    "correctAnswer": 3,
    "explanation": "러시아 제국에 지급한 금액은 720만 달러다. 1500만 달러는 루이지애나 매입 가격이다.",
    "sourceUrl": "https://history.state.gov/milestones/1866-1898/alaska-purchase"
  },
  {
    "id": "AH009",
    "category": "americanHistory",
    "difficulty": "normal",
    "isBoss": false,
    "question": "진주만 공습 다음 날 의회에 대일 선전포고를 요청한 대통령은?",
    "options": [
      "해리 트루먼",
      "시어도어 루스벨트",
      "드와이트 아이젠하워",
      "프랭클린 D. 루스벨트"
    ],
    "correctAnswer": 4,
    "explanation": "1941년 12월 8일 프랭클린 D. 루스벨트가 의회에서 연설했다. 트루먼은 1945년에 대통령직을 승계했다.",
    "sourceUrl": "https://www.archives.gov/milestone-documents/joint-address-to-congress-declaration-of-war-against-japan"
  },
  {
    "id": "AH010",
    "category": "americanHistory",
    "difficulty": "normal",
    "isBoss": false,
    "question": "대공황에 대응해 프랭클린 D. 루스벨트가 추진한 정책 묶음은?",
    "options": [
      "페어딜",
      "뉴딜",
      "뉴 프런티어",
      "위대한 사회"
    ],
    "correctAnswer": 2,
    "explanation": "루스벨트는 1932년 대선 후보 수락 연설에서 뉴딜을 약속했다. 페어딜은 트루먼의 정책이다.",
    "sourceUrl": "https://www.fdrlibrary.org/document-july"
  },
  {
    "id": "AH011",
    "category": "americanHistory",
    "difficulty": "hard",
    "isBoss": false,
    "question": "1881년 뉴멕시코에서 빌리 더 키드를 사살한 보안관은?",
    "options": [
      "와이어트 어프",
      "와일드 빌 히콕",
      "팻 개럿",
      "배트 매스터슨"
    ],
    "correctAnswer": 3,
    "explanation": "링컨 카운티 감옥을 탈출한 빌리 더 키드는 그해 7월 14일 팻 개럿에게 사살됐다.",
    "sourceUrl": "https://www.loc.gov/item/today-in-history/april-28/"
  },
  {
    "id": "AH012",
    "category": "americanHistory",
    "difficulty": "hard",
    "isBoss": false,
    "question": "시카고 갱단의 알 카포네에게 징역 11년이 선고된 직접적인 죄목은?",
    "options": [
      "소득세 포탈",
      "주류 밀수",
      "살인 교사",
      "은행 강도"
    ],
    "correctAnswer": 1,
    "explanation": "밀주 사업으로 악명 높았지만 징역 11년을 이끌어 낸 건 소득세 포탈 사건이었다.",
    "sourceUrl": "https://vault.fbi.gov/Al%20Capone/Al%20Capone%20Part%2028/#page=62"
  },
  {
    "id": "AH013",
    "category": "americanHistory",
    "difficulty": "hard",
    "isBoss": false,
    "question": "1861년 남부연합이 리치먼드로 수도를 옮기기 전 첫 수도는?",
    "options": [
      "찰스턴",
      "애틀랜타",
      "뉴올리언스",
      "몽고메리"
    ],
    "correctAnswer": 4,
    "explanation": "첫 수도는 앨라배마주 몽고메리였다. 같은 해 버지니아주 리치먼드로 옮겼다.",
    "sourceUrl": "https://irma.nps.gov/DataStore/DownloadFile/714341#page=16"
  },
  {
    "id": "AH014",
    "category": "americanHistory",
    "difficulty": "hard",
    "isBoss": false,
    "question": "맨해튼 계획에서 로스앨러모스 연구소장 오펜하이머와 함께 일한 군 총책임자는?",
    "options": [
      "조지 마셜",
      "더글러스 맥아더",
      "레슬리 그로브스",
      "체스터 니미츠"
    ],
    "correctAnswer": 3,
    "explanation": "미 육군의 그로브스가 사업을 총괄했고 오펜하이머는 로스앨러모스 연구소를 지휘했다.",
    "sourceUrl": "https://www.energy.gov/sites/default/files/Manhattan_Project_2010.pdf#page=120"
  },
  {
    "id": "AH015",
    "category": "americanHistory",
    "difficulty": "hard",
    "isBoss": false,
    "question": "미국 대통령 중 암살로 사망한 순서가 첫 번째와 두 번째인 조합은?",
    "options": [
      "링컨 → 가필드",
      "링컨 → 매킨리",
      "가필드 → 링컨",
      "매킨리 → 케네디"
    ],
    "correctAnswer": 1,
    "explanation": "링컨은 1865년, 가필드는 1881년에 사망했다. 매킨리와 케네디는 그 이후다.",
    "sourceUrl": "https://www.senate.gov/pagelayout/history/three_column_table/MemorialFuneralServicesCapitolRotunda.htm"
  },
  {
    "id": "AH016",
    "category": "americanHistory",
    "difficulty": "hard",
    "isBoss": true,
    "question": "포카혼타스가 기독교 세례를 받으며 얻은 이름은?",
    "options": [
      "엘리자베스",
      "레베카",
      "캐서린",
      "메리"
    ],
    "correctAnswer": 2,
    "explanation": "세례명은 레베카였다. 영국인과 결혼한 뒤의 이름은 레베카 롤프였다.",
    "sourceUrl": "https://irma.nps.gov/DataStore/FileSource/Get/2204378?filename=NPS_2006-Captain_John_Smith%2C_Chesapeake_National_Historic_Trail_Feasibility_Study_and_Environmental_Assessment.pdf#page=158"
  },
  {
    "id": "AH017",
    "category": "americanHistory",
    "difficulty": "hard",
    "isBoss": true,
    "question": "미국의 전국적 금주제를 도입한 수정헌법과 폐지한 수정헌법은 순서대로 몇 조인가?",
    "options": [
      "제17조 → 제20조",
      "제18조 → 제20조",
      "제19조 → 제21조",
      "제18조 → 제21조"
    ],
    "correctAnswer": 4,
    "explanation": "제18조가 주류의 제조·판매·운송 등을 금지했고 1933년 제21조가 이를 폐지했다.",
    "sourceUrl": "https://reagan.blogs.archives.gov/2022/10/06/constitutional-amendments-series-amendment-xxi-repeal-of-prohibition/"
  },
  {
    "id": "AH018",
    "category": "americanHistory",
    "difficulty": "hard",
    "isBoss": true,
    "question": "1876년 리틀빅혼 전투에서 커스터가 지휘한 미 육군 부대는?",
    "options": [
      "제1기병연대",
      "제7기병연대",
      "제9기병연대",
      "제10기병연대"
    ],
    "correctAnswer": 2,
    "explanation": "커스터가 지휘한 부대는 제7기병연대였다. 이 전투에서 커스터와 그가 직접 이끈 분견대가 전멸했다.",
    "sourceUrl": "https://npgallery.nps.gov/LIBI/About"
  },
  {
    "id": "AH019",
    "category": "americanHistory",
    "difficulty": "hard",
    "isBoss": true,
    "question": "1803년 프랑스와 루이지애나 매입을 협상한 미국 측 대표 두 명은?",
    "options": [
      "제퍼슨과 매디슨",
      "애덤스와 제이",
      "리빙스턴과 먼로",
      "먼로와 매디슨"
    ],
    "correctAnswer": 3,
    "explanation": "주프랑스 미국 공사 로버트 리빙스턴과 특사 제임스 먼로가 협상했다. 당시 대통령은 제퍼슨이었다.",
    "sourceUrl": "https://www.archives.gov/milestone-documents/louisiana-purchase-treaty"
  },
  {
    "id": "AH020",
    "category": "americanHistory",
    "difficulty": "hard",
    "isBoss": true,
    "question": "《레드 데드 리뎀션 2》 본편이 시작되는 1899년, 백악관의 주인은 누구였을까?",
    "options": [
      "윌리엄 매킨리",
      "시어도어 루스벨트",
      "그로버 클리블랜드",
      "벤저민 해리슨"
    ],
    "correctAnswer": 1,
    "explanation": "매킨리의 임기는 1897년에 시작됐다. 시어도어 루스벨트가 대통령직을 승계한 해는 1901년이다.",
    "sourceUrl": "https://millercenter.org/president/mckinley"
  }
];

// 같은 회차에 포카혼타스 문제가 반복되거나 다른 문항이 정답을 알려 주지 않도록 묶습니다.
function topic(id: string): string {
  if (["AH002", "AH006", "AH016"].includes(id)) return "pocahontas";
  if (["AH009", "AH010"].includes(id)) return "fdr";
  return id;
}

export function drawAmericanHistoryQuiz(): AmericanHistoryQuestion[] {
  const used = new Set<string>();
  function pick(difficulty: QuizQuestion["difficulty"], boss = false) {
    const pool = americanHistoryQuestions.filter(q =>
      q.difficulty === difficulty && q.isBoss === boss && !used.has(topic(q.id))
    );
    const item = pool[Math.floor(Math.random() * pool.length)];
    if (!item) throw new Error("미국사 문제 수가 부족합니다.");
    used.add(topic(item.id));
    return structuredClone(item);
  }

  return [pick("easy"), pick("normal"), pick("normal"), pick("hard"), pick("hard", true)];
}

