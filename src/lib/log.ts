import "server-only";

/** Log an error message with long token-like strings removed. */
export function logSafeError(context: string, error: unknown): void {
  const raw = error instanceof Error ? error.message : "unexpected error";
  const safe = raw
    .replace(/[A-Za-z0-9_\-]{24,}/g, "[redacted]")
    .replace(/\s+/g, " ")
    .slice(0, 240);
  console.error(`[${context}] ${safe}`);
}
