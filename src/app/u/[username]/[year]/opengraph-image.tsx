import { loadPublicYear } from "@/lib/public-year";
import { renderOg } from "@/lib/og-card";
import { parseYearParam } from "@/lib/validate";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "GitWrapped year card";

export default async function OgImage({
  params,
}: {
  params: Promise<{ username: string; year: string }>;
}) {
  const { username, year: yearParam } = await params;
  const year = parseYearParam(yearParam) ?? new Date().getUTCFullYear();
  const loaded = await loadPublicYear(username, year);
  if (!loaded.ok) {
    return renderOg({
      username: "gitwrapped",
      name: "GitWrapped",
      year,
      totalCommits: 0,
      totalPRs: 0,
      totalReviews: 0,
    });
  }
  return renderOg(loaded.bundle.current);
}
