import { GitHubStatsError, getGitHubStats } from "@/lib/github";
import type { ProcessedStats } from "@/lib/github-types";
import { logSafeError } from "@/lib/log";
import { getRequestAuth } from "@/lib/session";
import { WrappedView } from "@/components/wrapped/WrappedView";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your GitHub Wrapped 2025",
  description: "See your coding year in review",
};

export default async function WrappedPage() {
  const auth = await getRequestAuth();
  if (!auth) {
    redirect("/");
  }

  let stats: ProcessedStats;
  try {
    stats = await getGitHubStats(auth.accessToken, auth.username);
  } catch (error) {
    logSafeError("wrapped", error);
    const code = error instanceof GitHubStatsError && error.status === 429
      ? "RateLimited"
      : error instanceof GitHubStatsError && error.status === 404
        ? "NotFound"
        : "FetchError";
    redirect(`/auth/error?error=${code}`);
  }

  return (
    <main className="min-h-screen bg-slate-950">
      <WrappedView stats={stats} />
    </main>
  );
}
