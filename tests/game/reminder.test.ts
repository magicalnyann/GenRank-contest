import { describe, expect, it } from "vitest";

import {
  googleCalendarUrl,
  nextReminderAt,
  reminderAfterWeek,
  reminderCalendar,
} from "@/lib/reminder";

const at = (text: string) => Date.parse(text);

describe("새 순위가 나오는 날 알림", () => {
  it("다음 일요일 오전 10시(한국 시간)를 고른다", () => {
    /* 2027-01-01 은 금요일 */
    expect(nextReminderAt(at("2027-01-01T17:00:00+09:00")).toISOString()).toBe(
      "2027-01-03T01:00:00.000Z"
    );
  });

  it("일요일 10시 전이면 그날, 지났으면 다음 주다", () => {
    expect(nextReminderAt(at("2027-01-03T09:59:00+09:00")).toISOString()).toBe(
      "2027-01-03T01:00:00.000Z"
    );
    expect(nextReminderAt(at("2027-01-03T10:00:00+09:00")).toISOString()).toBe(
      "2027-01-10T01:00:00.000Z"
    );
  });

  it("한국 시간으로 날짜가 바뀐 토요일 밤(UTC)도 일요일로 센다", () => {
    expect(nextReminderAt(at("2027-01-02T16:30:00Z")).toISOString()).toBe(
      "2027-01-03T01:00:00.000Z"
    );
  });

  it("보고 있는 순위의 다음 주 일요일을 고른다", () => {
    expect(reminderAfterWeek("2026-12-27").toISOString()).toBe(
      "2027-01-03T01:00:00.000Z"
    );
  });

  it("매주 되풀이하는 일정 파일을 만든다", () => {
    const calendar = reminderCalendar(at("2027-01-01T17:00:00+09:00"));
    const lines = calendar.split("\r\n");

    expect(lines[0]).toBe("BEGIN:VCALENDAR");
    expect(lines).toContain("DTSTART:20270103T010000Z");
    expect(lines).toContain("DTEND:20270103T011500Z");
    expect(lines).toContain("RRULE:FREQ=WEEKLY");
    expect(lines).toContain("BEGIN:VALARM");
    expect(lines.at(-2)).toBe("END:VCALENDAR");
    expect(calendar.endsWith("\r\n")).toBe(true);
  });

  it("한 줄이 75바이트를 넘지 않게 접고, 이으면 원래 글이 된다", () => {
    const calendar = reminderCalendar(at("2027-01-01T17:00:00+09:00"));
    const encoder = new TextEncoder();

    for (const line of calendar.split("\r\n")) {
      expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
    }

    const unfolded = calendar.replace(/\r\n /g, "");

    expect(unfolded).toContain("SUMMARY:최애뺏기! 새 순위로 다시 대결");
    expect(unfolded).toMatch(
      /DESCRIPTION:GenRank\.com의 새 주간 AI 추천 순위가 나왔습니다\..+\\nhttps?:\/\//
    );

    /* 쉼표는 값을 나누는 글자라서 앞에 역슬래시를 붙인다. */
    expect(unfolded).toContain("상대의 첫마디\\, 시작 설득력\\, 부를 수 있는 AI");
  });

  it("구글 캘린더에 바로 넣는 주소를 만든다", () => {
    const url = new URL(googleCalendarUrl(reminderAfterWeek("2026-12-27")));

    expect(url.origin + url.pathname).toBe(
      "https://calendar.google.com/calendar/render"
    );
    expect(url.searchParams.get("dates")).toBe(
      "20270103T010000Z/20270103T011500Z"
    );
    expect(url.searchParams.get("recur")).toBe("RRULE:FREQ=WEEKLY");
  });
});
