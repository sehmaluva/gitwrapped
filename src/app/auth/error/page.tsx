"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { signOut } from "next-auth/react";
import { SiteHeader } from "@/components/zine/SiteHeader";
import { sanitizeAuthErrorCode, type AuthErrorCode } from "@/lib/validate";

const ERROR_MESSAGES: Record<AuthErrorCode, string> = {
  OAuthCallback: "There was a problem completing GitHub sign-in. Check the OAuth app callback URL.",
  OAuthSignin: "Could not start the GitHub sign-in process.",
  OAuthAccountNotLinked: "This email is already associated with another account.",
  Callback: "There was an error during the authentication callback.",
  AccessDenied: "Access was denied. You may have cancelled sign-in.",
  Configuration: "Sign-in isn't configured on the server.",
  Verification: "The verification token has expired or has already been used.",
  FetchError: "We couldn't load your GitHub stats. Try again in a moment.",
  RateLimited: "Too many requests. Wait a minute and try again.",
  NotFound: "GitHub couldn't find that account.",
} as const;

function ErrorContent() {
  const searchParams = useSearchParams();
  const knownCode = sanitizeAuthErrorCode(searchParams.get("error"));
  const message = knownCode ? ERROR_MESSAGES[knownCode] : "Something went wrong while signing in.";

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-md px-6 py-16">
        <p className="text-xs tracking-[0.2em] uppercase text-[var(--signal)]">Sign-in</p>
        <h1 className="display mt-3 text-5xl leading-[0.9]">That did not stick.</h1>
        <p className="mt-4 text-sm leading-relaxed">{message}</p>
        {knownCode ? (
          <p className="mt-4 text-xs tracking-[0.14em] uppercase">Code {knownCode}</p>
        ) : null}
        <div className="mt-8 flex flex-col gap-3">
          <Link href="/" className="stamp">Home</Link>
          <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className="text-left text-xs tracking-[0.14em] uppercase underline">
            Sign out and try again
          </button>
        </div>
      </main>
    </div>
  );
}

export default function AuthErrorPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen">
        <SiteHeader />
        <main className="px-6 py-16">Opening the note.</main>
      </div>
    }>
      <ErrorContent />
    </Suspense>
  );
}
