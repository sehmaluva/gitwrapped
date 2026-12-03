"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { ProcessedStats } from "@/lib/github-types";
import { countDelta, formatDay, languageGenre } from "@/lib/insights";
import { Grain } from "./Grain";
import { ShareBoard } from "./ShareBoard";
import { THEMES, type Theme } from "./theme";

const DAYS = ["S", "M", "T", "W", "T", "F", "S"];

function playTick() {
  const audio = new AudioContext();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = "square";
  oscillator.frequency.value = 140;
  gain.gain.value = 0.03;
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start();
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.07);
  oscillator.stop(audio.currentTime + 0.08);
  window.setTimeout(() => audio.close(), 200);
}

function Frame({
  theme,
  index,
  total,
  year,
  children,
}: {
  theme: Theme;
  index: number;
  total: number;
  year: number;
  children: ReactNode;
}) {
  return (
    <section
      className="relative h-full w-full overflow-hidden px-5 py-5 sm:px-12 sm:py-8 flex flex-col"
      style={{ background: theme.bg, color: theme.fg }}
    >
      <Grain />
      <header className="relative z-10 flex justify-between text-[11px] tracking-[0.2em] uppercase">
        <span>{String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}</span>
        <span>GitWrapped</span>
        <span>{year}</span>
      </header>
      <div className="relative z-10 flex-1 flex flex-col justify-center min-h-0">{children}</div>
    </section>
  );
}

function Heatmap({ stats, theme }: { stats: ProcessedStats; theme: Theme }) {
  const max = Math.max(stats.heatmap.max, 1);
  return (
    <div className="mt-6 overflow-x-auto">
      <div className="min-w-[520px]">
        {stats.heatmap.grid.map((row, weekday) => (
          <div key={weekday} className="grid items-center gap-1 mb-1" style={{ gridTemplateColumns: "16px repeat(24, 1fr)" }}>
            <span className="text-[10px]" style={{ color: theme.mute }}>{DAYS[weekday]}</span>
            {row.map((count, hour) => (
              <span
                key={hour}
                title={`${DAYS[weekday]} ${String(hour).padStart(2, "0")}:00 · ${count}`}
                style={{
                  height: 14,
                  background: count === 0 ? "transparent" : theme.accent,
                  opacity: count === 0 ? 1 : 0.25 + (count / max) * 0.75,
                  outline: `1px solid ${theme.fg}`,
                  outlineOffset: -1,
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ZineExperience({
  stats,
  previous,
  partial,
  throughLabel,
  pageUrl,
  yearBase,
}: {
  stats: ProcessedStats;
  previous: ProcessedStats | null;
  partial: boolean;
  throughLabel: string;
  pageUrl: string;
  yearBase: string;
}) {
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<"story" | "cards">("story");
  const [sound, setSound] = useState(false);
  const reduce = useReducedMotion();
  const startX = useRef<number | null>(null);
  const currentYear = new Date().getUTCFullYear();
  const years = [stats.year - 1, stats.year, stats.year + 1].filter((year) => year >= 2008 && year <= currentYear);

  const slides = useMemo(() => {
    const built: Array<(theme: Theme, slideIndex: number, total: number) => ReactNode> = [];

    built.push((theme, slideIndex, total) => (
      <Frame theme={theme} index={slideIndex} total={total} year={stats.year}>
        <p className="text-xs tracking-[0.22em] uppercase" style={{ color: theme.accent }}>Issue {stats.year}</p>
        <h2 className="display text-6xl sm:text-8xl leading-[0.85] mt-4">{stats.name}</h2>
        <p className="mt-6 max-w-md text-lg leading-snug">@{stats.username}. A public GitHub year, printed without the pep talk.</p>
      </Frame>
    ));

    built.push((theme, slideIndex, total) => (
      <Frame theme={theme} index={slideIndex} total={total} year={stats.year}>
        <p className="text-xs tracking-[0.22em] uppercase" style={{ color: theme.accent }}>The count</p>
        <div className="mt-6 grid grid-cols-2 gap-x-8 gap-y-6 max-w-xl">
          {[
            ["Commits", stats.totalCommits],
            ["Pull requests", stats.totalPRs],
            ["Reviews", stats.totalReviews],
            ["Issues", stats.totalIssues],
          ].map(([label, value]) => (
            <div key={String(label)}>
              <div className="display text-5xl sm:text-7xl leading-none">{Number(value).toLocaleString()}</div>
              <div className="mt-2 text-xs tracking-[0.16em] uppercase" style={{ color: theme.mute }}>{label}</div>
            </div>
          ))}
        </div>
        <p className="mt-8 max-w-md text-sm leading-relaxed">
          {stats.publicRepoStars.toLocaleString()} stars sit on the {stats.starredRepoSample} most-starred of your {stats.ownedPublicRepos} public repos.
          That is a snapshot of now, not stars earned in {stats.year}.
        </p>
      </Frame>
    ));

    built.push((theme, slideIndex, total) => (
      <Frame theme={theme} index={slideIndex} total={total} year={stats.year}>
        <p className="text-xs tracking-[0.22em] uppercase" style={{ color: theme.accent }}>
          {previous ? `${previous.year} / ${stats.year}` : "No prior year"}
        </p>
        <h2 className="display text-5xl sm:text-7xl leading-[0.9] mt-3">Same calendar. Different year.</h2>
        <p className="mt-4 max-w-lg text-sm leading-relaxed">{throughLabel}</p>
        {previous ? (
          <ul className="mt-6 space-y-3 max-w-lg text-sm">
            {(
              [
                ["Commits", stats.totalCommits, previous.totalCommits],
                ["Pull requests", stats.totalPRs, previous.totalPRs],
                ["Reviews", stats.totalReviews, previous.totalReviews],
                ["Issues", stats.totalIssues, previous.totalIssues],
                ["Contributions", stats.totalContributions, previous.totalContributions],
              ] as const
            ).map(([label, current, prior]) => (
              <li key={label} className="flex justify-between gap-4 border-b pb-2" style={{ borderColor: theme.mute }}>
                <span>{label}</span>
                <span>{prior.toLocaleString()} → {current.toLocaleString()} · {countDelta(current, prior).label}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6">Nothing to compare. This is as far back as the record goes.</p>
        )}
        {partial && <p className="mt-4 text-xs tracking-[0.14em] uppercase" style={{ color: theme.mute }}>Year still open</p>}
      </Frame>
    ));

    built.push((theme, slideIndex, total) => (
      <Frame theme={theme} index={slideIndex} total={total} year={stats.year}>
        <p className="text-xs tracking-[0.22em] uppercase" style={{ color: theme.accent }}>Genre mix</p>
        <h2 className="display text-5xl leading-[0.9] mt-3">Languages, named like a shelf.</h2>
        <ul className="mt-6 space-y-3 max-w-lg">
          {stats.topLanguages.length === 0 && <li>No language data on the repos you committed to.</li>}
          {stats.topLanguages.map((language) => (
            <li key={language.name} className="grid grid-cols-[1fr_auto] gap-4 items-baseline">
              <span>
                <span className="display text-3xl">{language.name}</span>
                <span className="block text-xs tracking-[0.14em] uppercase" style={{ color: theme.mute }}>{languageGenre(language.name)}</span>
              </span>
              <span className="text-2xl">{language.percentage}%</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs" style={{ color: theme.mute }}>Rounded shares of bytes in repos you committed to, weighted by your commits. They may not add to 100.</p>
      </Frame>
    ));

    built.push((theme, slideIndex, total) => (
      <Frame theme={theme} index={slideIndex} total={total} year={stats.year}>
        <p className="text-xs tracking-[0.22em] uppercase" style={{ color: theme.accent }}>Habit</p>
        {stats.archetype ? (
          <>
            <h2 className="display text-6xl sm:text-8xl leading-[0.85] mt-3">{stats.archetype.title}</h2>
            <p className="mt-6 max-w-lg text-xl leading-snug">{stats.archetype.line}</p>
            <p className="mt-4 text-xs tracking-[0.12em] uppercase" style={{ color: theme.mute }}>{stats.archetype.basis}</p>
          </>
        ) : (
          <>
            <h2 className="display text-5xl sm:text-7xl leading-[0.9] mt-3">Not enough clock to nickname you.</h2>
            <p className="mt-6 max-w-lg text-lg">{stats.commitSampleNote}</p>
          </>
        )}
      </Frame>
    ));

    built.push((theme, slideIndex, total) => (
      <Frame theme={theme} index={slideIndex} total={total} year={stats.year}>
        <p className="text-xs tracking-[0.22em] uppercase" style={{ color: theme.accent }}>Coding clock</p>
        <h2 className="display text-5xl leading-[0.9] mt-2">When the commits actually landed.</h2>
        <Heatmap stats={stats} theme={theme} />
        <p className="mt-4 text-xs max-w-lg" style={{ color: theme.mute }}>{stats.commitSampleNote}</p>
      </Frame>
    ));

    built.push((theme, slideIndex, total) => (
      <Frame theme={theme} index={slideIndex} total={total} year={stats.year}>
        <p className="text-xs tracking-[0.22em] uppercase" style={{ color: theme.accent }}>Streak</p>
        <div className="display text-7xl sm:text-9xl leading-none mt-2">{stats.streakStats.longestStreak}</div>
        <p className="mt-4 max-w-md text-lg">
          days in a row with a contribution. {stats.streakStats.totalActiveDays} active days in this stretch.
          {partial ? ` The run still open is ${stats.streakStats.currentStreak} days.` : ` The year closed on a ${stats.streakStats.currentStreak}-day run.`}
        </p>
        {stats.busiest && (
          <p className="mt-6 max-w-md">
            Loudest date: {formatDay(stats.busiest.date)}, {stats.busiest.count} contributions.
            Busiest weekday overall: {stats.mostProductiveDay}. Busiest month: {stats.mostProductiveMonth}.
          </p>
        )}
      </Frame>
    ));

    built.push((theme, slideIndex, total) => (
      <Frame theme={theme} index={slideIndex} total={total} year={stats.year}>
        <p className="text-xs tracking-[0.22em] uppercase" style={{ color: theme.accent }}>Commit message</p>
        {stats.chaoticCommit ? (
          <>
            <h2 className="display text-5xl leading-[0.9] mt-3">The messy one.</h2>
            <blockquote className="mt-6 text-2xl sm:text-4xl leading-tight max-w-2xl">“{stats.chaoticCommit.message}”</blockquote>
            <p className="mt-4 text-sm" style={{ color: theme.mute }}>{stats.chaoticCommit.repo}</p>
          </>
        ) : (
          <>
            <h2 className="display text-5xl leading-[0.9] mt-3">Suspiciously tidy.</h2>
            <p className="mt-6 max-w-lg text-lg">None of the sampled messages scored as chaos. Merge commits were ignored on purpose.</p>
          </>
        )}
      </Frame>
    ));

    built.push((theme, slideIndex, total) => (
      <Frame theme={theme} index={slideIndex} total={total} year={stats.year}>
        <p className="text-xs tracking-[0.22em] uppercase" style={{ color: theme.accent }}>Repos</p>
        <ul className="mt-4 space-y-4">
          {stats.topRepositories.map((repo, repoIndex) => (
            <li key={`${repo.owner}/${repo.name}`} className="flex justify-between gap-4 border-b pb-3" style={{ borderColor: theme.mute }}>
              <a href={repo.url} className="display text-3xl sm:text-4xl leading-none underline-offset-4 hover:underline" style={{ color: theme.fg }}>
                {String(repoIndex + 1).padStart(2, "0")} {repo.name}
              </a>
              <span className="text-sm self-end">{repo.commits.toLocaleString()} commits</span>
            </li>
          ))}
        </ul>
      </Frame>
    ));

    built.push((theme, slideIndex, total) => (
      <Frame theme={theme} index={slideIndex} total={total} year={stats.year}>
        <p className="text-xs tracking-[0.22em] uppercase" style={{ color: theme.accent }}>Take it with you</p>
        <h2 className="display text-6xl sm:text-8xl leading-[0.85] mt-3">Post the card, not a screenshot of a dashboard.</h2>
        <p className="mt-6 max-w-md">Square and story sizes. The link previews from the public page.</p>
      </Frame>
    ));

    return built;
  }, [partial, previous, stats, throughLabel]);

  function go(next: number) {
    const clamped = Math.max(0, Math.min(slides.length - 1, next));
    if (clamped === index) return;
    setIndex(clamped);
    if (sound) playTick();
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (mode !== "story") return;
      if (event.key === "ArrowRight") go(index + 1);
      if (event.key === "ArrowLeft") go(index - 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, mode, sound, slides.length]);

  if (mode === "cards") {
    return (
      <div>
        <div className="px-4 pt-4 sm:px-8">
          <button type="button" className="stamp" onClick={() => setMode("story")}>Back to the issue</button>
        </div>
        <ShareBoard stats={stats} pageUrl={pageUrl} />
      </div>
    );
  }

  const theme = THEMES[index % THEMES.length];

  return (
    <div
      className="h-dvh w-full flex flex-col"
      onTouchStart={(event) => {
        startX.current = event.changedTouches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        if (startX.current == null) return;
        const delta = (event.changedTouches[0]?.clientX ?? startX.current) - startX.current;
        if (delta < -40) go(index + 1);
        if (delta > 40) go(index - 1);
        startX.current = null;
      }}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs tracking-[0.14em] uppercase border-b" style={{ background: theme.bg, color: theme.fg, borderColor: theme.mute }}>
        <div className="flex gap-3">
          {years.map((year) => (
            <a key={year} href={`${yearBase}${year}`} style={{ color: year === stats.year ? theme.accent : theme.fg }}>{year}</a>
          ))}
        </div>
        <div className="flex gap-4">
          <button type="button" onClick={() => setSound((value) => !value)}>{sound ? "Sound on" : "Sound off"}</button>
          <button type="button" onClick={() => setMode("cards")}>Cards</button>
        </div>
      </div>
      <div className="relative flex-1 min-h-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={index}
            className="absolute inset-0"
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
          >
            {slides[index](theme, index, slides.length)}
          </motion.div>
        </AnimatePresence>
        <button type="button" aria-label="Previous" className="absolute inset-y-0 left-0 w-1/4 z-30" onClick={() => go(index - 1)} />
        <button type="button" aria-label="Next" className="absolute inset-y-0 right-0 w-1/4 z-30" onClick={() => go(index + 1)} />
      </div>
      <div className="flex justify-between px-4 py-3 text-xs tracking-[0.16em] uppercase border-t" style={{ background: theme.bg, color: theme.fg, borderColor: theme.mute }}>
        <button type="button" onClick={() => go(index - 1)}>Back</button>
        <span>Tap either edge</span>
        <button type="button" onClick={() => go(index + 1)}>Next</button>
      </div>
    </div>
  );
}
