export const AUTH_ERROR_CODES = [
  "OAuthCallback",
  "OAuthSignin",
  "OAuthAccountNotLinked",
  "Callback",
  "AccessDenied",
  "Configuration",
  "Verification",
  "FetchError",
  "RateLimited",
  "NotFound",
] as const;

export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[number];

export function sanitizeAuthErrorCode(value: string | null | undefined): AuthErrorCode | null {
  if (!value) return null;
  return (AUTH_ERROR_CODES as readonly string[]).includes(value) ? (value as AuthErrorCode) : null;
}

const GITHUB_USERNAME = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const GITHUB_REPO_NAME = /^[A-Za-z0-9._-]{1,100}$/;
const GITHUB_FOUNDED_YEAR = 2008;

export function isGitHubUsername(value: string): boolean {
  return GITHUB_USERNAME.test(value);
}

export function isGitHubRepoName(value: string): boolean {
  return GITHUB_REPO_NAME.test(value);
}

/** Four-digit year from GitHub's launch through the current calendar year. */
export function parseYearParam(value: string): number | null {
  if (!/^\d{4}$/.test(value)) return null;
  const year = Number(value);
  const current = new Date().getFullYear();
  if (year < GITHUB_FOUNDED_YEAR || year > current) return null;
  return year;
}

export function sanitizeDisplayText(value: string, max = 120): string {
  return value
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, "")
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "")
    .trim()
    .slice(0, max);
}

export function safeCount(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return 0;
  return Math.min(Math.floor(value), 100_000_000);
}

/** GitHub language colors are 6-digit hex. Anything else is dropped. */
export function safeHexColor(color: string | null | undefined): string | null {
  if (!color || !/^#[0-9A-Fa-f]{6}$/.test(color)) return null;
  return color;
}

export function safeAvatarUrl(url: string | null | undefined): string {
  if (!url) return "/logo.svg";
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return "/logo.svg";
    if (parsed.hostname !== "avatars.githubusercontent.com") return "/logo.svg";
    if (parsed.username || parsed.password) return "/logo.svg";
    return parsed.href;
  } catch {
    return "/logo.svg";
  }
}

export function isSafeGitHubRepoUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    if (parsed.hostname !== "github.com") return false;
    if (parsed.username || parsed.password) return false;
    const [owner, name] = parsed.pathname.split("/").filter(Boolean);
    if (!owner || !name) return false;
    return isGitHubUsername(owner) && isGitHubRepoName(name);
  } catch {
    return false;
  }
}

export function safeRepoUrl(owner: string, name: string, rawUrl: string): string {
  if (isSafeGitHubRepoUrl(rawUrl)) return rawUrl;
  if (isGitHubUsername(owner) && isGitHubRepoName(name)) {
    return `https://github.com/${owner}/${name}`;
  }
  return "https://github.com";
}

/**
 * Last comma-separated location segment, reduced to an ASCII path slug.
 * Returns null when the location cannot be turned into a safe path.
 */
export function safeCountrySlug(
  location: string | null | undefined
): { slug: string; name: string } | null {
  if (!location) return null;
  const parts = location.split(",");
  const country = sanitizeDisplayText(parts[parts.length - 1] ?? "", 60);
  if (!country) return null;
  const slug = country
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  return { slug, name: country };
}

export function safeFileSlug(username: string): string {
  const cleaned = username.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 39);
  return cleaned || "github";
}

/** Same-origin redirect only. Falls back to the site origin. */
export function safeRedirectUrl(url: string, baseUrl: string): string {
  let base: URL;
  try {
    base = new URL(baseUrl);
  } catch {
    return "/";
  }
  if (base.username || base.password || (base.protocol !== "http:" && base.protocol !== "https:")) {
    return "/";
  }
  try {
    const target = new URL(url, base);
    if (target.origin !== base.origin) return base.origin;
    if (target.username || target.password) return base.origin;
    if (target.protocol !== "http:" && target.protocol !== "https:") return base.origin;
    return target.toString();
  } catch {
    return base.origin;
  }
}
