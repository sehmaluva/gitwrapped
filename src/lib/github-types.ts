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
    additions: number;
    deletions: number;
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
}
