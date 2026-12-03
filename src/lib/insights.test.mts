import assert from "node:assert/strict";
import { test } from "node:test";
import {
  chaosScore,
  classifyArchetype,
  countDelta,
  pickChaoticCommit,
  stampFromIso,
  type TimedCommit,
} from "./insights.ts";

function commit(partial: Partial<TimedCommit> & { hour: number }): TimedCommit {
  return {
    at: "2026-04-01T00:00:00Z",
    weekday: 3,
    message: "fix the parser",
    repo: "sehmaluva/minija",
    ...partial,
  };
}

test("commit stamps keep the written hour", () => {
  assert.deepEqual(stampFromIso("2026-10-10T23:17:35.000+02:00"), { hour: 23, weekday: 6 });
  assert.equal(stampFromIso("not-a-date"), null);
});

test("night owl needs a real share of late commits", () => {
  const commits = [
    ...Array.from({ length: 20 }, () => commit({ hour: 23, weekday: 2 })),
    ...Array.from({ length: 5 }, () => commit({ hour: 11, weekday: 2 })),
  ];
  const result = classifyArchetype({ commits, totalCommits: 25, totalReviews: 2, totalPRs: 1 });
  assert.equal(result?.id, "night-owl");
  assert.match(result?.line ?? "", /20 of 25/);
});

test("a tiny sample does not invent a personality", () => {
  const result = classifyArchetype({
    commits: [commit({ hour: 23 })],
    totalCommits: 4,
    totalReviews: 0,
    totalPRs: 0,
  });
  assert.equal(result, null);
});

test("reviewer uses official totals", () => {
  const result = classifyArchetype({
    commits: Array.from({ length: 20 }, () => commit({ hour: 11 })),
    totalCommits: 100,
    totalReviews: 90,
    totalPRs: 4,
  });
  assert.equal(result?.id, "reviewer");
  assert.match(result?.basis ?? "", /contribution totals/);
});

test("chaos ignores tidy commits and merge commits", () => {
  assert.equal(chaosScore("fix: handle empty username"), -3);
  assert.equal(chaosScore("Merge pull request #12 from sehmaluva/dev"), 0);
  const picked = pickChaoticCommit([
    commit({ hour: 1, message: "fix: handle empty username" }),
    commit({ hour: 2, message: "WIP asdf please don't look" }),
  ]);
  assert.equal(picked?.message, "WIP asdf please don't look");
});

test("deltas stay honest when last year was zero", () => {
  assert.equal(countDelta(12, 0).label, "12 now. That stretch last year was 0.");
  assert.match(countDelta(120, 100).label, /\+20 \(\+20%\)/);
});
