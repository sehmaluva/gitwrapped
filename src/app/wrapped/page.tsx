import { GitHubStatsError, getYearBundle } from "@/lib/github";
import { logSafeError } from "@/lib/log";
import { getRequestAuth } from "@/lib/session";
import { parseYearParam } from "@/lib/validate";
import { ZineExperience } from "@/components/zine/ZineExperience";
import { PageNotice } from "@/components/zine/SiteHeader";
import { siteOrigin } from "@/lib/public-year";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your issue",
  description: "Your public GitHub year.",
};

export default async function WrappedPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const auth = await getRequestAuth();
  if (!auth) redirect("/");

  const params = await searchParams;
  const requested = params.year ? parseYearParam(params.year) : new Date().getUTCFullYear();
  if (!requested) {
    return <PageNotice title="That year is out of range." body="Pick a year from 2008 through this one." />;
  }

  let bundle;
  let failure: "missing" | "limited" | "fetch" | null = null;
  try {
    bundle = await getYearBundle(auth.accessToken, auth.username, requested);
  } catch (error) {
    logSafeError("wrapped", error);
    if (error instanceof GitHubStatsError && error.status === 404) failure = "missing";
    else if (error instanceof GitHubStatsError && error.status === 429) failure = "limited";
    else failure = "fetch";
  }

  if (!bundle || failure) {
    return (
      <PageNotice
        title={failure === "limited" ? "Slow down." : failure === "missing" ? "GitHub has no such user." : "The record did not load."}
        body={failure === "limited" ? "Wait a minute and try the year again." : "Nothing useful to add. Try again in a moment."}
      />
    );
  }

  const origin = siteOrigin();
  const path = `/u/${bundle.current.username}/${bundle.current.year}`;
  return (
    <Suspense fallback={<PageNotice title="One moment." />}>
      <ZineExperience
        stats={bundle.current}
        previous={bundle.previous}
        partial={bundle.partial}
        throughLabel={bundle.throughLabel}
        pageUrl={`${origin}${path}`}
        yearBase="/wrapped?year="
        publicPath={path}
      />
    </Suspense>
  );
}
