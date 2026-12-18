import { z } from "zod";
import { loginWithDummyJson, saveToken } from "@/lib/auth";

// zod checks the input before we use it.
const LoginInput = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(100),
});

/** POST /api/auth/login: checks the details with DummyJSON, then saves the token in a cookie. */
export async function POST(request: Request) {
  const input = LoginInput.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    return Response.json({ error: "Enter your username and password." }, { status: 400 });
  }

  let result;
  try {
    result = await loginWithDummyJson(input.data.username, input.data.password);
  } catch {
    return Response.json(
      { error: "We can't reach the login service right now. Please try again." },
      { status: 502 },
    );
  }
  if (!result) {
    return Response.json({ error: "Wrong username or password." }, { status: 401 });
  }

  await saveToken(result.token, new URL(request.url).protocol === "https:");
  // Only the user's name goes back to the browser, never the token.
  return Response.json({ user: result.user });
}
