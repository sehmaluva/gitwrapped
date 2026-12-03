"use client";

import { useState, type ReactNode } from "react";
import type { ProcessedStats } from "@/lib/github-types";
import { formatDay } from "@/lib/insights";
import { safeFileSlug } from "@/lib/validate";
import { INK, PAPER, SIGNAL } from "./theme";

type CardSpec = {
  id: string;
  width: number;
  height: number;
  label: string;
  render: (stats: ProcessedStats) => ReactNode;
};

function Poster({
  stats,
  width,
  height,
  kicker,
  figure,
  caption,
}: {
  stats: ProcessedStats;
  width: number;
  height: number;
  kicker: string;
  figure: string;
  caption: string;
}) {
  const tall = height > width;
  return (
    <article
      style={{
        width,
        height,
        background: PAPER,
        color: INK,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: tall ? 96 : 72,
        boxSizing: "border-box",
        fontFamily: "var(--font-mono), ui-monospace, monospace",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", letterSpacing: "0.16em", textTransform: "uppercase", fontSize: 28 }}>
        <span>GitWrapped</span>
        <span>{stats.year}</span>
      </div>
      <div>
        <p style={{ margin: 0, color: SIGNAL, fontSize: 28, letterSpacing: "0.14em", textTransform: "uppercase" }}>{kicker}</p>
        <p style={{ margin: "24px 0 0", fontFamily: "var(--font-display), Georgia, serif", fontSize: tall ? 220 : 168, lineHeight: 0.86, letterSpacing: "-0.04em" }}>
          {figure}
        </p>
        <p style={{ margin: "28px 0 0", maxWidth: tall ? 760 : 820, fontSize: tall ? 42 : 36, lineHeight: 1.35 }}>{caption}</p>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderTop: `4px solid ${INK}`, paddingTop: 28 }}>
        <span style={{ fontSize: 32 }}>@{stats.username}</span>
        <span style={{ width: 36, height: 36, background: SIGNAL }} />
      </div>
    </article>
  );
}

function cardsFor(stats: ProcessedStats): CardSpec[] {
  const specs: Array<{ id: string; label: string; kicker: string; figure: string; squareCaption: string; storyCaption: string }> = [
    {
      id: "summary",
      label: "Year",
      kicker: "Public record",
      figure: stats.totalCommits.toLocaleString(),
      squareCaption: `${stats.totalCommits.toLocaleString()} commits, ${stats.totalPRs.toLocaleString()} pull requests, ${stats.totalReviews.toLocaleString()} reviews.`,
      storyCaption: `${stats.totalCommits.toLocaleString()} commits. ${stats.totalPRs.toLocaleString()} pull requests. ${stats.totalReviews.toLocaleString()} reviews. ${stats.totalIssues.toLocaleString()} issues. All of it public.`,
    },
    {
      id: "streak",
      label: "Streak",
      kicker: "Longest run",
      figure: String(stats.streakStats.longestStreak),
      squareCaption: `${stats.streakStats.longestStreak} days with at least one contribution. Active days: ${stats.streakStats.totalActiveDays}.`,
      storyCaption: `${stats.streakStats.longestStreak} days in a row with a contribution. ${stats.streakStats.totalActiveDays} active days in the stretch we counted.`,
    },
  ];
  if (stats.busiest) {
    specs.push({
      id: "busiest",
      label: "Busiest day",
      kicker: "Loudest date",
      figure: String(stats.busiest.count),
      squareCaption: `${formatDay(stats.busiest.date)} had ${stats.busiest.count} contributions.`,
      storyCaption: `${formatDay(stats.busiest.date)} was the loud one. ${stats.busiest.count} contributions. The calendar does not explain why.`,
    });
  }
  if (stats.archetype) {
    specs.push({
      id: "archetype",
      label: "Habit",
      kicker: stats.archetype.title,
      figure: stats.archetype.title,
      squareCaption: stats.archetype.basis,
      storyCaption: stats.archetype.line,
    });
  }

  const built: CardSpec[] = [];
  for (const spec of specs) {
    built.push({
      id: `${spec.id}-square`,
      width: 1080,
      height: 1080,
      label: `${spec.label} · square`,
      render: (value) => (
        <Poster stats={value} width={1080} height={1080} kicker={spec.kicker} figure={spec.figure} caption={spec.squareCaption} />
      ),
    });
    built.push({
      id: `${spec.id}-story`,
      width: 1080,
      height: 1920,
      label: `${spec.label} · story`,
      render: (value) => (
        <Poster stats={value} width={1080} height={1920} kicker={spec.kicker} figure={spec.figure} caption={spec.storyCaption} />
      ),
    });
  }
  return built;
}

export function shareCaption(stats: ProcessedStats, url: string): string {
  const habit = stats.archetype ? ` Habit: ${stats.archetype.title}.` : "";
  return `${stats.totalCommits} public commits in ${stats.year}.${habit} ${url}`.trim();
}

export function ShareBoard({ stats, pageUrl }: { stats: ProcessedStats; pageUrl: string }) {
  const cards = cardsFor(stats);
  const [busy, setBusy] = useState<string | null>(null);
  const caption = shareCaption(stats, pageUrl);
  const encoded = encodeURIComponent(caption);
  const encodedUrl = encodeURIComponent(pageUrl);
  const slug = safeFileSlug(stats.username);

  async function download(id: string, width: number, height: number) {
    const node = document.getElementById(id);
    if (!node) return;
    setBusy(id);
    try {
      const { domToPng } = await import("modern-screenshot");
      const dataUrl = await domToPng(node, {
        width,
        height,
        scale: 1,
        backgroundColor: PAPER,
        style: { transform: "none" },
      });
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `gitwrapped-${slug}-${stats.year}-${id}.png`;
      link.click();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)] px-4 py-8 sm:px-8">
      <div className="max-w-5xl mx-auto">
        <p className="text-xs tracking-[0.18em] uppercase text-[var(--signal)]">Postable cards</p>
        <h2 className="display text-5xl sm:text-7xl leading-[0.9] mt-3">Save a card. Then post the link.</h2>
        <p className="mt-4 max-w-xl text-sm leading-relaxed">
          The networks will not take the PNG from here. Download it and attach it yourself.
          The link carries the preview image.
        </p>
        <div className="mt-6 flex flex-wrap gap-3 text-sm">
          <a className="stamp" href={`https://twitter.com/intent/tweet?text=${encoded}`} target="_blank" rel="noreferrer">X</a>
          <a className="stamp" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`} target="_blank" rel="noreferrer">LinkedIn</a>
          <a className="stamp" href={`https://wa.me/?text=${encoded}`} target="_blank" rel="noreferrer">WhatsApp</a>
        </div>
        <div className="mt-10 grid gap-10">
          {cards.map((card) => {
            const preview = card.height === 1080 ? 0.28 : 0.22;
            return (
              <div key={card.id} className="border-t-4 border-[var(--ink)] pt-4">
                <div className="flex items-baseline justify-between gap-4 mb-4">
                  <h3 className="text-sm tracking-[0.14em] uppercase">{card.label}</h3>
                  <button className="stamp" type="button" onClick={() => download(card.id, card.width, card.height)} disabled={busy === card.id}>
                    {busy === card.id ? "Saving" : `${card.width}×${card.height}`}
                  </button>
                </div>
                <div style={{ width: card.width * preview, height: card.height * preview, overflow: "hidden" }}>
                  <div id={card.id} style={{ transform: `scale(${preview})`, transformOrigin: "top left" }}>
                    {card.render(stats)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
