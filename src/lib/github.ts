import "server-only";
import { graphql } from "@octokit/graphql";
import type { GitHubStats, ProcessedStats, YearBundle } from "@/lib/github-types";
import {
  buildHeatmap,
  busiestDate,
  classifyArchetype,
  pickChaoticCommit,
  redactCommitMessage,
  stampFromIso,
  type TimedCommit,
} from "@/lib/insights";
import { logSafeError } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";
import {
  isGitHubRepoName,
  isGitHubUsername,
  parseYearParam,
  safeAvatarUrl,
  safeCount,
  safeHexColor,
  safeRepoUrl,
  sanitizeDisplayText,
} from "@/lib/validate";

const GITHUB_GRAPHQL_URL = "https://api.github.com/graphql";
const REQUEST_TIMEOUT_MS = 15_000;
const STATS_LIMIT = 30;
const STATS_WINDOW_MS = 60_000;

export const GITHUB_STATS_QUERY = `
  query GetUserStats($username: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $username) {
      login
      name
      avatarUrl
      location
      followers {
        totalCount
      }
      repositories(first: 1, privacy: PUBLIC) {
        totalCount
      }
      owned: repositories(first: 40, privacy: PUBLIC, ownerAffiliations: OWNER, orderBy: {field: STARGAZERS, direction: DESC}) {
        totalCount
        nodes {
          stargazerCount
        }
      }
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        totalIssueContributions
        totalRepositoryContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              contributionCount
              date
              weekday
            }
          }
        }
        commitContributionsByRepository(maxRepositories: 25) {
          repository {
            name
            owner {
              login
            }
            primaryLanguage {
              name
              color
            }
            stargazerCount
            isPrivate
            url
            languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
              edges {
                size
                node {
                  name
                  color
                }
              }
            }
          }
          contributions {
            totalCount
          }
        }
      }
    }
  }
`;

export class GitHubStatsError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "GitHubStatsError";
    this.status = status;
  }
}

const statsCache = new Map<string, { at: number; stats: ProcessedStats }>();
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX = 200;

function readCache(key: string): ProcessedStats | null {
  const hit = statsCache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    statsCache.delete(key);
    return null;
  }
  return hit.stats;
}

function writeCache(key: string, stats: ProcessedStats) {
  if (statsCache.size >= CACHE_MAX) {
    const oldest = statsCache.keys().next().value;
    if (oldest) statsCache.delete(oldest);
  }
  statsCache.set(key, { at: Date.now(), stats });
}

export function windowFor(year: number, through: Date): { from: string; to: string; fromDay: string; toDay: string } {
  const fromDate = new Date(Date.UTC(year, 0, 1));
  const endCap = new Date(Date.UTC(year, 11, 31, 23, 59, 59));
  const toDate = through.getTime() > endCap.getTime() ? endCap : through;
  const fromDay = fromDate.toISOString().slice(0, 10);
  const toDay = toDate.toISOString().slice(0, 10);
  return { from: fromDate.toISOString(), to: toDate.toISOString(), fromDay, toDay };
}

export async function getGitHubStats(accessToken: string, username: string, year?: number, through?: Date) {
  const selectedYear = year ?? new Date().getUTCFullYear();
  const end = through ?? (selectedYear < new Date().getUTCFullYear()
    ? new Date(Date.UTC(selectedYear, 11, 31, 23, 59, 59))
    : new Date());
  const range = windowFor(selectedYear, end);
  const cacheKey = `${username.toLowerCase()}:${selectedYear}:${range.to.slice(0, 13)}`;
  const cached = readCache(cacheKey);
  if (cached) return cached;

  const rawStats = await fetchGitHubStats(accessToken, username, selectedYear, range);
  const sample = await fetchCommitSample(accessToken, username, range.fromDay, range.toDay);
  const processed = processGitHubStats(rawStats, selectedYear, sample);
  writeCache(cacheKey, processed);
  return processed;
}

export async function getYearBundle(accessToken: string, username: string, year: number): Promise<YearBundle> {
  const now = new Date();
  const partial = year === now.getUTCFullYear();
  const through = partial ? now : new Date(Date.UTC(year, 11, 31, 23, 59, 59));
  const previousThrough = new Date(through);
  previousThrough.setUTCFullYear(year - 1);
  const current = await getGitHubStats(accessToken, username, year, through);
  const previous = year > 2008
    ? await getGitHubStats(accessToken, username, year - 1, previousThrough)
    : null;
  const throughLabel = partial
    ? `1 Jan through ${through.getUTCDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][through.getUTCMonth()]} ${year}, set next to the same dates in ${year - 1}. Not a full earlier year against a short one.`
    : `Full calendar years, ${year - 1} and ${year}.`;
  return { current, previous, partial, throughLabel };
}

function contributionWindow(year: number): { from: string; to: string } {
  const range = windowFor(
    year,
    year < new Date().getUTCFullYear()
      ? new Date(Date.UTC(year, 11, 31, 23, 59, 59))
      : new Date()
  );
  return { from: range.from, to: range.to };
}

export async function fetchGitHubStats(
  accessToken: string,
  username: string,
  year?: number,
  range?: { from: string; to: string }
): Promise<GitHubStats> {
  if (!isGitHubUsername(username)) {
    throw new GitHubStatsError("Invalid username", 400);
  }
  if (year !== undefined && parseYearParam(String(year)) !== year) {
    throw new GitHubStatsError("Invalid year", 400);
  }
  if (!rateLimit(`stats:${username.toLowerCase()}`, STATS_LIMIT, STATS_WINDOW_MS)) {
    throw new GitHubStatsError("Too many requests", 429);
  }

  const selectedYear = year ?? new Date().getUTCFullYear();
  const window = range ?? contributionWindow(selectedYear);
  const { from, to } = window;

  const graphqlWithAuth = graphql.defaults({
    url: GITHUB_GRAPHQL_URL,
    headers: {
      authorization: `bearer ${accessToken}`,
      accept: "application/vnd.github+json",
      "user-agent": "gitwrapped",
    },
  });

  try {
    const data = await graphqlWithAuth<GitHubStats>(GITHUB_STATS_QUERY, {
      username,
      from,
      to,
      request: { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) },
    });

    if (!data.user?.login || !isGitHubUsername(data.user.login)) {
      throw new GitHubStatsError("GitHub user not found", 404);
    }

    return data;
  } catch (error) {
    if (error instanceof GitHubStatsError) throw error;
    const message = error instanceof Error ? error.message : "";
    if (/could not resolve to a user/i.test(message)) {
      throw new GitHubStatsError("GitHub user not found", 404);
    }
    if (/rate limit/i.test(message) || /secondary rate/i.test(message)) {
      throw new GitHubStatsError("GitHub rate limit reached", 429);
    }
    throw new GitHubStatsError("Failed to fetch GitHub stats", 502);
  }
}

async function fetchCommitSample(
  accessToken: string,
  username: string,
  fromDay: string,
  toDay: string
): Promise<{ indexedTotal: number; commits: TimedCommit[]; note: string }> {
  const url = new URL("https://api.github.com/search/commits");
  url.searchParams.set("q", `author:${username} committer-date:${fromDay}..${toDay}`);
  url.searchParams.set("per_page", "100");
  url.searchParams.set("sort", "committer-date");
  url.searchParams.set("order", "desc");

  try {
    const response = await fetch(url, {
      headers: {
        authorization: `bearer ${accessToken}`,
        accept: "application/vnd.github+json",
        "user-agent": "gitwrapped",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      redirect: "error",
    });
    if (!response.ok) {
      logSafeError("commit-sample", new Error(`search status ${response.status}`));
      return {
        indexedTotal: 0,
        commits: [],
        note: "GitHub search did not return commit times for this load.",
      };
    }
    const body = await response.json() as {
      total_count?: number;
      items?: Array<{
        commit?: { message?: string; author?: { date?: string } };
        repository?: { full_name?: string };
      }>;
    };
    const indexedTotal = safeCount(body.total_count);
    const commits: TimedCommit[] = [];
    for (const item of body.items ?? []) {
      const at = item.commit?.author?.date;
      if (!at) continue;
      const stamp = stampFromIso(at);
      if (!stamp) continue;
      const repo = item.repository?.full_name ?? "";
      const [owner, name] = repo.split("/");
      if (owner && name && (!isGitHubUsername(owner) || !isGitHubRepoName(name))) continue;
      commits.push({
        at,
        hour: stamp.hour,
        weekday: stamp.weekday,
        message: redactCommitMessage(item.commit?.message ?? ""),
        repo: owner && name ? `${owner}/${name}` : "unknown",
      });
    }
    const note = indexedTotal > commits.length
      ? `Hours and messages use the ${commits.length} most recent public commits from GitHub search. The index reports about ${indexedTotal}.`
      : commits.length > 0
        ? `Hours and messages use all ${commits.length} public commits GitHub search returned for this stretch.`
        : "GitHub search returned no public commits for this stretch.";
    return { indexedTotal, commits, note };
  } catch (error) {
    logSafeError("commit-sample", error);
    return {
      indexedTotal: 0,
      commits: [],
      note: "GitHub search did not return commit times for this load.",
    };
  }
}

export function processGitHubStats(
  data: GitHubStats,
  year: number,
  sample: { indexedTotal: number; commits: TimedCommit[]; note: string } = {
    indexedTotal: 0,
    commits: [],
    note: "Commit times were not requested.",
  }
): ProcessedStats {
  const user = data.user;
  if (!user) {
    throw new GitHubStatsError("GitHub user not found", 404);
  }
  const contributions = user.contributionsCollection;
  const username = isGitHubUsername(user.login) ? user.login : "unknown";

  const visibleRepos = contributions.commitContributionsByRepository.filter(
    (repo) => repo.repository.isPrivate !== true
  );

  const topRepositories = visibleRepos
    .sort((a, b) => b.contributions.totalCount - a.contributions.totalCount)
    .slice(0, 5)
    .map((repo) => {
      const owner = isGitHubUsername(repo.repository.owner.login)
        ? repo.repository.owner.login
        : "unknown";
      const rawName = repo.repository.name ?? "";
      const name = isGitHubRepoName(rawName)
        ? rawName
        : sanitizeDisplayText(rawName, 100) || "repository";
      const commits = safeCount(repo.contributions.totalCount);
      return {
        name,
        owner,
        commits,
        stars: safeCount(repo.repository.stargazerCount),
        language: repo.repository.primaryLanguage?.name
          ? sanitizeDisplayText(repo.repository.primaryLanguage.name, 40) || null
          : null,
        languageColor: safeHexColor(repo.repository.primaryLanguage?.color),
        url: safeRepoUrl(owner, isGitHubRepoName(rawName) ? rawName : "", repo.repository.url ?? ""),
      };
    });

  const languageMap = new Map<string, { size: number; color: string }>();

  visibleRepos.forEach((repoContrib) => {
    const commitWeight = safeCount(repoContrib.contributions.totalCount);
    repoContrib.repository.languages.edges.forEach((edge) => {
      const languageName = sanitizeDisplayText(edge.node.name ?? "", 40);
      const color = safeHexColor(edge.node.color);
      if (!languageName || !color) return;
      const weightedSize = safeCount(edge.size) * commitWeight;
      const existing = languageMap.get(languageName);
      if (existing) {
        existing.size += weightedSize;
      } else {
        languageMap.set(languageName, { size: weightedSize, color });
      }
    });
  });

  const totalLanguageSize = Array.from(languageMap.values()).reduce(
    (sum, lang) => sum + lang.size,
    0
  );

  const topLanguages = Array.from(languageMap.entries())
    .map(([name, { size, color }]) => ({
      name,
      color,
      size,
      percentage: totalLanguageSize > 0 ? Math.min(100, Math.round((size / totalLanguageSize) * 100)) : 0,
    }))
    .sort((a, b) => b.size - a.size)
    .slice(0, 6);

  const contributionCalendar = contributions.contributionCalendar.weeks.flatMap((week) =>
    week.contributionDays.map((day) => ({
      date: /^\d{4}-\d{2}-\d{2}$/.test(day.date) ? day.date : "",
      count: safeCount(day.contributionCount),
      weekday: Number.isInteger(day.weekday) && day.weekday >= 0 && day.weekday <= 6 ? day.weekday : 0,
    }))
  ).filter((day) => day.date);

  const streakStats = calculateStreaks(contributionCalendar);

  const dayContributions = [0, 0, 0, 0, 0, 0, 0];
  contributionCalendar.forEach((day) => {
    dayContributions[day.weekday] += day.count;
  });
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const mostProductiveDay = days[dayContributions.indexOf(Math.max(...dayContributions))];

  const monthContributions: Record<string, number> = {};
  contributionCalendar.forEach((day) => {
    const month = day.date.substring(0, 7);
    monthContributions[month] = (monthContributions[month] || 0) + day.count;
  });
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const mostProductiveMonthKey = Object.entries(monthContributions)
    .sort((a, b) => b[1] - a[1])[0]?.[0];
  const monthIndex = mostProductiveMonthKey
    ? Number(mostProductiveMonthKey.split("-")[1]) - 1
    : -1;
  const mostProductiveMonth = monthIndex >= 0 && monthIndex < 12 ? months[monthIndex] : "January";

  const location = user.location ? sanitizeDisplayText(user.location, 160) : "";
  const ownedNodes = (user.owned?.nodes ?? []).filter((node): node is { stargazerCount: number } => !!node);
  const publicRepoStars = ownedNodes.reduce((sum, node) => sum + safeCount(node.stargazerCount), 0);
  const timedCommits = sample.commits;
  const busiest = busiestDate(contributionCalendar);

  return {
    username,
    name: sanitizeDisplayText(user.name || username, 80) || username,
    avatarUrl: safeAvatarUrl(user.avatarUrl),
    totalContributions: safeCount(contributions.contributionCalendar.totalContributions),
    totalCommits: safeCount(contributions.totalCommitContributions),
    totalPRs: safeCount(contributions.totalPullRequestContributions),
    totalReviews: safeCount(contributions.totalPullRequestReviewContributions),
    totalIssues: safeCount(contributions.totalIssueContributions),
    totalRepos: safeCount(contributions.totalRepositoryContributions),
    topRepositories,
    topLanguages,
    contributionCalendar,
    streakStats,
    mostProductiveDay,
    mostProductiveMonth,
    followers: safeCount(user.followers.totalCount),
    publicRepos: safeCount(user.repositories.totalCount),
    location: location || null,
    year,
    publicRepoStars,
    starredRepoSample: ownedNodes.length,
    ownedPublicRepos: safeCount(user.owned?.totalCount),
    timedCommits,
    commitSampleNote: sample.note,
    indexedCommitTotal: sample.indexedTotal,
    archetype: classifyArchetype({
      commits: timedCommits,
      totalCommits: safeCount(contributions.totalCommitContributions),
      totalReviews: safeCount(contributions.totalPullRequestReviewContributions),
      totalPRs: safeCount(contributions.totalPullRequestContributions),
    }),
    chaoticCommit: pickChaoticCommit(timedCommits),
    heatmap: buildHeatmap(timedCommits),
    busiest,
  };
}

function calculateStreaks(calendar: Array<{ date: string; count: number }>) {
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;
  let totalActiveDays = 0;

  const sortedDesc = [...calendar].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  for (const day of sortedDesc) {
    if (day.count > 0) {
      currentStreak++;
    } else {
      break;
    }
  }

  const sortedAsc = [...calendar].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  for (const day of sortedAsc) {
    if (day.count > 0) {
      tempStreak++;
      totalActiveDays++;
      longestStreak = Math.max(longestStreak, tempStreak);
    } else {
      tempStreak = 0;
    }
  }

  return { currentStreak, longestStreak, totalActiveDays };
}
