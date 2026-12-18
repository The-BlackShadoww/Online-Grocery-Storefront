// Our database is one JSON file: data/db.json. It is created when the first
// order is saved, and it is not in git, because it holds live shop data.
import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

const DB_FILE = path.join(process.cwd(), "data", "db.json");

/** A saved order. */
export type OrderRecord = {
  /** The DummyJSON user who placed it. */
  userId: number;
  /** The delivery slot, e.g. "2026-12-18T09". */
  slotId: string;
};

type Database = { orders: OrderRecord[] };

/** Reads the whole database. Before the first order there is no file, so it is empty. */
export async function readDb(): Promise<Database> {
  try {
    return JSON.parse(await readFile(DB_FILE, "utf8")) as Database;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { orders: [] };
    throw error;
  }
}
