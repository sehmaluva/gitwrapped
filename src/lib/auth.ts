import "server-only";
import type { NextAuthOptions } from "next-auth";
import GitHubProvider from "next-auth/providers/github";
import { isGitHubUsername, safeAvatarUrl, safeRedirectUrl, sanitizeDisplayText } from "@/lib/validate";

const SESSION_MAX_AGE_SECONDS = 15 * 60;

export const useSecureCookies =
  process.env.NODE_ENV === "production" ||
  !!process.env.NEXTAUTH_URL?.startsWith("https://");

const cookiePrefix = useSecureCookies ? "__Secure-" : "";

function cookieOptions(maxAge?: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: useSecureCookies,
    ...(typeof maxAge === "number" ? { maxAge } : {}),
  };
}

export function isAuthConfigured(): boolean {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!process.env.GITHUB_ID || !process.env.GITHUB_SECRET) return false;
  if (!secret || secret.length < 32) return false;
  const siteUrl = process.env.NEXTAUTH_URL;
  if (!siteUrl) return false;
  try {
    const url = new URL(siteUrl);
    if (url.username || url.password) return false;
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    GitHubProvider({
      clientId: process.env.GITHUB_ID ?? "",
      clientSecret: process.env.GITHUB_SECRET ?? "",
      authorization: {
        params: {
          // Public profile only. Contribution stats are read from the public GraphQL API.
          scope: "read:user",
        },
      },
      checks: ["pkce", "state"],
    }),
  ],
  // Debug logs include OAuth tokens and the client secret. Off unless explicitly enabled, and never in production.
  debug: process.env.NEXTAUTH_DEBUG === "true" && process.env.NODE_ENV !== "production",
  logger: {
    error(code) {
      console.error(`[auth] ${code}`);
    },
    warn(code) {
      console.warn(`[auth] ${code}`);
    },
    debug() {
      // Metadata passed with debug events can contain access tokens. Do not log it.
    },
  },
  session: {
    strategy: "jwt",
    maxAge: SESSION_MAX_AGE_SECONDS,
    // Absolute lifetime. The session is not extended before it expires.
    updateAge: SESSION_MAX_AGE_SECONDS,
  },
  useSecureCookies,
  cookies: {
    sessionToken: {
      name: `${cookiePrefix}next-auth.session-token`,
      options: cookieOptions(),
    },
    callbackUrl: {
      name: `${cookiePrefix}next-auth.callback-url`,
      options: cookieOptions(),
    },
    csrfToken: {
      name: `${useSecureCookies ? "__Host-" : ""}next-auth.csrf-token`,
      options: cookieOptions(),
    },
    pkceCodeVerifier: {
      name: `${cookiePrefix}next-auth.pkce.code_verifier`,
      options: cookieOptions(SESSION_MAX_AGE_SECONDS),
    },
    state: {
      name: `${cookiePrefix}next-auth.state`,
      options: cookieOptions(SESSION_MAX_AGE_SECONDS),
    },
    nonce: {
      name: `${cookiePrefix}next-auth.nonce`,
      options: cookieOptions(),
    },
  },
  callbacks: {
    async signIn({ account, profile }) {
      if (!isAuthConfigured()) return "/auth/error?error=Configuration";

      const login = (profile as { login?: string } | undefined)?.login;
      if (!login || !isGitHubUsername(login)) return false;
      if (!account?.access_token) return false;

      const granted = (account.scope ?? "").split(/[\s,]+/).filter(Boolean);
      if (granted.some((scope) => scope !== "read:user")) {
        console.error("[auth] Refusing sign-in: GitHub token includes scopes other than read:user");
        return false;
      }
      return true;
    },
    async jwt({ token, account, profile }) {
      if (account?.access_token) {
        token.accessToken = account.access_token;
      }
      const login = (profile as { login?: string } | undefined)?.login;
      if (login && isGitHubUsername(login)) {
        token.username = login;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        delete session.user.email;
        if (session.user.name) {
          session.user.name = sanitizeDisplayText(session.user.name, 80);
        }
        const avatar = safeAvatarUrl(session.user.image);
        session.user.image = avatar.startsWith("https://avatars.githubusercontent.com/") ? avatar : null;
      }
      const username = typeof token.username === "string" ? token.username : undefined;
      session.username = username && isGitHubUsername(username) ? username : undefined;
      return session;
    },
    async redirect({ url, baseUrl }) {
      return safeRedirectUrl(url, baseUrl);
    },
  },
  pages: {
    signIn: "/",
    error: "/auth/error",
  },
  secret: process.env.NEXTAUTH_SECRET,
};
