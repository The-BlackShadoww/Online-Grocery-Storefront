import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  checkSlot,
  countBookings,
  describeSlot,
  describeTime,
  listSlots,
  nextFreeSlot,
} from "./slots";

/** A moment in Dhaka on 18 Dec 2026 (a Friday). "+06:00" means Dhaka time. */
const dhaka = (time: string, date = "2026-12-18") => new Date(`${date}T${time}:00+06:00`);

const originalTimeZone = process.env.TZ;
afterAll(() => {
  if (originalTimeZone === undefined) delete process.env.TZ;
  else process.env.TZ = originalTimeZone;
});

// The same tests run three times, with the computer set to a different time
// zone each time. The answers must not change: slots always use Dhaka time.
describe.each([
  { timeZone: "UTC", offset: 0 },
  { timeZone: "Asia/Dhaka", offset: -360 },
  { timeZone: "America/Los_Angeles", offset: 480 },
])("with the computer's time zone set to $timeZone", ({ timeZone, offset }) => {
  beforeAll(() => {
    process.env.TZ = timeZone;
  });

  it("really is in that time zone", () => {
    // getTimezoneOffset is in minutes behind UTC, so Dhaka (UTC+6) is -360.
    expect(new Date("2026-12-18T00:00:00Z").getTimezoneOffset()).toBe(offset);
  });

  it("makes 13 one-hour slots a day, from 9–10 AM to 9–10 PM", () => {
    const slots = listSlots(dhaka("00:30"));
    const today = slots.filter((slot) => slot.day === "Today");
    expect(today).toHaveLength(13);
    expect(today[0]).toMatchObject({ id: "2026-12-18T09", date: "Fri 18 Dec", time: "9–10 AM" });
    expect(today[12]).toMatchObject({ id: "2026-12-18T21", time: "9–10 PM" });
    expect(slots.filter((slot) => slot.day === "Tomorrow")).toHaveLength(13);
  });

  it("lets a slot start exactly 2 hours from now, but not sooner", () => {
    expect(listSlots(dhaka("07:00"))[0].time).toBe("9–10 AM");
    expect(listSlots(dhaka("07:01"))[0].time).toBe("10–11 AM");
  });

  it("has no slots left today after 7 PM", () => {
    expect(listSlots(dhaka("19:00"))[0]).toMatchObject({ day: "Today", time: "9–10 PM" });
    expect(listSlots(dhaka("19:01"))[0]).toMatchObject({
      day: "Tomorrow",
      id: "2026-12-19T09",
      date: "Sat 19 Dec",
    });
  });

  it("uses Dhaka's date just after midnight, while UTC is still on yesterday", () => {
    // 1 AM on 18 Dec in Dhaka is 7 PM on 17 Dec in UTC.
    const slots = listSlots(dhaka("01:00"));
    expect(slots[0].id).toBe("2026-12-18T09");
    expect(slots.at(-1)?.id).toBe("2026-12-19T21");
  });

  it("moves on to the next month and year", () => {
    const slots = listSlots(dhaka("23:00", "2026-12-31"));
    expect(slots[0]).toMatchObject({ day: "Tomorrow", id: "2027-01-01T09", date: "Fri 1 Jan" });
  });

  it("shows a slot with 3 orders as full instead of hiding it", () => {
    const slots = listSlots(dhaka("07:00"), { "2026-12-18T10": 3, "2026-12-18T11": 2 });
    const placesLeft = (id: string) => slots.find((slot) => slot.id === id)?.placesLeft;
    expect(placesLeft("2026-12-18T09")).toBe(3);
    expect(placesLeft("2026-12-18T10")).toBe(0);
    expect(placesLeft("2026-12-18T11")).toBe(1);
  });

  it("checks the slot again when an order is placed", () => {
    const now = dhaka("07:30");
    const bookings = { "2026-12-18T10": 3 };
    expect(checkSlot("2026-12-18T11", now, bookings)).toBe("ok");
    expect(checkSlot("2026-12-18T10", now, bookings)).toBe("full");
    expect(checkSlot("2026-12-18T09", now, bookings)).toBe("unavailable"); // starts in 1½ hours
    expect(checkSlot("2026-12-18T22", now, bookings)).toBe("unavailable"); // after 10 PM
    expect(checkSlot("2026-12-20T10", now, bookings)).toBe("unavailable"); // not today or tomorrow
  });

  it("offers the next free slot when one fills up", () => {
    const slots = listSlots(dhaka("07:00"), { "2026-12-18T10": 3, "2026-12-18T11": 3 });
    expect(nextFreeSlot(slots)?.id).toBe("2026-12-18T09"); // the earliest free slot
    expect(nextFreeSlot(slots, "2026-12-18T10")?.id).toBe("2026-12-18T12"); // skips full 11 AM
    expect(nextFreeSlot(slots, "2026-12-19T21")?.id).toBe("2026-12-18T09"); // none later
    expect(nextFreeSlot([])).toBeUndefined();
  });

  it("describes a saved slot with its full date", () => {
    expect(describeSlot("2026-12-18T11")).toBe("Fri 18 Dec, 11 AM–12 PM");
    expect(describeSlot("2026-12-19T12")).toBe("Sat 19 Dec, 12–1 PM");
  });

  it("writes when an order was placed in Dhaka time", () => {
    expect(describeTime(new Date("2026-12-18T08:31:05Z"))).toBe("Fri 18 Dec, 2:31 PM");
    // 6:05 PM in UTC is already after midnight in Dhaka.
    expect(describeTime(new Date("2026-12-18T18:05:00Z"))).toBe("Sat 19 Dec, 12:05 AM");
  });
});

describe("countBookings", () => {
  it("counts the saved orders in each slot", () => {
    const orders = [
      { slotId: "2026-12-18T10" },
      { slotId: "2026-12-18T10" },
      { slotId: "2026-12-19T09" },
    ];
    expect(countBookings(orders)).toEqual({ "2026-12-18T10": 2, "2026-12-19T09": 1 });
    expect(countBookings([])).toEqual({});
  });
});
