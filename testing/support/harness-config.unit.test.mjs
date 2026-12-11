// Proves the engine finds the project's configuration from its own directory
// and that a missing or empty repository list trusts nothing.
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import {
  config,
  findConfig,
  isTrustedRepository,
  root,
  settings,
} from "./harness-config.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, "../..");
const valid = {
  project: "Example",
  components: { root: "suites", prefix: "ex-" },
  catalog: "catalog",
  adapter: "adapter.mjs",
  checkIdPrefixes: "check-id-prefixes.json",
};

describe("harness configuration", () => {
  test("reads the project's package.json from the engine directory", () => {
    expect(root).toBe(projectRoot);
    expect(config).toEqual({
      project: "USWDS",
      components: { root: "testing/components", prefix: "usa-" },
      catalog: "docs/accessibility",
      adapter: "testing/uswds/adapter.mjs",
      checkIdPrefixes: "testing/uswds/check-id-prefixes.json",
      componentNames: {
        "in-page-navigation": "In-page navigation",
        "input-prefix-suffix": "Input prefix or suffix",
      },
      trustedRepositories: ["uswds/uswds"],
    });
  });

  test("skips a package.json without the field", () => {
    // The native setup tools have a package.json of their own.
    expect(findConfig(path.join(here, "native/tools")).root).toBe(projectRoot);
  });

  test("refuses to run without a configuration", async () => {
    const scratch = await mkdtemp(path.join(tmpdir(), "harness-config-"));
    try {
      await mkdir(path.join(scratch, "engine"));
      await writeFile(path.join(scratch, "package.json"), '{"name":"x"}');
      expect(() => findConfig(path.join(scratch, "engine"))).toThrow(
        "No package.json above the harness has an accessibilityHarness field",
      );
    } finally {
      await rm(scratch, { recursive: true });
    }
  });

  test("requires every named setting", () => {
    expect(() => settings({ ...valid, project: undefined })).toThrow(
      "accessibilityHarness.project must be a string",
    );
    expect(() =>
      settings({ ...valid, components: { root: "suites" } }),
    ).toThrow("accessibilityHarness.components.prefix must be a string");
    expect(() => settings({ ...valid, catalog: 1 })).toThrow(
      "accessibilityHarness.catalog must be a string",
    );
    expect(() => settings({ ...valid, checkIdPrefixes: undefined })).toThrow(
      "accessibilityHarness.checkIdPrefixes must be a string",
    );
  });

  test("takes component names as text, and none by default", () => {
    expect(settings(valid).componentNames).toEqual({});
    expect(
      settings({ ...valid, componentNames: { "ex-a": "Example A" } })
        .componentNames,
    ).toEqual({ "ex-a": "Example A" });
    for (const componentNames of [[], "Example A", { "ex-a": 1 }])
      expect(() => settings({ ...valid, componentNames })).toThrow(
        "accessibilityHarness.componentNames must map components to names",
      );
  });

  test("cannot be changed after it is read", () => {
    expect(Object.isFrozen(config)).toBe(true);
    expect(Object.isFrozen(config.trustedRepositories)).toBe(true);
    expect(Object.isFrozen(config.componentNames)).toBe(true);
    expect(() => config.trustedRepositories.push("fork/harness")).toThrow();
  });
});

describe("trusted repositories", () => {
  test("trusts only the configured repository by default", () => {
    expect(isTrustedRepository("uswds/uswds")).toBe(true);
    for (const repository of [
      "fork/uswds",
      "uswds/uswds-sandbox",
      "USWDS/uswds",
      "uswds/uswds ",
      "",
      undefined,
    ])
      expect(isTrustedRepository(repository)).toBe(false);
  });

  test("trusts nothing when the list is missing or empty", () => {
    for (const trustedRepositories of [undefined, null, [], "", "a/b", {}]) {
      const { trustedRepositories: trusted } = settings({
        ...valid,
        trustedRepositories,
      });
      expect(trusted).toEqual([]);
      expect(isTrustedRepository("a/b", trusted)).toBe(false);
      expect(isTrustedRepository("", trusted)).toBe(false);
    }
    expect(isTrustedRepository("a/b", null)).toBe(false);
  });

  test("ignores blank and non-text entries", () => {
    const { trustedRepositories: trusted } = settings({
      ...valid,
      trustedRepositories: ["", null, 1, "a/b"],
    });
    expect(trusted).toEqual(["a/b"]);
    expect(isTrustedRepository("", trusted)).toBe(false);
    expect(isTrustedRepository(undefined, [""])).toBe(false);
  });
});
