// Small things checkout keeps in the phone's localStorage. If storage is
// blocked (for example in private mode), checkout still works without it.

export type Contact = { phone: string; area: string; address: string };

export const EMPTY_CONTACT: Contact = { phone: "", area: "", address: "" };

const CONTACT = "dhaka-grocery-contact";
const ORDER_KEY = "dhaka-grocery-order-key";

/** The phone, area and address from last time. */
export function loadContact(): Contact {
  try {
    const saved = JSON.parse(localStorage.getItem(CONTACT) ?? "null");
    return { ...EMPTY_CONTACT, ...saved };
  } catch {
    return EMPTY_CONTACT;
  }
}

export function saveContact(contact: Contact): void {
  try {
    localStorage.setItem(CONTACT, JSON.stringify(contact));
  } catch {
    // Storage is blocked: the customer types it again next time.
  }
}

let fallbackKey: string | null = null; // used only when storage is blocked

/**
 * The order key for this checkout. It is made once and kept until the order
 * goes through, even if the page reloads after a lost connection, so trying
 * again can never place the same order twice.
 */
export function getOrderKey(): string {
  try {
    let key = localStorage.getItem(ORDER_KEY);
    if (!key) {
      key = newKey();
      localStorage.setItem(ORDER_KEY, key);
    }
    return key;
  } catch {
    return (fallbackKey ??= newKey());
  }
}

/** Forget the key once the order is placed, so the next order gets a new one. */
export function clearOrderKey(): void {
  fallbackKey = null;
  try {
    localStorage.removeItem(ORDER_KEY);
  } catch {
    // Storage is blocked, so there was nothing saved.
  }
}

function newKey(): string {
  // randomUUID only exists on HTTPS and localhost; getRandomValues works everywhere.
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
