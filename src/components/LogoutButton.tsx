"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function LogoutButton() {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();

  async function logOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      startRefresh(() => router.refresh());
    }
  }

  return (
    <button
      type="button"
      onClick={logOut}
      disabled={refreshing}
      className="rounded-lg border border-gray-300 px-4 py-2.5 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
    >
      Log out
    </button>
  );
}
