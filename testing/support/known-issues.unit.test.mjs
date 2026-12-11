// Proves the known-issue registry loads each component's file without
// top-level await, which the configuration and the engine tests that run
// inside Vitest workers need.
import { createRequire } from "node:module";
import { describe, expect, test } from "vitest";
import {
  awaitsTriage,
  checkEnvironments,
  checkIssueLink,
  isConfirmedDefect,
  componentKnownIssues,
  sharedKnownIssues,
} from "./known-issues.mjs";

describe("known-issue registry", () => {
  // require refuses a module graph with top-level await; see adapter.mjs.
  test("loads without top-level await", () => {
    const loaded = createRequire(import.meta.url)("./known-issues.mjs");
    expect(loaded.sharedKnownIssues).toEqual(sharedKnownIssues);
    expect(Object.keys(loaded.componentKnownIssues)).toEqual(
      Object.keys(componentKnownIssues),
    );
  });

  test("keys each component's issues by component and keeps them as lists", () => {
    expect(Object.keys(componentKnownIssues).length).toBeGreaterThan(0);
    for (const [component, issues] of Object.entries(componentKnownIssues)) {
      expect(Array.isArray(issues), `${component} issues must be a list`).toBe(
        true,
      );
    }
  });

  test("accepts all environments or a list of known ones", () => {
    for (const environments of [
      "all",
      ["webkit-touch"],
      ["macos-voiceover", "windows-nvda"],
      ["chromium", "windows-contrast"],
    ])
      expect(() =>
        checkEnvironments({ name: "X-OK", environments }),
      ).not.toThrow();
  });

  test("rejects a scope that skipsIn would match by substring or not at all", () => {
    for (const environments of [
      "webkit-touch",
      [],
      ["safari"],
      undefined,
      ["webkit", 1],
    ])
      expect(() => checkEnvironments({ name: "X-BAD", environments })).toThrow(
        /^Known issue X-BAD: environments must be "all" or a list of /,
      );
  });

  test("a core bug is confirmed only once it links a GitHub issue", () => {
    const issue = "https://github.com/uswds/uswds/issues/7100";
    expect(awaitsTriage({ kind: "core-bug" })).toBe(true);
    expect(isConfirmedDefect({ kind: "core-bug" })).toBe(false);
    expect(awaitsTriage({ kind: "core-bug", issue })).toBe(false);
    expect(isConfirmedDefect({ kind: "core-bug", issue })).toBe(true);
    expect(awaitsTriage({ kind: "platform-gap" })).toBe(false);
    expect(() =>
      checkIssueLink({ name: "X-OK", kind: "core-bug", issue }),
    ).not.toThrow();
  });

  test("rejects an issue link that is not a GitHub issue on a core bug", () => {
    for (const entry of [
      { kind: "core-bug", issue: "uswds/uswds#7100" },
      { kind: "core-bug", issue: "https://github.com/uswds/uswds/pull/7100" },
      { kind: "core-bug", issue: "" },
      {
        kind: "platform-gap",
        issue: "https://github.com/uswds/uswds/issues/7100",
      },
    ])
      expect(() => checkIssueLink({ name: "X-BAD", ...entry })).toThrow(
        /^Known issue X-BAD: issue must be the GitHub issue URL/,
      );
  });
});
