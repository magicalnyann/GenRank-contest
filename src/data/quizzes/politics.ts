// src/data/quizzes/politics.ts
// Q08 국제정치. 서버에서만 사용하고 정답 및 해설은 제출 후 공개합니다.
// 기준일 2026-12-23. 헤이그 공약은 2025년 합의 당시의 내용을 묻습니다.
import type { QuizQuestion } from "@/types/quiz";

const rounds = ["intro", "coldWar", "nuclearHistory", "nato", "diplomacy"] as const;
export type PoliticsQuestion = QuizQuestion & {
  round: (typeof rounds)[number];
  isBoss: boolean;
  npcTaunt: string;
};

export const politicsQuestions: PoliticsQuestion[] = [
  {
    "id": "PO001",
    "category": "politics",
    "difficulty": "easy",
    "isBoss": false,
    "round": "intro",
    "question": "“순순히 금을 넘기면 유혈사태는 일어나지 않을 것입니다.” 2010년 한국에서 이 말로 밈이 된 《문명》 지도자는?",
    "options": [
      "마하트마 간디",
      "나폴레옹",
      "세종대왕",
      "비스마르크"
    ],
    "correctAnswer": 1,
    "explanation": "국내에서 간디의 평화주의 이미지와 게임 속 협박 문구의 대비가 유행했다. 실제 간디의 역사적 발언은 아니다.",
    "npcTaunt": "평화 협상이요? 일단 금부터 넘기시죠.",
    "sourceUrl": "https://www.gamemeca.com/view.php?gid=125050"
  },
  {
    "id": "PO002",
    "category": "politics",
    "difficulty": "easy",
    "isBoss": false,
    "round": "intro",
    "question": "유엔 안보리 상임이사국 중 유럽연합 회원국이기도 한 나라는? 2026년 12월 기준이다.",
    "options": [
      "영국",
      "독일",
      "프랑스",
      "이탈리아"
    ],
    "correctAnswer": 3,
    "explanation": "프랑스는 두 조건을 모두 충족한다. 영국은 안보리 상임이사국이지만 유럽연합에서 탈퇴했다.",
    "npcTaunt": "유럽 대륙이랑 유럽연합은 가입 조건이 달라요.",
    "sourceUrl": "https://main.un.org/securitycouncil/en/content/voting-system"
  },
  {
    "id": "PO003",
    "category": "politics",
    "difficulty": "easy",
    "isBoss": false,
    "round": "intro",
    "question": "2023년 4월 NATO의 31번째 회원국이 된 나라는?",
    "options": [
      "스웨덴",
      "핀란드",
      "노르웨이",
      "덴마크"
    ],
    "correctAnswer": 2,
    "explanation": "핀란드는 2023년 4월 4일 가입했다. 스웨덴이 합류한 해는 2024년이다.",
    "npcTaunt": "북유럽이라고 한 턴에 다 들어온 건 아니에요.",
    "sourceUrl": "https://www.nato.int/en/news-and-events/articles/news/2023/04/04/finland-joins-nato-as-31st-ally"
  },
  {
    "id": "PO004",
    "category": "politics",
    "difficulty": "easy",
    "isBoss": false,
    "round": "intro",
    "question": "1972년 미국 대통령의 중국 방문을 계기로 나온 공동성명은 어느 도시의 이름을 땄을까?",
    "options": [
      "베이징",
      "난징",
      "광저우",
      "상하이"
    ],
    "correctAnswer": 4,
    "explanation": "닉슨은 베이징도 방문했지만 공동성명은 상하이 코뮈니케로 불린다.",
    "npcTaunt": "방문 도시 찍는 문제가 아니었죠.",
    "sourceUrl": "https://history.state.gov/milestones/1969-1976/rapprochement-china"
  },
  {
    "id": "PO005",
    "category": "politics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "coldWar",
    "question": "1948년 소련이 서베를린으로 가는 육상 보급로를 봉쇄했다. 서방이 택한 대규모 보급 방식은?",
    "options": [
      "철도 수송",
      "항공 수송",
      "해저 터널",
      "발트해 함대 직항"
    ],
    "correctAnswer": 2,
    "explanation": "서방은 항공기로 식량과 연료 등을 공급했다. 이 작전을 베를린 공수라고 부른다.",
    "npcTaunt": "베를린에 항구부터 지으시려고요?",
    "sourceUrl": "https://history.state.gov/milestones/1945-1952/berlin-airlift"
  },
  {
    "id": "PO006",
    "category": "politics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "coldWar",
    "question": "1947년 트루먼이 의회에 원조를 요청하며 트루먼 독트린을 발표했다. 대상이 된 두 나라는?",
    "options": [
      "프랑스·이탈리아",
      "서독·일본",
      "그리스·튀르키예",
      "노르웨이·덴마크"
    ],
    "correctAnswer": 3,
    "explanation": "트루먼은 그리스와 튀르키예에 대한 지원을 의회에 요청했다. 유럽 재건 전반을 겨냥한 마셜 플랜과 구별하자.",
    "npcTaunt": "원조 대상국 클릭부터 다시 할까요?",
    "sourceUrl": "https://history.state.gov/milestones/1945-1952/truman-doctrine"
  },
  {
    "id": "PO007",
    "category": "politics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "coldWar",
    "question": "1955년 소련과 동유럽 국가들이 바르샤바 조약기구를 결성하기 직전 NATO에 가입한 국가는?",
    "options": [
      "서독",
      "동독",
      "스페인",
      "오스트리아"
    ],
    "correctAnswer": 1,
    "explanation": "서독의 NATO 가입과 재무장에 대한 소련 측 대응이 조약기구 결성의 중요한 배경이었다.",
    "npcTaunt": "독일이 두 개였던 시절이에요.",
    "sourceUrl": "https://history.state.gov/milestones/1953-1960/warsaw-treaty"
  },
  {
    "id": "PO008",
    "category": "politics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "coldWar",
    "question": "1962년 쿠바 미사일 위기 당시 미·소의 지도자는 누구였을까?",
    "options": [
      "트루먼·스탈린",
      "아이젠하워·브레즈네프",
      "닉슨·고르바초프",
      "케네디·흐루쇼프"
    ],
    "correctAnswer": 4,
    "explanation": "1962년 10월 미국 대통령은 존 F. 케네디, 소련 지도자는 니키타 흐루쇼프였다.",
    "npcTaunt": "정상회담에 다른 시대 사람을 앉히셨네요.",
    "sourceUrl": "https://history.state.gov/departmenthistory/short-history/cubanmissile"
  },
  {
    "id": "PO009",
    "category": "politics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "nuclearHistory",
    "question": "1961년 10월 30일 소련이 실험한 역사상 가장 큰 폭발 규모의 핵폭탄은?",
    "options": [
      "캐슬 브라보",
      "아이비 마이크",
      "차르 봄바",
      "트리니티"
    ],
    "correctAnswer": 3,
    "explanation": "통칭 차르 봄바, 또는 짜르봄바다. 나머지는 모두 미국의 핵실험 명칭이다.",
    "npcTaunt": "간디는 보기에도 없는데 왜 찾으세요?",
    "sourceUrl": "https://ahf.nuclearmuseum.org/ahf/history/tsar-bomba/"
  },
  {
    "id": "PO010",
    "category": "politics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "nuclearHistory",
    "question": "핵역사박물관이 제시한 차르 봄바 실험의 폭발 규모는 TNT 환산 약 얼마인가?",
    "options": [
      "50메가톤",
      "50킬로톤",
      "5메가톤",
      "500메가톤"
    ],
    "correctAnswer": 1,
    "explanation": "박물관은 실제 실험 규모를 TNT 약 50메가톤으로 소개한다. 1메가톤은 1000킬로톤이다.",
    "npcTaunt": "단위 하나에 0이 세 개 붙어요.",
    "sourceUrl": "https://ahf.nuclearmuseum.org/ahf/history/tsar-bomba/"
  },
  {
    "id": "PO011",
    "category": "politics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "nuclearHistory",
    "question": "1963년 부분적 핵실험 금지 조약이 장소 자체를 기준으로 일괄 금지하지 않은 것은?",
    "options": [
      "대기권",
      "우주 공간",
      "수중",
      "지하"
    ],
    "correctAnswer": 4,
    "explanation": "대기권·우주 공간·수중에서 금지했다. 지하는 전면 금지되지 않았지만 국경 밖으로 방사성 잔해가 퍼지는 경우 등은 제한된다.",
    "npcTaunt": "‘부분적’이 괜히 붙은 게 아니죠.",
    "sourceUrl": "https://history.state.gov/milestones/1961-1968/limited-ban"
  },
  {
    "id": "PO012",
    "category": "politics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "nuclearHistory",
    "question": "쿠바 미사일 위기 이후 위기 상황의 오해를 줄이고자 직통 통신망으로 연결된 두 수도는?",
    "options": [
      "런던·모스크바",
      "워싱턴 D.C.·모스크바",
      "워싱턴 D.C.·아바나",
      "파리·베이징"
    ],
    "correctAnswer": 2,
    "explanation": "미국과 소련은 지도부가 긴급히 의사소통할 수 있는 직통 통신망을 마련했다.",
    "npcTaunt": "정작 급할 때 외교 창이 안 열리면 곤란하죠.",
    "sourceUrl": "https://history.state.gov/milestones/1961-1968/cuban-missile-crisis"
  },
  {
    "id": "PO013",
    "category": "politics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "nato",
    "question": "NATO 회원국이 자국의 영토 보전이나 안보가 위협받는다고 보고 동맹국 간 협의를 요청한다. 어느 조항일까?",
    "options": [
      "제1조",
      "제4조",
      "제5조",
      "제10조"
    ],
    "correctAnswer": 2,
    "explanation": "제4조는 영토 보전·정치적 독립·안보가 위협받을 때의 협의 조항이다. 집단방위 조항은 제5조다.",
    "npcTaunt": "회의 소집이랑 참전 버튼은 따로 있어요.",
    "sourceUrl": "https://www.nato.int/en/about-us/official-texts-and-resources/official-texts/1949/04/04/the-north-atlantic-treaty"
  },
  {
    "id": "PO014",
    "category": "politics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "nato",
    "question": "NATO 제5조가 적용됐다. 동맹국의 의무를 가장 정확히 설명한 것은?",
    "options": [
      "전 회원국이 같은 수의 병력을 파견한다",
      "지원 여부를 아무 조건 없이 고른다",
      "모든 회원국이 즉시 선전포고한다",
      "각국이 필요하다고 판단한 조치로 지원한다"
    ],
    "correctAnswer": 4,
    "explanation": "지원은 의무지만 각국의 조치가 같을 필요는 없다. 무력 사용도 가능하지만 모든 국가에 자동 파병이 요구되지는 않는다.",
    "npcTaunt": "문명 동맹 설정이 조약 원문은 아니거든요.",
    "sourceUrl": "https://www.nato.int/en/what-we-do/introduction-to-nato/collective-defence-and-article-5"
  },
  {
    "id": "PO015",
    "category": "politics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "nato",
    "question": "NATO 역사에서 제5조가 처음 발동된 계기는?",
    "options": [
      "9·11 테러",
      "베를린 봉쇄",
      "쿠바 미사일 위기",
      "소련의 아프가니스탄 침공"
    ],
    "correctAnswer": 1,
    "explanation": "2001년 미국에서 발생한 9·11 테러가 계기였다. 냉전기에 처음 적용됐을 것 같지만 시기가 다르다.",
    "npcTaunt": "냉전 끝나고 나서였어요.",
    "sourceUrl": "https://www.nato.int/en/what-we-do/introduction-to-nato/collective-defence-and-article-5"
  },
  {
    "id": "PO016",
    "category": "politics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "nato",
    "question": "2025년 NATO 헤이그 정상회의의 GDP 대비 5% 투자 공약은 어느 해까지 달성한다는 목표였을까?",
    "options": [
      "2028년",
      "2030년",
      "2035년",
      "2040년"
    ],
    "correctAnswer": 3,
    "explanation": "헤이그 정상회의 공약의 목표 연도는 2035년이다. 발표 당시의 실제 지출 비율을 묻는 문제가 아니다.",
    "npcTaunt": "발표한 턴에 예산이 바로 생기진 않아요.",
    "sourceUrl": "https://nato.int/en/what-we-do/introduction-to-nato/defence-expenditures-and-natos-5-commitment"
  },
  {
    "id": "PO017",
    "category": "politics",
    "difficulty": "hard",
    "isBoss": true,
    "round": "diplomacy",
    "question": "쿠바 미사일 위기 수습 과정에서 미국이 비공개로 철수시키기로 한 주피터 미사일의 배치국은?",
    "options": [
      "그리스",
      "튀르키예",
      "서독",
      "영국"
    ],
    "correctAnswer": 2,
    "explanation": "미국은 튀르키예에 배치한 주피터 미사일의 철수를 비공개로 약속했다. 실제 철수는 1963년 4월이었다.",
    "npcTaunt": "공개 성명만 읽으셨군요.",
    "sourceUrl": "https://history.state.gov/milestones/1961-1968/cuban-missile-crisis"
  },
  {
    "id": "PO018",
    "category": "politics",
    "difficulty": "hard",
    "isBoss": true,
    "round": "diplomacy",
    "question": "북대서양조약 제10조에 따라 새 회원국이 가입서를 기탁하는 곳은?",
    "options": [
      "NATO 사무총장",
      "벨기에 정부",
      "유엔 사무총장",
      "미국 정부"
    ],
    "correctAnswer": 4,
    "explanation": "제10조는 미국 정부에 가입서를 기탁하도록 규정한다. NATO 본부 소재지를 묻는 문제가 아니다.",
    "npcTaunt": "브뤼셀행 등기 우편 취소하셔야겠는데요.",
    "sourceUrl": "https://www.nato.int/en/about-us/official-texts-and-resources/official-texts/1949/04/04/the-north-atlantic-treaty"
  },
  {
    "id": "PO019",
    "category": "politics",
    "difficulty": "hard",
    "isBoss": true,
    "round": "diplomacy",
    "question": "유엔 안보리 실질 사안 표결에서 찬성 9, 반대 0, 기권 6이다. 상임이사국 1개국이 기권했다면 일반적으로 결과는?",
    "options": [
      "채택",
      "기권이 거부권이므로 부결",
      "찬성 10표 미만이라 부결",
      "상임이사국 전원 찬성 때까지 자동 보류"
    ],
    "correctAnswer": 1,
    "explanation": "실질 사안은 찬성 9표 이상이 필요하고 상임이사국의 반대가 없어야 한다. 자발적 기권은 거부권 행사와 다르다.",
    "npcTaunt": "기권 버튼이랑 거부권 버튼을 바꿔 누르셨네요.",
    "sourceUrl": "https://main.un.org/securitycouncil/en/content/voting-system"
  },
  {
    "id": "PO020",
    "category": "politics",
    "difficulty": "hard",
    "isBoss": true,
    "round": "diplomacy",
    "question": "2025년 헤이그 공약의 GDP 5% 목표에서 핵심 국방비와 그 밖의 국방·안보 관련 투자 기준은 각각?",
    "options": [
      "최소 2%와 최대 3%",
      "최소 3%와 최대 2%",
      "최소 3.5%와 최대 1.5%",
      "최소 4%와 최대 1%"
    ],
    "correctAnswer": 3,
    "explanation": "핵심 국방 소요에는 최소 3.5%, 기반시설 보호 등 더 넓은 국방·안보 관련 항목에는 최대 1.5%를 산입하는 구조다.",
    "npcTaunt": "더해서 5가 되는 건 보기 네 개가 다 그래요.",
    "sourceUrl": "https://nato.int/en/what-we-do/introduction-to-nato/defence-expenditures-and-natos-5-commitment"
  },
  {
    "id": "PO021",
    "category": "politics",
    "difficulty": "easy",
    "isBoss": false,
    "round": "intro",
    "question": "남북한이 유엔에 가입한 해는?",
    "options": [
      "1953년",
      "1972년",
      "1991년",
      "2000년"
    ],
    "correctAnswer": 3,
    "explanation": "1991년 유엔 총회는 같은 결의에서 남북한의 가입 신청을 각각 다뤄 두 나라를 별도 회원국으로 받아들였다.",
    "npcTaunt": "동시에 가입했다고 계정 하나를 같이 쓰진 않아요.",
    "sourceUrl": "https://digitallibrary.un.org/record/133631"
  },
  {
    "id": "PO022",
    "category": "politics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "coldWar",
    "question": "1953년 7월 27일 정전협정 원문에서 서명 주체로 명시되지 않은 지휘관은?",
    "options": [
      "유엔군사령관",
      "대한민국 육군참모총장",
      "조선인민군 최고사령관",
      "중국인민지원군 사령관"
    ],
    "correctAnswer": 2,
    "explanation": "협정에는 유엔군사령관과 조선인민군 최고사령관, 중국인민지원군 사령관이 명시됐다. 대한민국 육군참모총장은 이 명단에 없다.",
    "npcTaunt": "참전 명단이랑 서명란은 따로 보셔야죠.",
    "sourceUrl": "https://www.archives.gov/milestone-documents/armistice-agreement-restoration-south-korean-state"
  },
  {
    "id": "PO023",
    "category": "politics",
    "difficulty": "hard",
    "isBoss": true,
    "round": "diplomacy",
    "question": "2000년 10월 평양에서 김정일을 만난 현직 미국 국무장관은?",
    "options": [
      "콘돌리자 라이스",
      "힐러리 클린턴",
      "마이크 폼페이오",
      "매들린 올브라이트"
    ],
    "correctAnswer": 4,
    "explanation": "올브라이트는 2000년 10월 23~25일 평양을 방문했다. 폼페이오가 평양에서 만난 북한 지도자는 김정은이었다.",
    "npcTaunt": "평양까지는 잘 가셨는데 연도를 잘못 찍으셨네요.",
    "sourceUrl": "https://history.state.gov/departmenthistory/travels/secretary/korea-north"
  }
];

// 각 분야에서 하나씩. 보기 순서를 바꿀 때 정답 번호도 함께 갱신합니다.
export function drawPoliticsQuiz(mode: "random" | "showcase" = "random"): PoliticsQuestion[] {
  return rounds.map(round => {
    // 시연 모드는 간디 밈과 차르 봄바를 반드시 포함합니다.
    const pool = politicsQuestions.filter(item => {
      if (item.round !== round) return false;
      if (mode === "showcase" && round === "intro") return item.id === "PO001";
      if (mode === "showcase" && round === "nuclearHistory") return ["PO009", "PO010"].includes(item.id);
      return true;
    });
    const item = pool[Math.floor(Math.random() * pool.length)];
    if (!item) throw new Error("국제정치 퀴즈 분야 누락 " + round);
    const q = structuredClone(item);
    const choices = q.options.map((label, i) => ({label, correct: i+1 === q.correctAnswer}));
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [choices[i], choices[j]] = [choices[j]!, choices[i]!];
    }
    q.options = choices.map(c => c.label) as PoliticsQuestion["options"];
    q.correctAnswer = (choices.findIndex(c => c.correct) + 1) as PoliticsQuestion["correctAnswer"];
    return q;
  });
}



