import Link from "next/link";
import { ZineExperience } from "@/components/zine/ZineExperience";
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
  if (!year) return <Notice title="That year is out of range." />;

  const loaded = await loadPublicYear(username, year);
  if (!loaded.ok) return <Notice title={messageFor(loaded.error)} />;

  const origin = siteOrigin();
  const path = `/u/${loaded.bundle.current.username}/${loaded.bundle.current.year}`;
  return (
    <ZineExperience
      stats={loaded.bundle.current}
      previous={loaded.bundle.previous}
      partial={loaded.bundle.partial}
      throughLabel={loaded.bundle.throughLabel}
      pageUrl={`${origin}${path}`}
      yearBase={`/u/${loaded.bundle.current.username}/`}
    />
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

function Notice({ title }: { title: string }) {
  return (
    <main className="min-h-screen px-6 py-16 max-w-xl">
      <p className="text-xs tracking-[0.18em] uppercase text-[var(--signal)]">GitWrapped</p>
      <h1 className="display mt-4 text-6xl leading-[0.9]">{title}</h1>
      <Link href="/" className="mt-8 inline-block text-sm underline">Back to the issue</Link>
    </main>
  );
}
