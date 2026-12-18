import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";
import { LogoutButton } from "@/components/LogoutButton";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-6">
      <h1 className="text-2xl font-bold">Log in</h1>
      {/* The heading is prebuilt; the part that reads the login cookie
          is worked out for each visit. */}
      <Suspense fallback={<p className="mt-4 text-gray-600">Checking your login…</p>}>
        <Account />
      </Suspense>
    </main>
  );
}

async function Account() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="mt-4">
        <LoginForm />
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-4">
      <p>
        You are logged in as{" "}
        <strong>
          {user.firstName} {user.lastName}
        </strong>
        .
      </p>
      <div className="flex gap-3">
        <Link
          href="/"
          className="rounded-lg bg-green-700 px-4 py-2.5 font-semibold text-white hover:bg-green-800"
        >
          Back to the shop
        </Link>
        <LogoutButton />
      </div>
    </div>
  );
}
