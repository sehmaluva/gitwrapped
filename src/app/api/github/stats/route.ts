import { NextRequest, NextResponse } from "next/server";
import { GitHubStatsError, getGitHubStats } from "@/lib/github";
import { logSafeError } from "@/lib/log";
import { getRequestAuthFromIncoming } from "@/lib/session";
import { isGitHubUsername, parseYearParam } from "@/lib/validate";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

function jsonError(error: string, status: number, extraHeaders?: Record<string, string>) {
  return NextResponse.json(
    { error },
    { status, headers: { ...NO_STORE, ...extraHeaders } }
  );
}

function clientAddress(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map((part) => part.trim()).filter(Boolean);
    const ip = parts[parts.length - 1];
    if (ip) return ip.slice(0, 64);
  }
  return (request.headers.get("x-real-ip") || "unknown").slice(0, 64);
}

function isCrossSite(request: NextRequest): boolean {
  if (request.headers.get("sec-fetch-site") === "cross-site") return true;

  const origin = request.headers.get("origin");
  const expected = process.env.NEXTAUTH_URL;
  if (!origin || !expected) return false;
  try {
    return new URL(origin).origin !== new URL(expected).origin;
  } catch {
    return true;
  }
}

export async function GET(request: NextRequest) {
  if (isCrossSite(request)) {
    return jsonError("Forbidden", 403);
  }

  const auth = await getRequestAuthFromIncoming(request);
  if (!auth) {
    return jsonError("Unauthorized", 401);
  }

  const requestedUsername = request.nextUrl.searchParams.get("username") ?? auth.username;
  if (!isGitHubUsername(requestedUsername) || requestedUsername.toLowerCase() !== auth.username.toLowerCase()) {
    return jsonError("You can only view your own stats", 403);
  }

  const yearParam = request.nextUrl.searchParams.get("year");
  let year: number | undefined;
  if (yearParam !== null) {
    const parsed = parseYearParam(yearParam);
    if (parsed === null) return jsonError("Invalid year", 400);
    year = parsed;
  }

  if (!rateLimit(`ip:${clientAddress(request)}`, 60, 60_000)) {
    return jsonError("Too many requests", 429, { "Retry-After": "60" });
  }

  try {
    const stats = await getGitHubStats(auth.accessToken, auth.username, year);
    return NextResponse.json(stats, { headers: NO_STORE });
  } catch (error) {
    logSafeError("github-stats", error);
    if (error instanceof GitHubStatsError) {
      if (error.status === 400) return jsonError(error.message, 400);
      if (error.status === 404) return jsonError("GitHub user not found", 404);
      if (error.status === 429) return jsonError("Too many requests", 429, { "Retry-After": "60" });
    }
    return jsonError("Failed to fetch GitHub stats", 500);
  }
}
