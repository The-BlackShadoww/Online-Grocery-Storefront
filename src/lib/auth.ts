// Login goes through our server. The DummyJSON token is kept in an httpOnly
// cookie: the browser sends it with every request to our server, but no
// JavaScript on the page can read it, so an injected script can't steal it.
import "server-only";
import { cookies } from "next/headers";

const TOKEN_COOKIE = "auth_token";
const SESSION_DAYS = 7;

export type User = { id: number; firstName: string; lastName: string; username: string };

/** Asks DummyJSON whether the username and password are right. Null if not. */
export async function loginWithDummyJson(
  username: string,
  password: string,
): Promise<{ user: User; token: string } | null> {
  const response = await fetch("https://dummyjson.com/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password, expiresInMins: SESSION_DAYS * 24 * 60 }),
    cache: "no-store",
  });
  if (!response.ok) return null; // DummyJSON answers 400 for wrong details
  const data: User & { accessToken?: string } = await response.json();
  if (!data.accessToken) return null;
  return { user: toUser(data), token: data.accessToken };
}

/** Keeps the token in the login cookie for 7 days. */
export async function saveToken(token: string, isHttps: boolean): Promise<void> {
  (await cookies()).set(TOKEN_COOKIE, token, {
    httpOnly: true, // page JavaScript can't read it
    sameSite: "lax", // not sent when another site posts a form to us
    secure: isHttps, // HTTPS-only whenever the site runs on HTTPS
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearToken(): Promise<void> {
  (await cookies()).delete(TOKEN_COOKIE);
}

/** The logged-in customer, or null. DummyJSON checks that the token is real. */
export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) return null;
  try {
    const response = await fetch("https://dummyjson.com/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!response.ok) return null; // expired or made-up token
    return toUser(await response.json());
  } catch {
    return null; // DummyJSON can't be reached: treat as logged out
  }
}

// DummyJSON sends a lot about the user. We keep only what the shop needs.
function toUser(data: User): User {
  return {
    id: data.id,
    firstName: data.firstName,
    lastName: data.lastName,
    username: data.username,
  };
}
