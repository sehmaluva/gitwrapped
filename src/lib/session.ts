import "server-only";
import { cookies } from "next/headers";
import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import { useSecureCookies } from "@/lib/auth";
import { isGitHubUsername } from "@/lib/validate";

export interface ServerAuth {
  accessToken: string;
  username: string;
}

function authFromToken(token: { accessToken?: unknown; username?: unknown } | null): ServerAuth | null {
  if (!token) return null;
  const { accessToken, username } = token;
  if (typeof accessToken !== "string" || accessToken.length < 8 || accessToken.length > 2048) {
    return null;
  }
  if (typeof username !== "string" || !isGitHubUsername(username)) return null;
  return { accessToken, username };
}

async function readToken(req: NextRequest | { cookies: Awaited<ReturnType<typeof cookies>> }) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret || secret.length < 32) return null;
  return getToken({
    req: req as NextRequest,
    secret,
    secureCookie: useSecureCookies,
  });
}

/** Read the GitHub access token from the encrypted session cookie. Never send it to the client. */
export async function getRequestAuth(): Promise<ServerAuth | null> {
  const cookieStore = await cookies();
  const token = await readToken({ cookies: cookieStore });
  return authFromToken(token);
}

export async function getRequestAuthFromIncoming(request: NextRequest): Promise<ServerAuth | null> {
  const token = await readToken(request);
  return authFromToken(token);
}
