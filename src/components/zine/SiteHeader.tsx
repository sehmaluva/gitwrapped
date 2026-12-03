"use client";

import Link from "next/link";
import type { ReactNode } from "react";

export function SiteHeader({
  children,
  background = "var(--paper)",
  color = "var(--ink)",
  border = "var(--ink)",
}: {
  children?: ReactNode;
  background?: string;
  color?: string;
  border?: string;
}) {
  return (
    <header
      className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-4 py-3"
      style={{ background, color, borderColor: border }}
    >
      <div className="flex items-center gap-2">
        <Link href="/" className="wordmark text-xs tracking-[0.22em] uppercase" style={{ color }}>
          GITWRAPPED
        </Link>
        <Link
          href="/"
          className="home-control"
          style={{ background: color, color: background, borderColor: color }}
        >
          Home
        </Link>
      </div>
      {children ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] tracking-[0.14em] uppercase">
          {children}
        </div>
      ) : null}
    </header>
  );
}

export function PageNotice({ title, body }: { title: string; body?: string }) {
  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)]">
      <SiteHeader />
      <main className="mx-auto max-w-xl px-6 py-16">
        <h1 className="display text-5xl leading-[0.9] sm:text-6xl">{title}</h1>
        {body ? <p className="mt-4 text-sm leading-relaxed">{body}</p> : null}
        <Link href="/" className="mt-8 inline-block text-sm underline">
          Back home
        </Link>
      </main>
    </div>
  );
}
