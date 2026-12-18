import { useEffect, useState } from "react";
import { nextFreeSlot, type Slot } from "@/lib/slots";

async function fetchSlots(): Promise<Slot[]> {
  const response = await fetch("/api/slots");
  if (!response.ok) throw new Error("Could not load the delivery slots");
  const data: { slots: Slot[] } = await response.json();
  return data.slots;
}

/** Today's and tomorrow's slots, with the earliest free one already chosen. */
export function useDeliverySlots() {
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [slotId, setSlotId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Runs when checkout opens, when the customer comes back to it, and after reload().
  useEffect(() => {
    let left = false;
    fetchSlots().then(
      (fresh) => {
        if (left) return;
        setSlots(fresh);
        setFailed(false);
        // Keep the customer's choice if it is still free; otherwise choose the earliest free slot.
        setSlotId((current) => {
          const stillFree = fresh.some((slot) => slot.id === current && slot.placesLeft > 0);
          return stillFree ? current : (nextFreeSlot(fresh)?.id ?? null);
        });
      },
      () => {
        if (!left) setFailed(true);
      },
    );
    return () => {
      left = true; // the customer left the page: ignore a late answer
    };
  }, [attempt]);

  function reload() {
    setFailed(false);
    setAttempt((count) => count + 1);
  }

  return { slots, failed, slotId, setSlotId, reload };
}
