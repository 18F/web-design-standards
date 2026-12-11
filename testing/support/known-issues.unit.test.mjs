// Proves the known-issue registry loads each component's file without
// top-level await, which the configuration and the engine tests that run
// inside Vitest workers need.
import { createRequire } from "node:module";
import { describe, expect, test } from "vitest";
import {
  checkEnvironments,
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
});
