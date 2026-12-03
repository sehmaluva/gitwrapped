import assert from "node:assert/strict";
import { test } from "node:test";
import {
  sanitizeAuthErrorCode,
  isGitHubUsername,
  isSafeGitHubRepoUrl,
  parseYearParam,
  safeAvatarUrl,
  safeCountrySlug,
  safeFileSlug,
  safeHexColor,
  safeRedirectUrl,
  safeRepoUrl,
} from "./validate.ts";

test("auth error codes are an allowlist", () => {
  assert.equal(sanitizeAuthErrorCode("FetchError"), "FetchError");
  assert.equal(sanitizeAuthErrorCode("<script>alert(1)</script>"), null);
  assert.equal(sanitizeAuthErrorCode("https://evil.example"), null);
  assert.equal(sanitizeAuthErrorCode(null), null);
});

test("accepts GitHub usernames and rejects path tricks", () => {
  assert.equal(isGitHubUsername("sehmaluva"), true);
  assert.equal(isGitHubUsername("a"), true);
  assert.equal(isGitHubUsername("good-name"), true);
  assert.equal(isGitHubUsername("-bad"), false);
  assert.equal(isGitHubUsername("bad-"), false);
  assert.equal(isGitHubUsername("has space"), false);
  assert.equal(isGitHubUsername("../etc"), false);
  assert.equal(isGitHubUsername("a".repeat(40)), false);
});

test("year param is a four-digit year in range", () => {
  const current = String(new Date().getFullYear());
  assert.equal(parseYearParam(current), Number(current));
  assert.equal(parseYearParam("2008"), 2008);
  assert.equal(parseYearParam("1999"), null);
  assert.equal(parseYearParam("2026;drop"), null);
  assert.equal(parseYearParam("02026"), null);
  assert.equal(parseYearParam(String(new Date().getFullYear() + 1)), null);
});

test("avatar and repo urls stay on GitHub hosts", () => {
  assert.equal(
    safeAvatarUrl("https://avatars.githubusercontent.com/u/1?v=4"),
    "https://avatars.githubusercontent.com/u/1?v=4"
  );
  assert.equal(safeAvatarUrl("https://evil.example/a.png"), "/logo.svg");
  assert.equal(safeAvatarUrl("javascript:alert(1)"), "/logo.svg");
  assert.equal(isSafeGitHubRepoUrl("https://github.com/sehmaluva/gitwrapped"), true);
  assert.equal(isSafeGitHubRepoUrl("https://github.com.evil.example/sehmaluva/gitwrapped"), false);
  assert.equal(isSafeGitHubRepoUrl("javascript:alert(1)"), false);
  assert.equal(
    safeRepoUrl("sehmaluva", "gitwrapped", "https://evil.example/x"),
    "https://github.com/sehmaluva/gitwrapped"
  );
});

test("country slugs cannot escape the ranking host", () => {
  assert.deepEqual(safeCountrySlug("Harare, Zimbabwe"), { slug: "zimbabwe", name: "Zimbabwe" });
  assert.equal(safeCountrySlug("foo, ../evil.com")?.slug, "evil-com");
  assert.equal(safeCountrySlug("foo, https://evil.example")?.slug, "https-evil-example");
  assert.equal(safeCountrySlug("New York")?.slug, "new-york");
});

test("redirects stay on the application origin", () => {
  const base = "http://localhost:3000";
  assert.equal(safeRedirectUrl("/wrapped", base), "http://localhost:3000/wrapped");
  assert.equal(safeRedirectUrl("https://evil.example", base), base);
  assert.equal(safeRedirectUrl("//evil.example", base), base);
  assert.equal(safeRedirectUrl("javascript:alert(1)", base), base);
  assert.equal(safeFileSlug("sehmaluva"), "sehmaluva");
  assert.equal(safeFileSlug("../../etc"), "etc");
  assert.equal(safeHexColor("#3178c6"), "#3178c6");
  assert.equal(safeHexColor("red;background:url(https://evil)"), null);
});
