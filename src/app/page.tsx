"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { signIn, signOut, useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Grain } from "@/components/zine/Grain";
import { SiteHeader } from "@/components/zine/SiteHeader";
import { isGitHubUsername, parseYearParam } from "@/lib/validate";

function Landing() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const current = new Date().getUTCFullYear();
  const requested = parseYearParam(searchParams.get("year") ?? "");
  const year = requested ?? current;
  const years = [current - 2, current - 1, current];
  const [username, setUsername] = useState("");
  const [lookupError, setLookupError] = useState("");

  function chooseYear(next: number) {
    router.push(`/?year=${next}`);
  }

  function lookup(event: FormEvent) {
    event.preventDefault();
    const value = username.trim();
    if (!isGitHubUsername(value)) {
      setLookupError("That is not a GitHub username.");
      return;
    }
    router.push(`/u/${value}/${year}`);
  }

  return (
    <main className="relative min-h-screen overflow-hidden">
      <Grain />
      <SiteHeader>
        <span>Vol. {year}</span>
      </SiteHeader>
      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-5xl flex-col justify-between px-5 py-8 sm:px-10">

        <div className="py-10">
          <p className="text-xs tracking-[0.22em] uppercase text-[var(--signal)]">Not a playlist</p>
          <h1 className="display mt-4 text-[18vw] leading-[0.78] sm:text-[8.5rem]">
            Git<br />Wrapped
          </h1>
          <p className="mt-8 max-w-md text-base leading-relaxed">
            {year} as a stack of posters. Commits, pull requests, reviews, issues, and the hours they actually happened.
            No fake percentile. No glass.
          </p>

          <div className="mt-8 flex flex-wrap gap-4 text-sm">
            {years.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => chooseYear(item)}
                className={item === year ? "text-[var(--signal)]" : ""}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            {status === "loading" ? (
              <p className="text-sm">Checking the session.</p>
            ) : session ? (
              <>
                <Link href={`/wrapped?year=${year}`} className="stamp">Open your {year}</Link>
                <button type="button" className="text-xs tracking-[0.14em] uppercase underline" onClick={() => signOut({ callbackUrl: "/" })}>
                  Sign out
                </button>
              </>
            ) : (
              <button
                type="button"
                className="stamp"
                onClick={() => signIn("github", { callbackUrl: `/wrapped?year=${year}` })}
              >
                Sign in with GitHub
              </button>
            )}
          </div>
        </div>

        <form onSubmit={lookup} className="relative z-10 border-t-4 border-[var(--ink)] pt-5">
          <label htmlFor="username" className="text-xs tracking-[0.16em] uppercase">
            Or open someone&apos;s public year
          </label>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input
              id="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="sehmaluva"
              autoCapitalize="none"
              autoCorrect="off"
              className="border-2 border-[var(--ink)] bg-transparent px-3 py-3 outline-none"
            />
            <button type="submit" className="stamp">Open {year}</button>
          </div>
          {lookupError && <p className="mt-3 text-sm text-[var(--signal)]">{lookupError}</p>}
        </form>
      </div>
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<main className="min-h-screen px-6 py-10">Opening the issue.</main>}>
      <Landing />
    </Suspense>
  );
}
