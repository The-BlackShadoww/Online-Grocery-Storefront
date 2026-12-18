import { useId } from "react";
import type { Slot } from "@/lib/slots";

const DAYS = ["Today", "Tomorrow"] as const;

/** Delivery times as chips. The earliest free one is already chosen; full ones say "Full". */
export function SlotPicker({
  slots,
  failed,
  selectedId,
  onSelect,
  onRetry,
}: {
  slots: Slot[] | null;
  failed: boolean;
  selectedId: string | null;
  onSelect: (slotId: string) => void;
  onRetry: () => void;
}) {
  // Each page instance needs its own radio group name.
  const groupName = useId();

  return (
    // min-w-0: browsers never let a fieldset be narrower than its content, so
    // without it the row of times would stretch the whole page sideways.
    <fieldset className="min-w-0">
      <legend className="text-lg font-semibold">Delivery time</legend>

      {slots === null && !failed && <SlotPlaceholder />}

      {slots === null && failed && (
        <div className="mt-2 rounded-lg bg-gray-50 p-3 text-sm">
          <p>We couldn&apos;t load the delivery times.</p>
          <button type="button" onClick={onRetry} className="mt-2 font-semibold text-green-700 underline">
            Try again
          </button>
        </div>
      )}

      {slots !== null &&
        DAYS.map((day) => {
          const daySlots = slots.filter((slot) => slot.day === day);
          return (
            <div key={day} className="mt-3">
              <p className="text-sm font-medium text-gray-700">
                {day}
                {daySlots.length > 0 && `, ${daySlots[0].date}`}
              </p>
              {daySlots.length === 0 ? (
                <p className="mt-1 text-sm text-gray-600">No more deliveries today.</p>
              ) : (
                // "relative" keeps the hidden radio buttons inside this swipeable
                // row. Without it, the ones far to the right stretch the page.
                <div className="relative mt-2 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
                  {daySlots.map((slot) => (
                    <SlotChip
                      key={slot.id}
                      slot={slot}
                      groupName={groupName}
                      selected={slot.id === selectedId}
                      onSelect={() => onSelect(slot.id)}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
    </fieldset>
  );
}

function SlotChip({
  slot,
  groupName,
  selected,
  onSelect,
}: {
  slot: Slot;
  groupName: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const full = slot.placesLeft === 0;
  const look = full
    ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-500"
    : selected
      ? "cursor-pointer border-green-700 bg-green-50 ring-1 ring-green-700"
      : "cursor-pointer border-gray-300 bg-white";

  return (
    <label
      className={`shrink-0 rounded-lg border px-3 py-2 text-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-green-700 ${look}`}
    >
      {/* A real radio button, hidden but still usable with a keyboard or screen reader. */}
      <input
        type="radio"
        name={groupName}
        value={slot.id}
        checked={selected}
        disabled={full}
        onChange={onSelect}
        className="sr-only"
      />
      <span className="block text-sm font-medium whitespace-nowrap">{slot.time}</span>
      <span className="block text-xs">{full ? "Full" : `${slot.placesLeft} left`}</span>
    </label>
  );
}

function SlotPlaceholder() {
  return (
    <div className="mt-3" aria-label="Loading delivery times" role="status">
      <div className="h-5 w-32 rounded bg-gray-100" />
      <div className="mt-2 flex gap-2 overflow-hidden">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-[54px] w-24 shrink-0 rounded-lg bg-gray-100" />
        ))}
      </div>
    </div>
  );
}
