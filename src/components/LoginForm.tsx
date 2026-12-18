"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent } from "react";

// DummyJSON's public demo customer, from dummyjson.com/docs/auth.
const DEMO_ACCOUNT = { username: "emilys", password: "emilyspass" };

// text-base (16px) stops iPhones from zooming in when a field is tapped.
const INPUT = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base";

/** Logs in through our API. Used on the login page and at checkout. */
export function LoginForm() {
  const router = useRouter();
  // Next.js keeps recent pages hidden in the background, so the login page and
  // checkout can both be in the document: each form needs its own field ids.
  const id = useId();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const busy = sending || refreshing;

  async function logIn(details: { username: string; password: string }) {
    setSending(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(details),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setError(data?.error ?? "Couldn't log in. Please try again.");
        return;
      }
      // Ask the server for this page again: now it sees the login cookie.
      startRefresh(() => router.refresh());
    } catch {
      setError("No internet connection. Please try again.");
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void logIn({ username, password });
  }

  function logInWithDemo() {
    setUsername(DEMO_ACCOUNT.username);
    setPassword(DEMO_ACCOUNT.password);
    void logIn(DEMO_ACCOUNT);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <button
        type="button"
        onClick={logInWithDemo}
        disabled={busy}
        className="w-full rounded-lg bg-green-700 px-4 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-60"
      >
        Use demo account
      </button>
      <p className="text-center text-sm text-gray-600">or log in with a DummyJSON account</p>
      <div>
        <label htmlFor={`${id}-username`} className="text-sm font-medium">
          Username
        </label>
        <input
          id={`${id}-username`}
          required
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          className={INPUT}
        />
      </div>
      <div>
        <label htmlFor={`${id}-password`} className="text-sm font-medium">
          Password
        </label>
        <input
          id={`${id}-password`}
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={INPUT}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-lg border border-green-700 px-4 py-3 font-semibold text-green-700 hover:bg-green-50 disabled:opacity-60"
      >
        {busy ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
