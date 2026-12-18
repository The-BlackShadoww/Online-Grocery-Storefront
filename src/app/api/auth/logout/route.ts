import { clearToken } from "@/lib/auth";

/** POST /api/auth/logout: removes the login cookie. A POST, so a link or image can't log you out. */
export async function POST() {
  await clearToken();
  return Response.json({ ok: true });
}
