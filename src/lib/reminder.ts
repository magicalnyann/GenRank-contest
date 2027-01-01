import { SITE_NAME, SITE_URL } from "@/lib/site";

/* ========================================
   최애뺏기! - 새 순위가 나오는 날 알림

   GenRank.com 의 새 주간은 일요일 새벽(한국 시간)에 확정되고,
   이 게임은 그날 새벽 3시에 받아 온다. (vercel.json 의 crons)
   그래서 일요일 오전 10시에 울리는 주간 일정을 캘린더에 넣어 준다.
   서버가 따로 보내는 알림이 아니라서 연락처를 받지 않는다.
======================================== */

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const KST_OFFSET_MS = 9 * HOUR_MS;

/* 알림이 울리는 시각 (한국 시간) */
const REMINDER_HOUR = 10;
const DURATION_MS = 15 * 60 * 1000;

const SUMMARY = `${SITE_NAME} 새 순위로 다시 대결`;

const DESCRIPTION =
  "GenRank.com의 새 주간 AI 추천 순위가 나왔습니다. 상대의 첫마디, 시작 설득력, 부를 수 있는 AI가 지난주와 달라졌는지 확인해 보세요.";

/* 다음 일요일 오전 10시(한국 시간). 일요일 10시 전이면 그날이다. */
export function nextReminderAt(now: number): Date {
  const kst = new Date(now + KST_OFFSET_MS);

  let days = (7 - kst.getUTCDay()) % 7;
  if (days === 0 && kst.getUTCHours() >= REMINDER_HOUR) days = 7;

  return new Date(
    Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) +
      days * DAY_MS +
      REMINDER_HOUR * HOUR_MS -
      KST_OFFSET_MS
  );
}

/* 20270103T010000Z */
function stamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/* 쉼표, 쌍반점, 줄바꿈은 iCalendar 에서 뜻이 있는 글자다. */
function escapeText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/([,;])/g, "\\$1");
}

/* 한 줄은 75바이트까지다. 한글이 잘리지 않게 글자 단위로 접는다. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  const rows: string[] = [];

  let row = "";
  let size = 0;

  for (const char of line) {
    const bytes = encoder.encode(char).length;

    /* 이어지는 줄은 맨 앞의 빈칸 한 바이트를 포함해 센다. */
    if (size + bytes > 75) {
      rows.push(row);
      row = " ";
      size = 1;
    }

    row += char;
    size += bytes;
  }

  rows.push(row);

  return rows.join("\r\n");
}

/* 캘린더에 넣는 파일 (.ics). 매주 일요일에 되풀이한다. */
export function reminderCalendar(now: number): string {
  const start = nextReminderAt(now);

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//choeae-ppaetgi//weekly-rank//KO",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:weekly-rank@${new URL(SITE_URL).hostname}`,
    `DTSTAMP:${stamp(new Date(now))}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(new Date(start.getTime() + DURATION_MS))}`,
    "RRULE:FREQ=WEEKLY",
    `SUMMARY:${escapeText(SUMMARY)}`,
    `DESCRIPTION:${escapeText(`${DESCRIPTION}\n${SITE_URL}/`)}`,
    `URL:${SITE_URL}/`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText(SUMMARY)}`,
    "TRIGGER:PT0S",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}

/* 보고 있는 순위의 다음 주 일요일 오전 10시(한국 시간).
   weekStart 는 그 주를 시작하는 일요일, YYYY-MM-DD */
export function reminderAfterWeek(weekStart: string): Date {
  return new Date(
    Date.parse(`${weekStart}T00:00:00Z`) +
      7 * DAY_MS +
      REMINDER_HOUR * HOUR_MS -
      KST_OFFSET_MS
  );
}

/* 파일을 받지 않고 구글 캘린더에 바로 넣는 주소 */
export function googleCalendarUrl(start: Date): string {
  const end = new Date(start.getTime() + DURATION_MS);

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: SUMMARY,
    dates: `${stamp(start)}/${stamp(end)}`,
    details: `${DESCRIPTION}\n${SITE_URL}/`,
    recur: "RRULE:FREQ=WEEKLY",
  });

  return `https://calendar.google.com/calendar/render?${params}`;
}
