import { describe, expect, it } from "vitest";
import { eventTime, isPastEventDate, longDate, shortDate, sortEvents } from "./events";

const night = new Date("2026-12-31T18:00+03:00");

describe("event dates", () => {
  it("formats in Nairobi time for every visitor", () => {
    expect(shortDate(night)).toBe("Thu 31 Dec 2026");
    expect(longDate(night)).toBe("Thursday, 31 December 2026");
    expect(eventTime(night)).toBe("6:00 PM EAT");
  });

  it("keeps an event current until its Nairobi day ends", () => {
    expect(isPastEventDate(night, new Date("2026-12-31T23:59+03:00"))).toBe(false);
    expect(isPastEventDate(night, new Date("2027-01-01T00:01+03:00"))).toBe(true);
  });

  it("treats a missing date as past", () => {
    expect(isPastEventDate(null)).toBe(true);
    expect(isPastEventDate(new Date("nonsense"))).toBe(true);
  });

  it("lists the next event first, then the most recent past ones", () => {
    const now = new Date("2026-12-20T12:00+03:00");
    const order = sortEvents(
      [
        { id: "old", date: "2026-12-04T20:00+03:00" },
        { id: "later", date: "2027-02-01T20:00+03:00" },
        { id: "recent", date: "2026-12-13T17:00+03:00" },
        { id: "next", date: "2026-12-31T18:00+03:00" },
      ],
      now,
    ).map(({ id }) => id);
    expect(order).toEqual(["next", "later", "recent", "old"]);
  });
});
