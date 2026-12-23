// src/data/quizzes/worldHistory.ts
// 정답이 포함된 서버용 문제은행. 클라이언트에는 공개 필드만 골라 전달하세요.
import type { QuizQuestion } from "@/types/quiz";

export type WorldHistoryQuestion = QuizQuestion & {
  isBoss: boolean;
};

export const worldHistoryQuestions: WorldHistoryQuestion[] = [
  {
    "id": "WH001",
    "category": "worldHistory",
    "difficulty": "easy",
    "isBoss": false,
    "question": "통상 ‘세계 4대 문명’으로 묶는 네 문명에 포함되지 않는 것은?",
    "options": [
      "황허 문명",
      "인더스 문명",
      "마야 문명",
      "메소포타미아 문명"
    ],
    "correctAnswer": 3,
    "explanation": "나머지 한 자리는 이집트 문명이다. 마야 문명은 중앙아메리카 일대에서 발전했다.",
    "sourceUrl": "https://www.elephango.com/index.cfm/pg/k12learning/lcid/10279/Ancient_Civilizations_-_River_Valley_Civilizations"
  },
  {
    "id": "WH002",
    "category": "worldHistory",
    "difficulty": "easy",
    "isBoss": false,
    "question": "‘파라오’는 어느 고대 문명의 통치자를 부르는 말일까?",
    "options": [
      "이집트",
      "페르시아",
      "로마",
      "잉카"
    ],
    "correctAnswer": 1,
    "explanation": "파라오는 고대 이집트의 왕을 가리키는 명칭이다.",
    "sourceUrl": "https://www.metmuseum.org/-/media/files/learn/family%20map%20and%20guides/middle%20kingdom%20family%20guide.pdf#page=3"
  },
  {
    "id": "WH003",
    "category": "worldHistory",
    "difficulty": "easy",
    "isBoss": false,
    "question": "1867년 미국에 알래스카를 판 나라는?",
    "options": [
      "영국",
      "캐나다",
      "덴마크",
      "러시아 제국"
    ],
    "correctAnswer": 4,
    "explanation": "지금의 캐나다와 국경을 맞대고 있지만 당시 거래 상대는 러시아 제국이었다.",
    "sourceUrl": "https://history.state.gov/milestones/1866-1898/alaska-purchase"
  },
  {
    "id": "WH004",
    "category": "worldHistory",
    "difficulty": "easy",
    "isBoss": false,
    "question": "1453년 콘스탄티노폴리스를 함락한 제국은?",
    "options": [
      "몽골 제국",
      "오스만 제국",
      "신성 로마 제국",
      "사산 제국"
    ],
    "correctAnswer": 2,
    "explanation": "메흐메트 2세가 이끈 오스만군이 도시를 점령하면서 비잔티움 제국이 막을 내렸다.",
    "sourceUrl": "https://www.byzantinemuseum.gr/en/exhibitions/48/permanent-exhibition/the-byzantine-world/31/the-fall-of-constantinople"
  },
  {
    "id": "WH005",
    "category": "worldHistory",
    "difficulty": "easy",
    "isBoss": false,
    "question": "히틀러 정권에서 대중 선전을 담당한 장관은?",
    "options": [
      "요제프 괴벨스",
      "헤르만 괴링",
      "루돌프 헤스",
      "하인리히 힘러"
    ],
    "correctAnswer": 1,
    "explanation": "괴벨스는 나치 정권의 선전장관으로 언론과 대중문화를 통제했다.",
    "sourceUrl": "https://encyclopedia.ushmm.org/content/en/article/nazi-terror-begins"
  },
  {
    "id": "WH006",
    "category": "worldHistory",
    "difficulty": "normal",
    "isBoss": false,
    "question": "로제타석에 새겨진 세 문자 중 이집트 상형문자와 민중문자를 제외한 하나는?",
    "options": [
      "라틴 문자",
      "페니키아 문자",
      "아람 문자",
      "그리스 문자"
    ],
    "correctAnswer": 4,
    "explanation": "같은 칙령을 세 문자로 기록했다. 그리스어 부분은 이집트 상형문자 해독의 단서가 됐다.",
    "sourceUrl": "https://www.britishmuseum.org/sites/default/files/2022-10/Hieroglyphs_unlocking_ancient_Egypt_large_print_guide_The_British_Museum.pdf#page=22"
  },
  {
    "id": "WH007",
    "category": "worldHistory",
    "difficulty": "normal",
    "isBoss": false,
    "question": "1215년 잉글랜드 귀족들의 압력으로 마그나 카르타를 승인한 왕은?",
    "options": [
      "리처드 1세",
      "존 왕",
      "헨리 8세",
      "에드워드 1세"
    ],
    "correctAnswer": 2,
    "explanation": "존 왕이 러니미드에서 승인했다. 왕의 권력에도 제약이 있음을 명시한 문서다.",
    "sourceUrl": "https://www.archives.gov/files/exhibits/featured-documents/magna-carta/"
  },
  {
    "id": "WH008",
    "category": "worldHistory",
    "difficulty": "normal",
    "isBoss": false,
    "question": "1066년 헤이스팅스 전투에서 승리한 노르망디 공작은?",
    "options": [
      "해럴드 2세",
      "크누트",
      "윌리엄",
      "알프레드"
    ],
    "correctAnswer": 3,
    "explanation": "윌리엄은 해럴드 2세를 꺾고 잉글랜드 왕 윌리엄 1세로 즉위했다.",
    "sourceUrl": "https://www.english-heritage.org.uk/visit/places/1066-battle-of-hastings-abbey-and-battlefield/history-and-stories/history/"
  },
  {
    "id": "WH009",
    "category": "worldHistory",
    "difficulty": "normal",
    "isBoss": false,
    "question": "프랑스 식민지 생도맹그에서 노예들의 봉기로 시작한 혁명 끝에 1804년 독립한 나라는?",
    "options": [
      "쿠바",
      "아이티",
      "도미니카 공화국",
      "자메이카"
    ],
    "correctAnswer": 2,
    "explanation": "생도맹그는 히스파니올라섬 서부에 있었다. 이곳에서 독립한 국가가 아이티다.",
    "sourceUrl": "https://history.state.gov/milestones/1784-1800/haitian-rev"
  },
  {
    "id": "WH010",
    "category": "worldHistory",
    "difficulty": "normal",
    "isBoss": false,
    "question": "1941년 6월 히틀러가 소련을 침공하며 개시한 작전의 암호명은?",
    "options": [
      "바르바로사",
      "태풍",
      "성채",
      "청색"
    ],
    "correctAnswer": 1,
    "explanation": "바르바로사는 독소전쟁의 시작을 알린 침공 작전이다. 태풍은 그해 가을 모스크바 공세의 암호명이었다.",
    "sourceUrl": "https://encyclopedia.ushmm.org/content/en/article/the-soviet-union-and-the-eastern-front?series=7"
  },
  {
    "id": "WH011",
    "category": "worldHistory",
    "difficulty": "hard",
    "isBoss": false,
    "question": "1324년 메카 순례길에 오른 만사 무사가 통치한 제국은?",
    "options": [
      "가나",
      "송가이",
      "악숨",
      "말리"
    ],
    "correctAnswer": 4,
    "explanation": "만사 무사는 서아프리카 말리 제국의 군주였다. 순례를 통해 말리의 부가 널리 알려졌다.",
    "sourceUrl": "https://www.cambridge.org/core/journals/history-in-africa/article/abs/echos-darabie-le-pelerinage-a-la-mecque-de-mansa-musa-72472513241325-dapres-des-nouvelles-sources/6621DFBE19EDD839E80372C81529CF4A"
  },
  {
    "id": "WH012",
    "category": "worldHistory",
    "difficulty": "hard",
    "isBoss": false,
    "question": "1494년 토르데시야스 조약에서 카스티야와 해외 세력권 경계를 정한 상대는?",
    "options": [
      "프랑스",
      "잉글랜드",
      "포르투갈",
      "베네치아"
    ],
    "correctAnswer": 3,
    "explanation": "카스티야와 포르투갈은 대서양에 남북으로 경계선을 정해 양측의 해외 진출 범위를 나누려 했다.",
    "sourceUrl": "https://www.unesco.org/en/memory-world/treaty-tordesillas?hub=1081"
  },
  {
    "id": "WH013",
    "category": "worldHistory",
    "difficulty": "hard",
    "isBoss": false,
    "question": "1648년 베스트팔렌 조약으로 끝난 전쟁의 조합은?",
    "options": [
      "30년 전쟁과 80년 전쟁",
      "30년 전쟁과 7년 전쟁",
      "백년 전쟁과 80년 전쟁",
      "백년 전쟁과 장미 전쟁"
    ],
    "correctAnswer": 1,
    "explanation": "신성 로마 제국을 중심으로 벌어진 30년 전쟁과 네덜란드의 대스페인 독립 전쟁인 80년 전쟁이 종결됐다.",
    "sourceUrl": "https://blogs.loc.gov/law/2017/10/the-peace-of-westphalia/"
  },
  {
    "id": "WH014",
    "category": "worldHistory",
    "difficulty": "hard",
    "isBoss": false,
    "question": "1932년 독일 대통령 선거 결선에서 히틀러를 이긴 인물은?",
    "options": [
      "프란츠 폰 파펜",
      "쿠르트 폰 슐라이허",
      "프리드리히 에베르트",
      "파울 폰 힌덴부르크"
    ],
    "correctAnswer": 4,
    "explanation": "현직 대통령 힌덴부르크가 재선됐다. 이듬해 히틀러가 임명된 자리는 총리였다.",
    "sourceUrl": "https://encyclopedia.ushmm.org/content/en/article/adolf-hitler-key-dates"
  },
  {
    "id": "WH015",
    "category": "worldHistory",
    "difficulty": "hard",
    "isBoss": false,
    "question": "‘히틀러–스탈린 조약’이라고도 불리는 1939년 독소 불가침 조약의 실제 서명자는?",
    "options": [
      "히틀러와 스탈린",
      "괴벨스와 몰로토프",
      "리벤트로프와 몰로토프",
      "리벤트로프와 스탈린"
    ],
    "correctAnswer": 3,
    "explanation": "독일 외무장관 리벤트로프와 소련 외무인민위원 몰로토프가 서명했다. 조약의 별칭이 함정이다.",
    "sourceUrl": "https://encyclopedia.ushmm.org/content/en/article/german-soviet-pact"
  },
  {
    "id": "WH016",
    "category": "worldHistory",
    "difficulty": "hard",
    "isBoss": true,
    "question": "괴벨스가 베를린 스포츠궁에서 총력전을 촉구한 날, 이미 끝난 전투는?",
    "options": [
      "쿠르스크 전투",
      "스탈린그라드 전투",
      "노르망디 상륙작전",
      "베를린 전투"
    ],
    "correctAnswer": 2,
    "explanation": "연설은 1943년 2월 18일이었다. 독일군은 그달 초 스탈린그라드에서 항복했고 쿠르스크 전투는 7월에 시작됐다.",
    "sourceUrl": "https://ghdi.ghi-dc.org/pdf/eng/English93.pdf"
  },
  {
    "id": "WH017",
    "category": "worldHistory",
    "difficulty": "hard",
    "isBoss": true,
    "question": "1943년 테헤란 회담에서 스탈린과 논의한 오버로드 작전의 당시 목표 개시 월은?",
    "options": [
      "1944년 3월",
      "1944년 4월",
      "1944년 5월",
      "1944년 6월"
    ],
    "correctAnswer": 3,
    "explanation": "테헤란에서 잡은 목표는 5월이었다. 실제 노르망디 상륙일인 6월 6일을 떠올리면 틀린다.",
    "sourceUrl": "https://history.state.gov/milestones/1937-1945/tehran-conf"
  },
  {
    "id": "WH018",
    "category": "worldHistory",
    "difficulty": "hard",
    "isBoss": true,
    "question": "얄타 회담 비밀 협정에서 스탈린이 약속한 소련의 대일 참전 시점은 독일 항복과 유럽전 종결 후 언제였나?",
    "options": [
      "즉시",
      "2~3개월 뒤",
      "4~5개월 뒤",
      "6개월 뒤"
    ],
    "correctAnswer": 2,
    "explanation": "1945년 2월 협정에는 독일 항복과 유럽전 종결 뒤 2~3개월이라는 조건이 명시됐다.",
    "sourceUrl": "https://history.state.gov/historicaldocuments/frus1945Malta/d503"
  },
  {
    "id": "WH019",
    "category": "worldHistory",
    "difficulty": "hard",
    "isBoss": true,
    "question": "1939년 8월 23일 독소 비밀의정서 원문이 발트 지역 세력권의 경계로 삼은 선은?",
    "options": [
      "에스토니아 북부 국경",
      "라트비아 북부 국경",
      "리투아니아 남부 국경",
      "리투아니아 북부 국경"
    ],
    "correctAnswer": 4,
    "explanation": "8월 원문 제1항은 리투아니아의 북부 국경을 명시했다. 9월의 수정 합의와 구분해야 한다.",
    "sourceUrl": "https://avalon.law.yale.edu/20th_century/addsepro.asp"
  },
  {
    "id": "WH020",
    "category": "worldHistory",
    "difficulty": "hard",
    "isBoss": true,
    "question": "1939년 9월 독소 비밀의정서 수정으로 독일 측 세력권에 들어간 폴란드 지역은?",
    "options": [
      "루블린주와 바르샤바주 일부",
      "크라쿠프주와 루블린주 일부",
      "포즈난주와 리비우주 일부",
      "빌뉴스주와 비아위스토크주 일부"
    ],
    "correctAnswer": 1,
    "explanation": "수정 문서는 리투아니아를 소련 측으로 돌리면서 루블린주와 바르샤바주 일부를 독일 측에 배정했다.",
    "sourceUrl": "https://avalon.law.yale.edu/20th_century/sesupp.asp"
  }
];

// 서버에서 게임당 한 번 추첨한 뒤 세션에 보관합니다.
export function drawWorldHistoryQuiz(): WorldHistoryQuestion[] {
  const pick = (difficulty: QuizQuestion["difficulty"], count: number, boss = false) => {
    const pool = worldHistoryQuestions.filter(
      q => q.difficulty === difficulty && q.isBoss === boss
    );
    if (pool.length < count) throw new Error("세계사 문제 수가 부족합니다.");
    return Array.from({ length: count }, () => {
      const [item] = pool.splice(Math.floor(Math.random() * pool.length), 1);
      if (!item) throw new Error("세계사 문제 추첨 실패");
      return structuredClone(item);
    });
  };

  return [
    ...pick("easy", 1),
    ...pick("normal", 2),
    ...pick("hard", 1),
    ...pick("hard", 1, true),
  ];
}

