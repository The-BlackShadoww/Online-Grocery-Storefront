import { connection } from "next/server";
import { readDb } from "@/lib/db";
import { countBookings, listSlots } from "@/lib/slots";

/**
 * GET /api/slots: today's and tomorrow's delivery slots, with the places left
 * in each. Never cached, because the places change with every order.
 */
export async function GET() {
  // Wait for a real request: without this, Next.js could work the answer out
  // once at build time and keep serving that old list.
  await connection();

  const { orders } = await readDb();
  const slots = listSlots(new Date(), countBookings(orders));

  // "no-store" tells the phone and anything in between not to keep a copy.
  return Response.json({ slots }, { headers: { "Cache-Control": "no-store" } });
}
