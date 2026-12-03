export interface TimedCommit {
  at: string;
  hour: number;
  weekday: number;
  message: string;
  repo: string;
}

export interface Archetype {
  id: string;
  title: string;
  line: string;
  basis: string;
}

export interface ChaoticCommit {
  message: string;
  repo: string;
  at: string;
}

export interface Heatmap {
  /** weekday 0-6, hour 0-23 */
  grid: number[][];
  max: number;
  timed: number;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function formatDay(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const month = MONTHS[Number(match[2]) - 1];
  if (!month) return isoDate;
  return `${Number(match[3])} ${month} ${match[1]}`;
}

/** Hour and weekday from the timezone written on the commit, not converted to UTC. */
export function stampFromIso(iso: string): { hour: number; weekday: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23) return null;
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return { hour, weekday };
}

export function redactCommitMessage(message: string): string {
  const firstLine = message.split(/\r?\n/)[0] ?? "";
  return firstLine
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, "")
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "")
    .replace(/\b(?:ghp_|gho_|ghu_|ghs_|github_pat_|glpat-)[A-Za-z0-9_]+/g, "[redacted]")
    .replace(/\bAKIA[0-9A-Z]{16}\b/g, "[redacted]")
    .trim()
    .slice(0, 180);
}

export function chaosScore(message: string): number {
  const text = message.trim();
  if (text.length < 2) return 0;
  if (/^merge\b/i.test(text)) return 0;
  let score = 0;
  if (text.length > 140) score += 3;
  if (text.length < 8) score += 2;
  const letters = text.replace(/[^A-Za-z]/g, "");
  if (letters.length > 8 && letters === letters.toUpperCase()) score += 4;
  score += (text.match(/[!?]{2,}/g) || []).length * 2;
  if (/(.)\1{4,}/.test(text)) score += 3;
  if (/\b(wip|asdf|tmp|oops|idk|lol|fuck|shit|damn|aaa+|fixup|yolo|hack|blah)\b/i.test(text)) score += 4;
  if (/^(feat|fix|chore|docs|refactor|test|ci|build|perf)(\([^)]+\))?:/i.test(text) && text.length < 80) {
    score -= 3;
  }
  return score;
}

export function pickChaoticCommit(commits: TimedCommit[]): ChaoticCommit | null {
  let best: { score: number; commit: TimedCommit } | null = null;
  for (const commit of commits) {
    const score = chaosScore(commit.message);
    if (score < 4) continue;
    if (!best || score > best.score) best = { score, commit };
  }
  if (!best) return null;
  return { message: best.commit.message, repo: best.commit.repo, at: best.commit.at };
}

export function buildHeatmap(commits: TimedCommit[]): Heatmap {
  const grid = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0));
  for (const commit of commits) {
    if (commit.weekday < 0 || commit.weekday > 6 || commit.hour < 0 || commit.hour > 23) continue;
    grid[commit.weekday][commit.hour] += 1;
  }
  let max = 0;
  for (const row of grid) for (const value of row) max = Math.max(max, value);
  return { grid, max, timed: commits.length };
}

export function busiestDate(calendar: Array<{ date: string; count: number }>): { date: string; count: number } | null {
  let best: { date: string; count: number } | null = null;
  for (const day of calendar) {
    if (!best || day.count > best.count) best = { date: day.date, count: day.count };
  }
  if (!best || best.count <= 0) return null;
  return best;
}

export function countDelta(current: number, previous: number): { diff: number; label: string } {
  const diff = current - previous;
  if (previous === 0 && current === 0) return { diff, label: "Still zero." };
  if (previous === 0) return { diff, label: `${current} now. That stretch last year was 0.` };
  const pct = Math.round((diff / previous) * 100);
  const sign = diff > 0 ? "+" : "";
  return { diff, label: `${sign}${diff} (${sign}${pct}%)` };
}

const GENRE: Record<string, string> = {
  TypeScript: "typed pop",
  JavaScript: "the hits",
  Python: "scripts and notebooks",
  CSS: "the styling desk",
  HTML: "the scaffolding",
  Go: "small fast tools",
  Rust: "the careful one",
  Java: "the long-running show",
  Ruby: "the old favorite",
  PHP: "the workhorse",
  Shell: "glue",
  Dockerfile: "shipping crates",
  HCL: "infrastructure",
  "Jupyter Notebook": "the lab notes",
};

export function languageGenre(name: string): string {
  return GENRE[name] ?? "uncategorized";
}

export function classifyArchetype(input: {
  commits: TimedCommit[];
  totalCommits: number;
  totalReviews: number;
  totalPRs: number;
}): Archetype | null {
  const { commits, totalCommits, totalReviews, totalPRs } = input;
  if (totalReviews >= 80 && totalCommits > 0 && totalReviews >= totalCommits * 0.45) {
    return {
      id: "reviewer",
      title: "The Reviewer",
      line: `${totalReviews} reviews next to ${totalCommits} commits. A lot of this year was spent in other people's diffs.`,
      basis: "GitHub's contribution totals, not a sample.",
    };
  }

  if (commits.length < 12) return null;

  const timed = commits.length;
  const night = commits.filter((commit) => commit.hour >= 22 || commit.hour < 5).length;
  const early = commits.filter((commit) => commit.hour >= 5 && commit.hour < 9).length;
  const weekend = commits.filter((commit) => commit.weekday === 0 || commit.weekday === 6).length;
  const office = commits.filter((commit) => commit.weekday >= 1 && commit.weekday <= 5 && commit.hour >= 9 && commit.hour < 17).length;
  const refactor = commits.filter((commit) => /\b(refactor|cleanup|clean up|rename|chore|lint)\b/i.test(commit.message)).length;

  const candidates: Array<{ share: number; archetype: Archetype }> = [];
  if (night / timed >= 0.4) {
    candidates.push({
      share: night / timed,
      archetype: {
        id: "night-owl",
        title: "Night Owl",
        line: `${night} of ${timed} timed commits landed between 10pm and 5am, in the timezone written on the commit. We should talk about sleep.`,
        basis: `${night}/${timed} timed commits · 22:00–05:00 local to each commit.`,
      },
    });
  }
  if (early / timed >= 0.35) {
    candidates.push({
      share: early / timed,
      archetype: {
        id: "early-shift",
        title: "Early Shift",
        line: `${early} of ${timed} timed commits happened from 5am to 9am. The day was already underway before most standups.`,
        basis: `${early}/${timed} timed commits · 05:00–09:00 local to each commit.`,
      },
    });
  }
  if (weekend / timed >= 0.42) {
    candidates.push({
      share: weekend / timed,
      archetype: {
        id: "weekend-warrior",
        title: "Weekend Warrior",
        line: `${weekend} of ${timed} timed commits are Saturday or Sunday. The weekdays are not where this year happened.`,
        basis: `${weekend}/${timed} timed commits on Sat–Sun.`,
      },
    });
  }
  if (office / timed >= 0.62) {
    candidates.push({
      share: office / timed,
      archetype: {
        id: "office-hours",
        title: "Office Hours",
        line: `${office} of ${timed} timed commits sit in weekday office hours. 9 to 5, whether that was the plan or not.`,
        basis: `${office}/${timed} timed commits · weekdays 09:00–17:00.`,
      },
    });
  }
  if (refactor / timed >= 0.18) {
    candidates.push({
      share: refactor / timed,
      archetype: {
        id: "refactorer",
        title: "Refactorer",
        line: `${refactor} of ${timed} messages mention a refactor, a rename, a chore, or lint. The feature work is somewhere under that.`,
        basis: `${refactor}/${timed} sampled messages matched refactor, cleanup, rename, chore, or lint.`,
      },
    });
  }
  if (totalPRs >= 30 && totalCommits > 0 && totalPRs >= totalCommits * 0.2) {
    candidates.push({
      share: totalPRs / totalCommits,
      archetype: {
        id: "shipper",
        title: "Shipper",
        line: `${totalPRs} pull requests against ${totalCommits} commits. You actually opened the things.`,
        basis: "GitHub's contribution totals for the year.",
      },
    });
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => b.share - a.share);
    return candidates[0].archetype;
  }

  const hours = Array.from({ length: 24 }, () => 0);
  for (const commit of commits) hours[commit.hour] += 1;
  const peak = hours.indexOf(Math.max(...hours));
  return {
    id: "no-schedule",
    title: "No Fixed Hours",
    line: `Nothing owns the clock. In this sample the busiest hour was ${String(peak).padStart(2, "0")}:00, with ${hours[peak]} commits.`,
    basis: `${timed} timed commits, no habit cleared the bar we use for a nickname.`,
  };
}
