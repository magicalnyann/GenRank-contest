// Q09 꺼무위키 · 서버용 종합상식 문제은행
import type { QuizQuestion } from "@/types/quiz";

export type CommonSenseQuestion = QuizQuestion & {
  topic: string;
  isBoss: boolean;
  npcTaunt: string;
};

export const commonSenseQuestions: CommonSenseQuestion[] = [
  {
    "id": "CS001",
    "category": "commonSense",
    "topic": "역사",
    "difficulty": "easy",
    "isBoss": false,
    "question": "조선의 첫 왕은?",
    "options": [
      "이성계",
      "이방원",
      "왕건",
      "이방과"
    ],
    "correctAnswer": 1,
    "explanation": "이성계가 조선을 세워 태조가 됐다.",
    "npcTaunt": "고려에서 로그아웃부터 하세요."
  },
  {
    "id": "CS002",
    "category": "commonSense",
    "topic": "역사",
    "difficulty": "normal",
    "isBoss": false,
    "question": "프랑스 혁명 때 바스티유 감옥이 습격당한 해는?",
    "options": [
      "1776년",
      "1789년",
      "1815년",
      "1848년"
    ],
    "correctAnswer": 2,
    "explanation": "1789년 7월 14일의 사건이다.",
    "npcTaunt": "시간 여행 쿨타임 돌았어요?"
  },
  {
    "id": "CS003",
    "category": "commonSense",
    "topic": "역사",
    "difficulty": "normal",
    "isBoss": false,
    "question": "훈민정음 해례본이 간행된 해는?",
    "options": [
      "1443년",
      "1453년",
      "1446년",
      "1492년"
    ],
    "correctAnswer": 3,
    "explanation": "1443년 창제와 1446년 반포를 구별해야 한다.",
    "npcTaunt": "출시일이랑 개발 완료일이 달라요."
  },
  {
    "id": "CS004",
    "category": "commonSense",
    "topic": "역사",
    "difficulty": "hard",
    "isBoss": false,
    "question": "제2차 세계대전 당시 독일의 소련 침공 작전명은?",
    "options": [
      "오버로드",
      "마켓가든",
      "바다사자",
      "바르바로사"
    ],
    "correctAnswer": 4,
    "explanation": "1941년 독일이 소련을 침공한 작전이다.",
    "npcTaunt": "동부전선 길 잃으셨네."
  },
  {
    "id": "CS005",
    "category": "commonSense",
    "topic": "역사",
    "difficulty": "hard",
    "isBoss": true,
    "question": "다음 사건 중 가장 먼저 일어난 것은?",
    "options": [
      "백년전쟁 개전",
      "콘스탄티노폴리스 함락",
      "임진왜란 발발",
      "루터의 95개조 논제 발표"
    ],
    "correctAnswer": 1,
    "explanation": "백년전쟁은 1337년 시작됐다. 나머지는 각각 1453년, 1592년, 1517년의 사건이다.",
    "npcTaunt": "연표를 셔플하셨네요."
  },
  {
    "id": "CS006",
    "category": "commonSense",
    "topic": "지리",
    "difficulty": "easy",
    "isBoss": false,
    "question": "호주의 수도는?",
    "options": [
      "시드니",
      "캔버라",
      "멜버른",
      "브리즈번"
    ],
    "correctAnswer": 2,
    "explanation": "호주의 연방 의회는 캔버라에 있다.",
    "npcTaunt": "오페라 하우스가 국회로 보이세요?"
  },
  {
    "id": "CS007",
    "category": "commonSense",
    "topic": "지리",
    "difficulty": "normal",
    "isBoss": false,
    "question": "유럽과 아프리카 사이에서 대서양과 지중해를 잇는 해협은?",
    "options": [
      "호르무즈",
      "베링",
      "지브롤터",
      "말라카"
    ],
    "correctAnswer": 3,
    "explanation": "스페인 남쪽과 모로코 북쪽 사이에 있다.",
    "npcTaunt": "선장님 지금 어디로 가세요?"
  },
  {
    "id": "CS008",
    "category": "commonSense",
    "topic": "지리",
    "difficulty": "normal",
    "isBoss": false,
    "question": "적도가 지나는 나라는?",
    "options": [
      "칠레",
      "멕시코",
      "아르헨티나",
      "에콰도르"
    ],
    "correctAnswer": 4,
    "explanation": "에콰도르라는 국명 자체가 스페인어로 적도를 뜻한다.",
    "npcTaunt": "국명이 힌트였는데요."
  },
  {
    "id": "CS009",
    "category": "commonSense",
    "topic": "지리",
    "difficulty": "hard",
    "isBoss": false,
    "question": "다뉴브강이 최종적으로 흘러드는 바다는?",
    "options": [
      "흑해",
      "발트해",
      "북해",
      "아드리아해"
    ],
    "correctAnswer": 1,
    "explanation": "다뉴브강은 루마니아와 우크라이나 쪽 삼각주를 거쳐 흑해로 들어간다.",
    "npcTaunt": "강 따라가기에도 공략이 필요해요?"
  },
  {
    "id": "CS010",
    "category": "commonSense",
    "topic": "지리",
    "difficulty": "hard",
    "isBoss": true,
    "question": "러시아와 육상 국경을 맞대지 않은 나라는?",
    "options": [
      "북한",
      "우즈베키스탄",
      "노르웨이",
      "몽골"
    ],
    "correctAnswer": 2,
    "explanation": "우즈베키스탄과 러시아 사이에는 카자흐스탄이 있다.",
    "npcTaunt": "지도 확대 한 번만 해보시지."
  },
  {
    "id": "CS011",
    "category": "commonSense",
    "topic": "과학",
    "difficulty": "easy",
    "isBoss": false,
    "question": "원소 기호 Fe는?",
    "options": [
      "금",
      "은",
      "철",
      "구리"
    ],
    "correctAnswer": 3,
    "explanation": "철의 라틴어 이름 ferrum에서 왔다.",
    "npcTaunt": "철 좀 드시죠."
  },
  {
    "id": "CS012",
    "category": "commonSense",
    "topic": "과학",
    "difficulty": "normal",
    "isBoss": false,
    "question": "진공에서 전달되지 않는 것은?",
    "options": [
      "가시광선",
      "전파",
      "엑스선",
      "음파"
    ],
    "correctAnswer": 4,
    "explanation": "음파가 퍼지려면 진동을 전달할 물질이 필요하다.",
    "npcTaunt": "우주에서 소리 질러 보셨어요?"
  },
  {
    "id": "CS013",
    "category": "commonSense",
    "topic": "과학",
    "difficulty": "normal",
    "isBoss": false,
    "question": "중성인 탄소-12와 탄소-14 원자에서 개수가 다른 입자는?",
    "options": [
      "중성자만",
      "양성자만",
      "전자만",
      "양성자와 전자"
    ],
    "correctAnswer": 1,
    "explanation": "원소를 정하는 양성자 수는 같고 중성자 수가 다르다.",
    "npcTaunt": "원자부터 다시 조립할까요?"
  },
  {
    "id": "CS014",
    "category": "commonSense",
    "topic": "과학",
    "difficulty": "hard",
    "isBoss": false,
    "question": "태양빛이 지구에 도달하는 데 걸리는 평균 시간은?",
    "options": [
      "약8초",
      "약8분20초",
      "약80분",
      "약24시간"
    ],
    "correctAnswer": 2,
    "explanation": "평균 거리 약 1억 5천만 km를 빛은 약 500초 만에 지난다.",
    "npcTaunt": "태양도 당일 배송은 됩니다."
  },
  {
    "id": "CS015",
    "category": "commonSense",
    "topic": "과학",
    "difficulty": "hard",
    "isBoss": true,
    "question": "진공에서 광자 하나의 파장이 두 배가 되면 에너지는?",
    "options": [
      "두배",
      "네배",
      "절반",
      "그대로"
    ],
    "correctAnswer": 3,
    "explanation": "광자 에너지는 hc를 파장으로 나눈 값이다.",
    "npcTaunt": "분모가 어디 갔죠?"
  },
  {
    "id": "CS016",
    "category": "commonSense",
    "topic": "문학예술",
    "difficulty": "easy",
    "isBoss": false,
    "question": "소설 〈변신〉에서 그레고르 잠자를 벌레로 변하게 한 작가는?",
    "options": [
      "카뮈",
      "헤세",
      "괴테",
      "카프카"
    ],
    "correctAnswer": 4,
    "explanation": "프란츠 카프카의 소설은 변신한 채 잠에서 깨는 장면으로 시작한다.",
    "npcTaunt": "눈 떠 보니 오답이었네요."
  },
  {
    "id": "CS017",
    "category": "commonSense",
    "topic": "문학예술",
    "difficulty": "normal",
    "isBoss": false,
    "question": "〈게르니카〉를 그린 화가는?",
    "options": [
      "피카소",
      "달리",
      "모네",
      "고흐"
    ],
    "correctAnswer": 1,
    "explanation": "피카소가 스페인 내전 당시 게르니카 폭격을 소재로 그렸다.",
    "npcTaunt": "미술관에서 굿즈만 사셨죠?"
  },
  {
    "id": "CS018",
    "category": "commonSense",
    "topic": "문학예술",
    "difficulty": "normal",
    "isBoss": false,
    "question": "교향곡 9번 〈신세계로부터〉의 작곡가는?",
    "options": [
      "베토벤",
      "드보르자크",
      "말러",
      "브루크너"
    ],
    "correctAnswer": 2,
    "explanation": "드보르자크가 미국에 머물며 작곡했다.",
    "npcTaunt": "9번이면 다 합창인 줄 아셨죠?"
  },
  {
    "id": "CS019",
    "category": "commonSense",
    "topic": "문학예술",
    "difficulty": "hard",
    "isBoss": false,
    "question": "〈인간 실격〉의 작가는?",
    "options": [
      "나쓰메 소세키",
      "가와바타 야스나리",
      "다자이 오사무",
      "미시마 유키오"
    ],
    "correctAnswer": 3,
    "explanation": "다자이 오사무가 쓴 요조의 이야기다.",
    "npcTaunt": "작가 맞히기 실격."
  },
  {
    "id": "CS020",
    "category": "commonSense",
    "topic": "문학예술",
    "difficulty": "hard",
    "isBoss": true,
    "question": "단테의 〈신곡〉에서 지옥을 거쳐 연옥산의 지상낙원까지 길을 안내하는 시인은?",
    "options": [
      "호메로스",
      "오비디우스",
      "호라티우스",
      "베르길리우스"
    ],
    "correctAnswer": 4,
    "explanation": "로마 시인 베르길리우스가 길잡이를 맡고 지상낙원에서 베아트리체가 등장한다.",
    "npcTaunt": "가이드 예약 잘못하셨습니다."
  },
  {
    "id": "CS021",
    "category": "commonSense",
    "topic": "경제",
    "difficulty": "easy",
    "isBoss": false,
    "question": "세계보건기구의 영문 약자는?",
    "options": [
      "WHO",
      "WTO",
      "IMF",
      "ILO"
    ],
    "correctAnswer": 1,
    "explanation": "WHO는 World Health Organization의 약자다.",
    "npcTaunt": "누구냐고 물어본 건 아닌데."
  },
  {
    "id": "CS022",
    "category": "commonSense",
    "topic": "경제",
    "difficulty": "normal",
    "isBoss": false,
    "question": "포기한 대안 중 가치가 가장 큰 것의 가치는?",
    "options": [
      "매몰비용",
      "기회비용",
      "한계비용",
      "고정비용"
    ],
    "correctAnswer": 2,
    "explanation": "한 선택으로 포기한 최선의 대안이 기준이다.",
    "npcTaunt": "이 문제 푸느라 잃은 시간도 있죠."
  },
  {
    "id": "CS023",
    "category": "commonSense",
    "topic": "경제",
    "difficulty": "normal",
    "isBoss": false,
    "question": "명목 GDP에서 물가 변동의 영향을 제거한 지표는?",
    "options": [
      "명목 GNI",
      "소비자물가지수",
      "실질 GDP",
      "무역수지"
    ],
    "correctAnswer": 3,
    "explanation": "실질 GDP는 생산량 변화를 비교할 수 있게 가격 변동을 조정한다.",
    "npcTaunt": "숫자가 커지면 다 성장인가요?"
  },
  {
    "id": "CS024",
    "category": "commonSense",
    "topic": "경제",
    "difficulty": "hard",
    "isBoss": false,
    "question": "경기 침체와 물가 상승이 동시에 나타나는 현상은?",
    "options": [
      "디플레이션",
      "디스인플레이션",
      "리디노미네이션",
      "스태그플레이션"
    ],
    "correctAnswer": 4,
    "explanation": "침체를 뜻하는 stagnation과 inflation의 합성어다.",
    "npcTaunt": "물가는 오르고 정답률은 내리고."
  },
  {
    "id": "CS025",
    "category": "commonSense",
    "topic": "경제",
    "difficulty": "hard",
    "isBoss": true,
    "question": "국제통화기금의 특별인출권을 나타내는 약자는?",
    "options": [
      "SDR",
      "CDS",
      "ETF",
      "BIS"
    ],
    "correctAnswer": 1,
    "explanation": "Special Drawing Rights의 머리글자다.",
    "npcTaunt": "약자 세 글자에 약하시네요."
  },
  {
    "id": "CS026",
    "category": "commonSense",
    "topic": "인문",
    "difficulty": "easy",
    "isBoss": false,
    "question": "‘나는 생각한다, 고로 존재한다’로 유명한 철학자는?",
    "options": [
      "칸트",
      "데카르트",
      "니체",
      "흄"
    ],
    "correctAnswer": 2,
    "explanation": "데카르트는 의심하는 자신의 존재에서 확실성을 찾았다.",
    "npcTaunt": "생각은 하신 거죠?"
  },
  {
    "id": "CS027",
    "category": "commonSense",
    "topic": "인문",
    "difficulty": "normal",
    "isBoss": false,
    "question": "동굴의 비유가 나오는 플라톤의 저서는?",
    "options": [
      "향연",
      "파이돈",
      "국가",
      "변명"
    ],
    "correctAnswer": 3,
    "explanation": "〈국가〉 7권에서 동굴 속 그림자로 인식의 한계를 설명한다.",
    "npcTaunt": "그림자만 보고 찍으셨네."
  },
  {
    "id": "CS028",
    "category": "commonSense",
    "topic": "인문",
    "difficulty": "normal",
    "isBoss": false,
    "question": "최대 다수의 최대 행복과 가장 관련 깊은 사상은?",
    "options": [
      "금욕주의",
      "회의주의",
      "실존주의",
      "공리주의"
    ],
    "correctAnswer": 4,
    "explanation": "공리주의는 행위가 낳는 행복과 효용을 중시한다.",
    "npcTaunt": "지금 행복한 건 저뿐인가 봐요."
  },
  {
    "id": "CS029",
    "category": "commonSense",
    "topic": "인문",
    "difficulty": "hard",
    "isBoss": false,
    "question": "‘무지의 베일’을 정의의 원칙을 선택하는 장치로 쓴 철학자는?",
    "options": [
      "존 롤스",
      "로버트 노직",
      "존 로크",
      "토머스 홉스"
    ],
    "correctAnswer": 1,
    "explanation": "자신의 사회적 위치를 모르는 상태에서 원칙을 고르게 한다.",
    "npcTaunt": "베일을 너무 깊게 쓰셨는데요."
  },
  {
    "id": "CS030",
    "category": "commonSense",
    "topic": "인문",
    "difficulty": "hard",
    "isBoss": true,
    "question": "칸트가 말한 ‘선험적 종합판단’의 예는?",
    "options": [
      "모든 총각은 미혼이다",
      "7+5=12",
      "이 사과는 시다",
      "이 책상은 갈색이다"
    ],
    "correctAnswer": 2,
    "explanation": "칸트는 산술 명제를 경험에 의존하지 않으면서 개념 분석을 넘어서는 판단으로 봤다.",
    "npcTaunt": "덧셈보다 칸트가 문제였죠?"
  },
  {
    "id": "CS031",
    "category": "commonSense",
    "topic": "생활",
    "difficulty": "easy",
    "isBoss": false,
    "question": "두부의 주원료는?",
    "options": [
      "밀",
      "보리",
      "콩",
      "쌀"
    ],
    "correctAnswer": 3,
    "explanation": "콩을 갈아 만든 두유를 응고시킨다.",
    "npcTaunt": "두부 멘탈도 원재료는 알아야죠."
  },
  {
    "id": "CS032",
    "category": "commonSense",
    "topic": "생활",
    "difficulty": "normal",
    "isBoss": false,
    "question": "문어의 심장은 몇 개일까?",
    "options": [
      "1개",
      "2개",
      "8개",
      "3개"
    ],
    "correctAnswer": 4,
    "explanation": "아가미로 혈액을 보내는 심장 둘과 온몸으로 보내는 심장 하나가 있다.",
    "npcTaunt": "다리까지 세셨나요?"
  },
  {
    "id": "CS033",
    "category": "commonSense",
    "topic": "생활",
    "difficulty": "normal",
    "isBoss": false,
    "question": "‘사흘 뒤’는 며칠 뒤일까?",
    "options": [
      "3일",
      "4일",
      "5일",
      "6일"
    ],
    "correctAnswer": 1,
    "explanation": "하루, 이틀, 사흘, 나흘 순이다.",
    "npcTaunt": "약속 하루 늦게 오실 분이네."
  },
  {
    "id": "CS034",
    "category": "commonSense",
    "topic": "생활",
    "difficulty": "hard",
    "isBoss": false,
    "question": "빵 반죽에서 효모가 발효하며 만들어 반죽을 부풀리는 기체는?",
    "options": [
      "질소",
      "이산화탄소",
      "산소",
      "수소"
    ],
    "correctAnswer": 2,
    "explanation": "발효로 생긴 이산화탄소가 반죽 속 기포를 키운다.",
    "npcTaunt": "자신감만 부풀었네요."
  },
  {
    "id": "CS035",
    "category": "commonSense",
    "topic": "생활",
    "difficulty": "hard",
    "isBoss": true,
    "question": "같은 양의 물을 뚜껑 없이 끓일 때 고산지대에서 달걀이 익는 데 더 오래 걸리는 이유는?",
    "options": [
      "끓는점이 높아서",
      "기압이 높아서",
      "끓는점이 낮아서",
      "물의 비열이 0이 돼서"
    ],
    "correctAnswer": 3,
    "explanation": "고도가 높으면 기압이 낮아져 물이 더 낮은 온도에서 끓는다.",
    "npcTaunt": "끓는다고 다 100도는 아니죠."
  },
  {
    "id": "CS036",
    "category": "commonSense",
    "topic": "잡학",
    "difficulty": "easy",
    "isBoss": false,
    "question": "넬슨 만델라가 실제로 세상을 떠난 해는?",
    "options": [
      "1985년",
      "1990년",
      "1994년",
      "2013년"
    ],
    "correctAnswer": 4,
    "explanation": "만델라는 1994년 남아공 대통령이 됐고 2013년에 사망했다.",
    "npcTaunt": "기억이 다른 세계선에서 왔어요?"
  },
  {
    "id": "CS037",
    "category": "commonSense",
    "topic": "잡학",
    "difficulty": "normal",
    "isBoss": false,
    "question": "기본형 피카츄의 꼬리에서 갈색인 부분은?",
    "options": [
      "몸통과 닿는 뿌리",
      "끝부분",
      "전체",
      "가운데 가로줄"
    ],
    "correctAnswer": 1,
    "explanation": "꼬리 뿌리가 갈색이다. 검은색은 귀 끝에 있다.",
    "npcTaunt": "귀랑 꼬리 레이어 바꾸셨죠?",
    "sourceUrl": "https://news.uchicago.edu/story/visual-mandela-effect-false-memories-psychology-neuroscience-pikachu-mr-monopoly-waldo"
  },
  {
    "id": "CS038",
    "category": "commonSense",
    "topic": "잡학",
    "difficulty": "normal",
    "isBoss": false,
    "question": "고전 모노폴리 마스코트의 얼굴에 실제로 있는 것은?",
    "options": [
      "외알안경",
      "흰 콧수염",
      "검은 안대",
      "둥근 뿔테안경"
    ],
    "correctAnswer": 2,
    "explanation": "흰 콧수염은 있지만 외알안경은 없다.",
    "npcTaunt": "안경은 직접 그려 넣으셨나 봐요.",
    "sourceUrl": "https://news.uchicago.edu/story/visual-mandela-effect-false-memories-psychology-neuroscience-pikachu-mr-monopoly-waldo"
  },
  {
    "id": "CS039",
    "category": "commonSense",
    "topic": "잡학",
    "difficulty": "hard",
    "isBoss": false,
    "question": "그림책 〈호기심 많은 조지〉의 주인공에게 없는 것은?",
    "options": [
      "귀",
      "코",
      "꼬리",
      "손"
    ],
    "correctAnswer": 3,
    "explanation": "조지는 꼬리가 없는 모습으로 그려진다.",
    "npcTaunt": "기억 속에서 꼬리가 자랐네요.",
    "sourceUrl": "https://news.uchicago.edu/story/visual-mandela-effect-false-memories-psychology-neuroscience-pikachu-mr-monopoly-waldo"
  },
  {
    "id": "CS040",
    "category": "commonSense",
    "topic": "잡학",
    "difficulty": "hard",
    "isBoss": true,
    "question": "프루트 오브 더 룸 로고에 관한 시각적 만델라 효과 연구에서 사람들이 과일 뒤에 잘못 그려 넣은 대표적 물체는?",
    "options": [
      "은색 포크",
      "유리병",
      "나무 도마",
      "뿔 모양 바구니"
    ],
    "correctAnswer": 4,
    "explanation": "과일 뒤에 풍요의 뿔이 있었다고 잘못 기억하는 사례가 알려져 있다.",
    "npcTaunt": "기억력보다 상상력이 좋으시네요.",
    "sourceUrl": "https://news.uchicago.edu/story/visual-mandela-effect-false-memories-psychology-neuroscience-pikachu-mr-monopoly-waldo"
  },
  {
    "id": "CS041",
    "category": "commonSense",
    "topic": "네트워크",
    "difficulty": "easy",
    "isBoss": false,
    "question": "TCP와 달리 연결 수립 절차 없이 데이터그램을 보내며, 자체적으로 재전송과 도착 순서를 보장하지 않는 전송 프로토콜은?",
    "options": [
      "UDP",
      "TCP",
      "HTTP/2",
      "DNS"
    ],
    "correctAnswer": 1,
    "explanation": "UDP 자체에는 유실 복구와 순서 보장 기능이 없다. 필요하면 게임에서 따로 구현한다.",
    "npcTaunt": "패킷이랑 정답이 같이 사라졌네요.",
    "sourceUrl": "https://www.rfc-editor.org/rfc/rfc768.html"
  },
  {
    "id": "CS042",
    "category": "commonSense",
    "topic": "네트워크",
    "difficulty": "normal",
    "isBoss": false,
    "question": "일반적인 TCP 연결 수립의 세 단계는?",
    "options": [
      "ACK→SYN→FIN",
      "SYN→SYN+ACK→ACK",
      "SYN→ACK→FIN",
      "FIN→SYN+ACK→ACK"
    ],
    "correctAnswer": 2,
    "explanation": "먼저 SYN을 보내고 상대가 SYN과 ACK로 응답한 뒤 마지막 ACK를 보낸다.",
    "npcTaunt": "만나자마자 FIN부터 날리시네.",
    "sourceUrl": "https://www.rfc-editor.org/rfc/rfc9293.html"
  },
  {
    "id": "CS043",
    "category": "commonSense",
    "topic": "네트워크",
    "difficulty": "normal",
    "isBoss": false,
    "question": "일반 DNS 서버가 기본적으로 사용하는 포트와 전송 프로토콜은?",
    "options": [
      "53번 UDP만",
      "53번 TCP만",
      "53번 TCP와 UDP",
      "443번 UDP만"
    ],
    "correctAnswer": 3,
    "explanation": "일반 DNS는 53번에서 UDP와 TCP를 모두 사용한다.",
    "npcTaunt": "UDP만 외우고 다음 장 넘기셨죠?",
    "sourceUrl": "https://www.rfc-editor.org/rfc/rfc1035.html"
  },
  {
    "id": "CS044",
    "category": "commonSense",
    "topic": "네트워크",
    "difficulty": "hard",
    "isBoss": false,
    "question": "TCP로 10바이트씩 두 번 보냈다. 수신 측에서 한 번에 20바이트를 읽었다. 무슨 일일까?",
    "options": [
      "패킷 중복 오류",
      "UDP로 자동 전환",
      "체크섬 검증 실패",
      "정상적인 바이트 스트림 동작"
    ],
    "correctAnswer": 4,
    "explanation": "TCP는 바이트 순서를 보장하지만 송신 호출의 경계는 유지하지 않는다.",
    "npcTaunt": "택배 두 박스로 보냈다고 두 번 읽어야 해요?",
    "sourceUrl": "https://www.rfc-editor.org/rfc/rfc9293.html"
  },
  {
    "id": "CS045",
    "category": "commonSense",
    "topic": "네트워크",
    "difficulty": "hard",
    "isBoss": true,
    "question": "TCP 수신 측은 1001번 바이트부터 기다린다. 1001~1100은 유실되고 1101~1200만 도착했다. 누적 ACK 번호는?",
    "options": [
      "1001",
      "1100",
      "1101",
      "1201"
    ],
    "correctAnswer": 1,
    "explanation": "누적 ACK는 다음에 필요한 첫 바이트 번호다. 1001부터 빈 구간이 남아 있다.",
    "npcTaunt": "앞에 백 바이트는 누가 대신 받아줬어요?",
    "sourceUrl": "https://www.rfc-editor.org/rfc/rfc9293.html"
  }
];

// 서로 다른 분야에서 4문제 + 보스 1문제
export function drawCommonSenseQuiz(): CommonSenseQuestion[] {
  const used = new Set<string>();
  return [false, false, false, false, true].map(boss => {
    const pool = commonSenseQuestions.filter(item =>
      item.isBoss === boss && !used.has(item.topic)
    );
    const item = pool[Math.floor(Math.random() * pool.length)];
    if (!item) throw new Error("종합상식 문제 부족");
    used.add(item.topic);
    const q = structuredClone(item);
    const choices = q.options.map((label, i) => ({label, correct: i+1 === q.correctAnswer}));
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [choices[i], choices[j]] = [choices[j]!, choices[i]!];
    }
    q.options = choices.map(c => c.label) as CommonSenseQuestion["options"];
    q.correctAnswer = (choices.findIndex(c => c.correct) + 1) as CommonSenseQuestion["correctAnswer"];
    return q;
  });
}



