/* ========================================
   최애뺏기! - 주인공 데이터
   src/data/taboos/player.ts
======================================== */

/* ========================================
   1. 사회생활 성적표
======================================== */

export const SOCIAL_ACHIEVEMENTS = [
  {
    id: "SOCIAL_01",
    title: "눈치 좀 챙겨!",
    target: 10,
    category: "discovery",
    icon: "🥉",
    color: "#FF9955",
    description: "역린 10종 발견",
  },
  {
    id: "SOCIAL_02",
    title: "인간관계 파괴자",
    target: 20,
    category: "discovery",
    icon: "🥈",
    color: "#D5D9ED",
    description: "역린 20종 발견",
  },
  {
    id: "SOCIAL_03",
    title: "지뢰밭의 파수꾼",
    target: 30,
    category: "discovery",
    icon: "🥇",
    color: "#FFD600",
    description: "역린 30종 발견",
  },
  {
    id: "SOCIAL_04",
    title: "사회생활 불가능",
    target: 37,
    category: "discovery",
    icon: "💎",
    color: "#00E5FF",
    description: "역린 37종 발견",
  },
  {
    id: "SOCIAL_05",
    title: "인간실격 짐승합격!",
    target: 50,
    category: "trigger",
    icon: "👑",
    color: "#FF4081",
    description: "중복 포함 역린 누적 50회 발동",
  },
] as const;


/* ========================================
   2. 주인공 엔딩
======================================== */

export const PLAYER_ENDINGS = [

  /* ========================================
     No.029 — 노멀 엔딩
  ======================================== */

  {
    id: "player_normal",
    collectionNumber: 29,

    title: "평범한 회사원입니다",
    type: "노멀 엔딩",

    achievementTitle: "월급의 노예",

    condition: "7명 전원 설득 성공",

    imagePath: "/images/endings/player_normal.webp",
    bgm: "nomalED.mp3",

    description:
      "일곱 명의 취향을 바꾸는 데 성공했다.\n\n누군가는 평생 고집하던 브랜드를 바꿨고, 누군가는 자신의 신념마저 내려놓았다.\n\n돌이켜보면 참 대단한 일을 해낸 것 같다. \n어쩌면 내게는 사람의 마음을 움직이는 특별한 재능이 있는지도 모르겠다...,\n\n그런 생각을 하며 퇴근길 지하철에서 무심코 휴대폰을 켰다.\n\n「내일 아침 회의 자료 준비 부탁드립니다.」\n\n……아.\n\n일곱 명의 취향을 바꾸고도 정작 내 인생은 조금도 바뀌지 않았다.\n\n차창에 비친 지친 얼굴을 바라보며 깊은 한숨을 내쉬었다.\n\n그래, 나는 세상을 바꾸는 위대한 설득가가 아니다.\n\n그저 내일도 출근해야 하는 평범한 회사원이다.",
  },


  /* ========================================
     No.030 — 진 엔딩
  ======================================== */

  {
    id: "player_true",
    collectionNumber: 30,

    title: "너의 최애를 뺏으러 왔다",
    type: "진 엔딩",

    achievementTitle: "최애 약탈자",

    condition: "7명 클리어 및 역린 37종 발견",

    imagePath: "/images/endings/player_true.webp",
    bgm: "trueED.mp3",

    description:
      "일곱 명의 최애를 빼앗은 그는 새로운 목표를 발견했다.\n\n“남자라면 역시 연방보단 지온이죠~ 자쿠나 사자비도 좋지만 큼큼…….”\n\n 은근슬쩍 헛기침을 삼킨 그가 의미심장한 미소와 함께 입을 열었다.\n\n“혹시…… 앗가이라고 들어보셨나요?”\n\nTo be continued...?",
  },


  /* ========================================
     No.031 — 배드 엔딩
  ======================================== */

  {
    id: "player_bad",
    collectionNumber: 31,

    title: "모두가 나를 싫어한다",
    type: "배드 엔딩",

    achievementTitle: "자발적 아웃사이더",

    condition: "7명 전원 특수 엔딩 수집",

    imagePath: "/images/endings/player_bad.webp",
    bgm: "badED.mp3",

    description:
      "일곱 명의 취향을 알아냈다.\n일곱 명의 약점도 알아냈다.\n\n누구보다 그들을 잘 이해하고 있다고 생각했다.\n\n적어도 오늘 퇴근길에 우연히 그 광경을 목격하기 전까지는...\n\n유리창 너머로 익숙한 얼굴들이 보였다. \n평소에는 서로 말 한마디 섞지 않던 사람들까지 한데 모여 웃고 떠들고 있었다.\n\n그러고 보니 오늘따라 다들 퇴근이 빨랐다.\n\n혹시나 싶어 단체 채팅방을 확인하니 마지막 메시지는 사흘 전, 내가 보낸 것이었다.\n\n “다들 바뀐 취향에는 좀 적응되셨나요? 제가 골라드린 게 훨씬 낫죠? ㅋㅋㅋ”\n\n 조용히 휴대폰을 내려놓고 차갑게 식은 편의점 도시락을 한술 떴다.\n\n그리고 마침내 일곱 명 모두가 좋아하는 것을 알아냈다.\n\n내가 없는 회식이었다.",
  },


  /* ========================================
     No.032 — 히든 엔딩
  ======================================== */

  {
    id: "player_hidden",
    collectionNumber: 32,

    title: "당신의 최애는?",
    type: "히든 엔딩",

    achievementTitle: "역지사지",

    condition: "히든 엔딩 7개 수집",

    imagePath: "/images/endings/player_hidden.webp",
    bgm: "secretED.wav",

    description:
      "쾅!\n\n등 뒤에서 무거운 문이 닫혔다.\n\n눈부신 조명 아래, 익숙한 일곱 개의 얼굴이 나를 내려다보고 있었다.\n\n“어째서 그걸 좋아하는 겐가?”\n\n“객관적인 근거는 있으시고요?”\n\n“설마…… 그냥 취향이라는 말로 넘어가려는 건 아니겠죠?”\n\n어디선가 들어본 말들이다.\n전부 내가 그들에게 했던 말이었다.\n\n식은땀이 등줄기를 타고 흘렀다.\n\n“잠깐만요. 그건 개인의 취향이잖아요!”\n\n순간, 회의실에 기분 나쁜 침묵이 흘렀다.\n\n“……그 말을 자네가 하는군.”\n\n일곱 명이 동시에 미소 지었다.\n\n“그래서 자네의 최애는 뭔가?”\n\n남은 설득 기회, 단 한 번.",
  },


  /* ========================================
     No.033 — 스페셜 엔딩
  ======================================== */

  {
    id: "player_special",
    collectionNumber: 33,

    title: "허생의 예토전생",
    type: "스페셜 엔딩",

    achievementTitle: "수요의 지배자",

    condition: "캐릭터 엔딩 28개 수집",

    imagePath: "/images/endings/player_special.webp",
    bgm: "heosaengED.wav",

    description:
      "허생은 과일을 매점매석했다.\n나는 사람들의 취향을 매점매석했다.\n\n이 과장에게서 투자의 원리를, 정 사원에게서 여론을 움직이는 법을 배웠다.\n\n최 대리에게서는 입소문을, 명품애호가 에게서는 희소성의 가치를, \n콘솔 게이머에게서는 수집욕을 배웠다.\n\n박 차장에게서는 정보의 중요성을, 김 부장에게서는 맹목적인 충성심의 가치를 깨달았다.\n\n그 모든 것을 돈으로 바꾸는 데는 그리 오랜 시간이 걸리지 않았다.\n로또가 부럽지 않았다.\n\n이튿날, 그의 책상 위에는 사직서 한 장조차 남아 있지 않았다.\n\n다만 모니터에 한 문장이 적혀 있었으니 \n\n「수요를 지배하는 자가 시장을 지배한다.」\n\n이후 그를 보았다는 이는 아무도 없었다.",
  },


  /* ========================================
     No.034 — 업적 엔딩
  ======================================== */

  {
    id: "player_beastED",
    collectionNumber: 34,

    title: "인간실격 짐승합격!",
    type: "업적 엔딩",

    achievementTitle: "인간실격 짐승합격!",

    condition: "역린 누적 100회 발동",

    imagePath: "/images/endings/player_beastED.webp",
    bgm: "beastED.wav",

    description:
      "인간관계에 지쳤다. 사회생활에도 지쳤다.\n\n무려 100번이나 남의 신경을 긁은 끝에 나는 회사에서 쫓겨났다.\n\n그러던 어느 날, 눈에 들어온 구인 광고 하나.\n\n「학력 무관, 경력 무관, 사회성 불필요, 숙식 제공」\n\n드디어 나를 있는 그대로 받아주는 직장을 찾았다.\n\n출근 첫날부터 바나나도 주고 낮잠도 마음껏 자게 해줬다.\n\n다만 한 가지 신경 쓰이는 점이 있다면, 철창 너머로 익숙한 일곱 명의 얼굴이 보인다는 것이다.\n\n그제야 우리 앞에 붙어 있는 안내문이 눈에 들어왔다.\n\n「분류 : 영장목 인간과」\n「특징 : 타인의 신경을 긁으며 살아감」\n\n「주의 : 절대로 말을 걸지 마시오.」",
  },
] as const;


/* ========================================
   3. 타입 정의
======================================== */

export type PlayerEnding =
  (typeof PLAYER_ENDINGS)[number];

export type PlayerEndingId =
  PlayerEnding["id"];

export type SocialAchievement =
  (typeof SOCIAL_ACHIEVEMENTS)[number];