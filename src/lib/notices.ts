/* ========================================
   최애뺏기! - 느릴 때, 비었을 때, 실패했을 때 화면에 나오는 글

   영어로 된 브라우저 오류("Failed to fetch")나 숫자 코드를 보여 주지 않고,
   무슨 일이 있었고 무엇을 하면 되는지를 적는다.
   게임 화면과 첫 화면의 도움말이 같은 글을 쓰도록 한곳에 모아 둔다.
======================================== */

/* ---------- 느릴 때 ---------- */

/* 상대의 대답을 이만큼 기다리면 늦어지고 있다고 알린다. (WaitingLine) */
export const SLOW_AFTER_MS = 8_000;

export const SLOW_NOTICE =
  "평소보다 오래 걸리고 있습니다. 대답이 오지 않으면 다시 보낼 수 있게 알려 드립니다.";

/* 이만큼 기다려도 오지 않으면 그만 기다리고 [다시 보내기] 를 내놓는다. (gameStore) */
export const TIMEOUT_AFTER_MS = 60_000;

export const TIMEOUT_MESSAGE =
  "서버의 대답이 너무 늦어지고 있습니다. 다시 시도해 주세요.";

/* 랭킹, 도감, 결과, 내 기록은 이만큼만 기다리고 같은 글을 내놓는다. (api.ts) */
export const READ_TIMEOUT_AFTER_MS = 20_000;

/* 첫 화면에서 말을 걸고 게임 화면이 열리기를 기다릴 때 (FirstLine)
   쓴 말은 주소(?say=)에도 실려 가므로, 화면을 통째로 다시 받아도 입력창에 남는다. */
export const OPENING_NOTICE = "게임 화면을 여는 중입니다";

export const OPENING_SLOW_NOTICE =
  "평소보다 오래 걸리고 있습니다. 쓴 말은 그대로 들고 갑니다.";

/* ---------- 실패했을 때 ---------- */

export const OFFLINE_MESSAGE =
  "서버에 닿지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.";

export const BROKEN_MESSAGE =
  "서버의 대답을 읽지 못했습니다. 다시 시도해 주세요.";

/* 호스팅의 방화벽은 요청이 게임 서버에 닿기 전에 막는다. (429, JSON 이 아닌 글)
   1분 동안 막으므로 바로 다시 눌러도 소용이 없다. */
export const CROWDED_MESSAGE =
  "요청이 몰려 잠시 막혔습니다. 1분 뒤에 다시 시도해 주세요.";

/* 인터넷이 끊긴 채로 첫 화면에서 말을 걸었을 때 (FirstLine) */
export const OFFLINE_START_NOTICE =
  "인터넷에 연결되어 있지 않습니다. 연결한 뒤 다시 눌러 주세요. 쓴 말은 지워지지 않습니다.";

/* 0 으로 보이면 기록이 지워진 줄 안다. (스테이지 선택, 도감) */
export const NO_RECORD_NOTICE = "내 기록을 불러오지 못했습니다.";

/* ---------- 비었을 때 ---------- */

/* GenRank.com 에서 이번 주 데이터를 받지 못한 대결 (PlayScreen) */
export const NO_RANK_NOTICE =
  "이번 주 GenRank 순위를 받지 못했습니다. AI 지원군 없이 말로만 설득합니다.";

/* 그렇게 시작해서 끝난 판의 결과 화면 (ResultHero) */
export const NO_RANK_GAME_NOTICE =
  "GenRank 순위를 받지 못해 말로만 겨룬 판입니다.";

/* 순위판에 "?위"를 놓은 자리 옆에 (첫 화면의 첫 대결) */
export const NO_WEEK_NOTICE =
  "이번 주 순위를 아직 받지 못했습니다. 대결은 지금도 할 수 있습니다.";

/* 그 아래에서 픽셀 고양이가 하는 말 (첫 화면의 대결 목록, 스테이지 선택) */
export const NO_RANK_CATS = "GenRank 순위를 가져오지 못했다냥…";
export const NO_RANK_CATS_PLAY = "그래도 설득은 지금 할 수 있다냥!";

/* 이번 주 AI 답을 센 것이 들어갈 자리 (첫 화면) */
export const NO_ANSWERS_NOTICE = "AI의 대답을 가져오지 못했다냥…";

/* 새 순위가 나올 때가 지났는데 받지 못해 지난 순위를 보여 줄 때 (첫 화면, 스테이지 선택) */
export const OLD_WEEK_NOTICE =
  "이번 주 순위를 아직 받지 못해 지난번에 받은 순위를 보여 드립니다. 받는 대로 새 순위로 바뀝니다.";
