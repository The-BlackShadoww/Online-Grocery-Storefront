import type { Slot } from "./slots";

async function fetchSlots(): Promise<Slot[]> {
  const response = await fetch("/api/slots");
  if (!response.ok) throw new Error("Could not load the delivery slots");
  const data: { slots: Slot[] } = await response.json();
  return data.slots;
}

let early: { started: number; request: Promise<Slot[]> } | null = null;

/** Called when the customer taps Checkout, so the times load while the page opens. */
export function startLoadingSlots(): void {
  const request = fetchSlots();
  request.catch(() => undefined); // if it fails, checkout shows the message
  early = { started: Date.now(), request };
}

/** The request the tap started, if it is less than 10 seconds old; otherwise a new one. */
export function loadSlots(): Promise<Slot[]> {
  const recent = early && Date.now() - early.started < 10_000 ? early.request : null;
  early = null; // used once, because the next load must be fresh
  return recent ?? fetchSlots();
}
