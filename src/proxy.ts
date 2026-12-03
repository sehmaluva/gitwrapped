import { NextRequest, NextResponse } from "next/server";
import { sanitizeAuthErrorCode } from "@/lib/validate";

function contentSecurityPolicy(nonce: string, isDev: boolean): string {
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "https://va.vercel-scripts.com",
    isDev ? "'unsafe-eval'" : "",
  ].filter(Boolean).join(" ");

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' blob: data: https://avatars.githubusercontent.com",
    "font-src 'self' data:",
    "connect-src 'self' https://va.vercel-scripts.com https://vitals.vercel-insights.com data: blob:",
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "manifest-src 'self'",
    process.env.NEXTAUTH_URL?.startsWith("https://") ? "upgrade-insecure-requests" : "",
  ];

  return directives.filter(Boolean).join("; ");
}

function cleanedAuthErrorUrl(request: NextRequest): URL | null {
  if (request.nextUrl.pathname !== "/auth/error") return null;
  const code = sanitizeAuthErrorCode(request.nextUrl.searchParams.get("error"));
  const keys = [...request.nextUrl.searchParams.keys()];
  const alreadyClean = keys.length === 0
    ? code === null
    : keys.length === 1 && keys[0] === "error" && request.nextUrl.searchParams.get("error") === code;
  if (alreadyClean) return null;
  const url = request.nextUrl.clone();
  url.search = "";
  if (code) url.searchParams.set("error", code);
  return url;
}

export function proxy(request: NextRequest) {
  const cleaned = cleanedAuthErrorUrl(request);
  if (cleaned) {
    return NextResponse.redirect(cleaned);
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";
  const csp = contentSecurityPolicy(nonce, isDev);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  response.headers.set("Content-Security-Policy", csp);
  if (process.env.NEXTAUTH_URL?.startsWith("https://")) {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload"
    );
  }

  const pathname = request.nextUrl.pathname;
  if (pathname.startsWith("/api/badge") || pathname.startsWith("/u/")) {
    response.headers.set("Cache-Control", "public, max-age=300, s-maxage=600");
  } else if (pathname.startsWith("/api") || pathname === "/wrapped") {
    response.headers.set("Cache-Control", "private, no-store");
  }

  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp3|woff2?)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
