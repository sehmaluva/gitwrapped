import { Suspense } from "react";
import { ZineExperience } from "@/components/zine/ZineExperience";
import { PageNotice } from "@/components/zine/SiteHeader";
import { loadPublicYear, siteOrigin } from "@/lib/public-year";
import { parseYearParam } from "@/lib/validate";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string; year: string }>;
}): Promise<Metadata> {
  const { username, year } = await params;
  return {
    title: `${username} · ${year}`,
    description: `Public GitHub year ${year} for @${username}.`,
  };
}

export default async function PublicYearPage({
  params,
}: {
  params: Promise<{ username: string; year: string }>;
}) {
  const { username, year: yearParam } = await params;
  const year = parseYearParam(yearParam);
  if (!year) return <PageNotice title="That year is out of range." />;

  const loaded = await loadPublicYear(username, year);
  if (!loaded.ok) return <PageNotice title={messageFor(loaded.error)} />;

  const origin = siteOrigin();
  const path = `/u/${loaded.bundle.current.username}/${loaded.bundle.current.year}`;
  return (
    <Suspense fallback={<PageNotice title="One moment." />}>
      <ZineExperience
        stats={loaded.bundle.current}
        previous={loaded.bundle.previous}
        partial={loaded.bundle.partial}
        throughLabel={loaded.bundle.throughLabel}
        pageUrl={`${origin}${path}`}
        yearBase={`/u/${loaded.bundle.current.username}/`}
        publicPath={path}
      />
    </Suspense>
  );
}

function messageFor(error: string): string {
  if (error === "username") return "That is not a GitHub username.";
  if (error === "year") return "That year is out of range.";
  if (error === "rate") return "Too many requests. Wait a minute.";
  if (error === "config") return "Public pages are not configured on this server.";
  if (error === "missing") return "GitHub has no user by that name.";
  return "The record did not load.";
}

