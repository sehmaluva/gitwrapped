import { loadPublicYear } from "@/lib/public-year";
import { isGitHubUsername, parseYearParam } from "@/lib/validate";
import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function xml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET(request: NextRequest, context: { params: Promise<{ username: string }> }) {
  const { username } = await context.params;
  const yearParam = request.nextUrl.searchParams.get("year");
  const year = yearParam ? parseYearParam(yearParam) : new Date().getUTCFullYear();
  const loaded = year ? await loadPublicYear(username, year) : { ok: false as const, error: "year" };
  const commits = loaded.ok ? loaded.bundle.current.totalCommits : 0;
  const labelYear = loaded.ok ? loaded.bundle.current.year : year ?? "";
  const handle = loaded.ok
    ? loaded.bundle.current.username
    : isGitHubUsername(username) ? username : "unknown";
  const line = loaded.ok
    ? `${commits.toLocaleString()} commits`
    : "unavailable";

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="420" height="72" role="img" aria-label="GitWrapped">
  <rect width="420" height="72" fill="#efe6d2"/>
  <rect x="0" y="0" width="12" height="72" fill="#e10600"/>
  <text x="28" y="30" fill="#e10600" font-family="ui-monospace, monospace" font-size="14">GITWRAPPED ${xml(String(labelYear))}</text>
  <text x="28" y="54" fill="#16140e" font-family="ui-monospace, monospace" font-size="18">${xml(`@${handle} · ${line}`)}</text>
</svg>`;

  return new Response(svg, {
    status: loaded.ok ? 200 : 404,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": loaded.ok ? "public, max-age=600" : "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
