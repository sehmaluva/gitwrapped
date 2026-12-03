"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { signOut } from "next-auth/react";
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
    <main className="min-h-screen bg-gradient-to-b from-gray-950 via-gray-900 to-gray-950 flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full bg-gray-800/50 rounded-2xl p-8 text-center">
        <div className="text-6xl mb-4">😕</div>
        <h1 className="text-2xl font-bold text-white mb-4">Authentication Error</h1>
        <p className="text-gray-400 mb-6">{message}</p>

        {knownCode && (
          <div className="bg-gray-900 rounded-lg p-3 mb-6">
            <p className="text-xs text-gray-500">Error code:</p>
            <code className="text-red-400 text-sm">{knownCode}</code>
          </div>
        )}

        <div className="space-y-3">
          <Link
            href="/"
            className="block w-full px-6 py-3 bg-gradient-to-r from-sky-500 to-emerald-600 hover:from-sky-600 hover:to-emerald-700 text-white rounded-lg font-semibold transition-colors"
          >
            Try Again
          </Link>
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="block w-full px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition-colors"
          >
            Logout & Retry
          </button>
        </div>
      </div>
    </main>
  );
}

export default function AuthErrorPage() {
  return (
    <Suspense fallback={
      <main className="min-h-screen bg-gradient-to-b from-gray-950 via-gray-900 to-gray-950 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </main>
    }>
      <ErrorContent />
    </Suspense>
  );
}
