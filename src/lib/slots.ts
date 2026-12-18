// Delivery slot rules. Every time here is Dhaka time (UTC+6), whatever time
// zone the server or the phone is set to. We never read the computer's local
// time: we take the UTC clock and add 6 hours ourselves. Bangladesh has no
// daylight saving, so +6 hours is always right.

export const FIRST_SLOT_HOUR = 9; // the first slot is 9–10 AM
export const LAST_SLOT_END_HOUR = 22; // we don't deliver after 10 PM
export const SLOT_CAPACITY = 3; // orders per slot
export const MIN_HOURS_AHEAD = 2; // a slot must start at least 2 hours from now

const HOUR = 60 * 60 * 1000; // in milliseconds
const DAY = 24 * HOUR;
const DHAKA_OFFSET = 6 * HOUR;
const DAYS = ["Today", "Tomorrow"] as const;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type Slot = {
  /** Dhaka date and start hour, e.g. "2026-12-18T09". Sorting ids as text sorts them by time. */
  id: string;
  day: (typeof DAYS)[number];
  /** e.g. "Fri 18 Dec" */
  date: string;
  /** e.g. "9–10 AM" */
  time: string;
  /** 0 means the slot is full. */
  placesLeft: number;
};

/** How many orders each slot already has, by slot id. */
export type Bookings = Record<string, number>;

/** Counts the orders in each slot, e.g. { "2026-12-18T09": 2 }. */
export function countBookings(orders: { slotId: string }[]): Bookings {
  const bookings: Bookings = {};
  for (const order of orders) {
    bookings[order.slotId] = (bookings[order.slotId] ?? 0) + 1;
  }
  return bookings;
}

/**
 * Every slot a customer can pick today and tomorrow, in time order.
 * Slots that start in less than 2 hours are left out. Full slots stay in the
 * list with placesLeft 0, so the page can show them as "Full".
 */
export function listSlots(now: Date, bookings: Bookings = {}): Slot[] {
  const earliestStart = now.getTime() + MIN_HOURS_AHEAD * HOUR;
  // Midnight at the start of today in Dhaka: move the clock to Dhaka time,
  // round down to a whole day, then move it back.
  const todayStart = Math.floor((now.getTime() + DHAKA_OFFSET) / DAY) * DAY - DHAKA_OFFSET;

  const slots: Slot[] = [];
  DAYS.forEach((day, dayIndex) => {
    for (let hour = FIRST_SLOT_HOUR; hour < LAST_SLOT_END_HOUR; hour++) {
      const startsAt = todayStart + dayIndex * DAY + hour * HOUR;
      if (startsAt < earliestStart) continue; // too soon

      // toISOString always prints UTC, so after adding 6 hours it prints
      // Dhaka's clock: "2026-12-18T09:00:00.000Z" becomes "2026-12-18T09".
      const id = new Date(startsAt + DHAKA_OFFSET).toISOString().slice(0, 13);
      slots.push({
        id,
        day,
        date: describeDate(id),
        time: describeHours(hour),
        placesLeft: Math.max(0, SLOT_CAPACITY - (bookings[id] ?? 0)),
      });
    }
  });
  return slots;
}

/** Whether an order can still use this slot right now. */
export function checkSlot(
  id: string,
  now: Date,
  bookings: Bookings,
): "ok" | "full" | "unavailable" {
  const slot = listSlots(now, bookings).find((s) => s.id === id);
  if (!slot) return "unavailable"; // too soon, in the past, or not a real slot
  return slot.placesLeft > 0 ? "ok" : "full";
}

/**
 * The earliest slot with places left. With `afterId`, the first free slot
 * after that one, for when the customer's slot fills up during checkout
 * (or the earliest free slot, if none comes after it).
 */
export function nextFreeSlot(slots: Slot[], afterId?: string): Slot | undefined {
  const free = slots.filter((slot) => slot.placesLeft > 0);
  if (!afterId) return free[0];
  return free.find((slot) => slot.id > afterId) ?? free[0];
}

/** A saved slot in words, e.g. "Fri 18 Dec, 9–10 AM", for orders and receipts. */
export function describeSlot(id: string): string {
  return `${describeDate(id)}, ${describeHours(Number(id.slice(11, 13)))}`;
}

/** A moment in Dhaka time, e.g. "Fri 18 Dec, 2:31 PM", for when an order was placed. */
export function describeTime(moment: Date): string {
  const dhaka = new Date(moment.getTime() + DHAKA_OFFSET).toISOString(); // "2026-12-18T14:31:05.000Z"
  const { hour, period } = twelveHour(Number(dhaka.slice(11, 13)));
  return `${describeDate(dhaka)}, ${hour}:${dhaka.slice(14, 16)} ${period}`;
}

/** "2026-12-18T09" becomes "Fri 18 Dec". */
function describeDate(id: string): string {
  const [year, month, day] = id.slice(0, 10).split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return `${WEEKDAYS[weekday]} ${day} ${MONTHS[month - 1]}`;
}

/** 9 becomes "9–10 AM", 11 becomes "11 AM–12 PM", 12 becomes "12–1 PM". */
function describeHours(startHour: number): string {
  const start = twelveHour(startHour);
  const end = twelveHour(startHour + 1);
  return start.period === end.period
    ? `${start.hour}–${end.hour} ${end.period}`
    : `${start.hour} ${start.period}–${end.hour} ${end.period}`;
}

function twelveHour(hour24: number) {
  return { hour: hour24 % 12 || 12, period: hour24 < 12 ? "AM" : "PM" };
}
