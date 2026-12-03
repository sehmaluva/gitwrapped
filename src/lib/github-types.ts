import type { Archetype, ChaoticCommit, Heatmap, TimedCommit } from "@/lib/insights";

export interface GitHubStats {
  user: {
    login: string;
    name: string;
    avatarUrl: string;
    location: string | null;
    followers: {
      totalCount: number;
    };
    repositories: {
      totalCount: number;
    };
    owned: {
      totalCount: number;
      nodes: Array<{ stargazerCount: number } | null>;
    };
    contributionsCollection: {
      totalCommitContributions: number;
      totalPullRequestContributions: number;
      totalPullRequestReviewContributions: number;
      totalIssueContributions: number;
      totalRepositoryContributions: number;
      contributionCalendar: {
        totalContributions: number;
        weeks: Array<{
          contributionDays: Array<{
            contributionCount: number;
            date: string;
            weekday: number;
          }>;
        }>;
      };
      commitContributionsByRepository: Array<{
        repository: {
          name: string;
          owner: {
            login: string;
          };
          primaryLanguage: {
            name: string;
            color: string;
          } | null;
          stargazerCount: number;
          isPrivate: boolean;
          url: string;
          languages: {
            edges: Array<{
              size: number;
              node: {
                name: string;
                color: string;
              };
            }>;
          };
        };
        contributions: {
          totalCount: number;
        };
      }>;
    };
  } | null;
}

export interface ProcessedStats {
  username: string;
  name: string;
  avatarUrl: string;
  totalContributions: number;
  totalCommits: number;
  totalPRs: number;
  totalReviews: number;
  totalIssues: number;
  totalRepos: number;
  topRepositories: Array<{
    name: string;
    owner: string;
    commits: number;
    stars: number;
    language: string | null;
    languageColor: string | null;
    url: string;
  }>;
  topLanguages: Array<{
    name: string;
    color: string;
    percentage: number;
    size: number;
  }>;
  contributionCalendar: Array<{
    date: string;
    count: number;
    weekday: number;
  }>;
  streakStats: {
    currentStreak: number;
    longestStreak: number;
    totalActiveDays: number;
  };
  mostProductiveDay: string;
  mostProductiveMonth: string;
  followers: number;
  publicRepos: number;
  location: string | null;
  year: number;
  publicRepoStars: number;
  starredRepoSample: number;
  ownedPublicRepos: number;
  timedCommits: TimedCommit[];
  commitSampleNote: string;
  indexedCommitTotal: number;
  archetype: Archetype | null;
  chaoticCommit: ChaoticCommit | null;
  heatmap: Heatmap;
  busiest: { date: string; count: number } | null;
}

export interface YearBundle {
  current: ProcessedStats;
  previous: ProcessedStats | null;
  partial: boolean;
  throughLabel: string;
}
