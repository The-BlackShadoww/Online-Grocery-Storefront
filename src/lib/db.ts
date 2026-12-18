// Our database is one JSON file: data/db.json. It is created when the first
// order is saved, and it is not in git, because it holds live shop data.
import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

// DB_FILE lets the tests use a temporary file instead.
function dbFile(): string {
  return process.env.DB_FILE ?? path.join(process.cwd(), "data", "db.json");
}

export type OrderLine = { id: number; title: string; price: number; quantity: number };

/** A saved order. All money is whole taka, worked out by the server. */
export type OrderRecord = {
  /** Order number, starting at 1001. */
  id: number;
  /** Sent by the browser with each checkout, so a retry can't create a second order. */
  key: string;
  /** The DummyJSON user who placed it. */
  userId: number;
  createdAt: string;
  status: "placed";
  /** With our prices at the time of the order. */
  items: OrderLine[];
  /** Saved only if it made the order cheaper. */
  coupon: string | null;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  /** The delivery slot, e.g. "2026-12-18T09". */
  slotId: string;
  phone: string;
  area: string;
  address: string;
  payment: "cash on delivery";
};

type Database = { orders: OrderRecord[] };

/** Reads the whole database. Before the first order there is no file, so it is empty. */
export async function readDb(): Promise<Database> {
  try {
    // The comment inside the call tells the build not to pack the whole project
    // just because this file path is only known while the server runs.
    return JSON.parse(await readFile(/*turbopackIgnore: true*/ dbFile(), "utf8")) as Database;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { orders: [] };
    throw error;
  }
}

/**
 * Saves the whole database. It writes a temporary file first and then swaps
 * it in, so a crash halfway through can never leave a broken file.
 */
export async function writeDb(db: Database): Promise<void> {
  const file = dbFile();
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(`${file}.tmp`, JSON.stringify(db, null, 2));
  await rename(`${file}.tmp`, file);
}

let queue: Promise<unknown> = Promise.resolve();

/**
 * Runs database changes one at a time, in a queue. Without it, two orders
 * arriving together could both take the last place in a slot or the last piece of a product, or a double
 * tap could save the same order twice. (This works because one server
 * process owns the file; a real database would use a transaction.)
 */
export function withDbLock<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
}
