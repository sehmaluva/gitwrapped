import "server-only";
import { headers } from "next/headers";
import { GitHubStatsError, getYearBundle } from "@/lib/github";
import type { YearBundle } from "@/lib/github-types";
import { logSafeError } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";
import { isGitHubUsername, parseYearParam } from "@/lib/validate";

export type PublicLoad =
  | { ok: true; bundle: YearBundle }
  | { ok: false; error: "username" | "year" | "rate" | "config" | "missing" | "fetch" };

function clientAddress(header: string | null): string {
  if (!header) return "unknown";
  const parts = header.split(",").map((part) => part.trim()).filter(Boolean);
  return (parts[parts.length - 1] || "unknown").slice(0, 64);
}

export function siteOrigin(): string {
  const raw = process.env.NEXTAUTH_URL;
  if (!raw) return "";
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return url.origin;
  } catch {
    return "";
  }
}

export async function loadPublicYear(username: string, year: number): Promise<PublicLoad> {
  if (!isGitHubUsername(username)) return { ok: false, error: "username" };
  if (parseYearParam(String(year)) !== year) return { ok: false, error: "year" };

  const headerList = await headers();
  const ip = clientAddress(headerList.get("x-forwarded-for") ?? headerList.get("x-real-ip"));
  if (!rateLimit(`public:${ip}`, 40, 60_000)) return { ok: false, error: "rate" };

  const token = process.env.GITHUB_READ_TOKEN?.trim();
  if (!token) return { ok: false, error: "config" };

  try {
    const bundle = await getYearBundle(token, username, year);
    return { ok: true, bundle };
  } catch (error) {
    logSafeError("public-year", error);
    if (error instanceof GitHubStatsError && error.status === 404) return { ok: false, error: "missing" };
    if (error instanceof GitHubStatsError && error.status === 429) return { ok: false, error: "rate" };
    return { ok: false, error: "fetch" };
  }
}
