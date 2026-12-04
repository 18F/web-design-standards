import { describe, expect, test } from "vitest";
import { requireDisposableWindows } from "./windows-contrast.mjs";

// The guard in front of every Windows contrast change, given a runner's
// environment and platform instead of this process's. The trusted
// repositories are the project's own; trusted-repositories.unit.test.mjs
// covers a project that trusts none, and windows-contrast.pwsh.test.mjs the
// PowerShell guard.
describe("disposable Windows guard", () => {
  const hosted = {
    GITHUB_ACTIONS: "true",
    GITHUB_REPOSITORY: "uswds/uswds",
    RUNNER_ENVIRONMENT: "github-hosted",
    RUNNER_OS: "Windows",
    ACCESSIBILITY_WINDOWS_CONTRAST: "1",
    NATIVE_DESKTOP_ALLOWED: "1",
  };
  const blocked =
    "Actual Windows contrast tests for the checkbox require ACCESSIBILITY_WINDOWS_CONTRAST=1 on a disposable GitHub-hosted Windows runner";
  const guard =
    (env, platform = "win32") =>
    () =>
      requireDisposableWindows("checkbox", { env, platform });

  test("allows a hosted Windows runner in the trusted repository", () => {
    expect(guard(hosted)).not.toThrow();
  });

  test("blocks every other repository", () => {
    for (const GITHUB_REPOSITORY of [
      "fork/uswds",
      "uswds/uswds-sandbox",
      "USWDS/uswds",
      "",
      undefined,
    ])
      expect(guard({ ...hosted, GITHUB_REPOSITORY })).toThrow(blocked);
  });

  test("still requires every other runner condition", () => {
    for (const [name, wrong] of [
      ["GITHUB_ACTIONS", "false"],
      ["RUNNER_ENVIRONMENT", "self-hosted"],
      ["RUNNER_OS", "Linux"],
      ["ACCESSIBILITY_WINDOWS_CONTRAST", "0"],
      ["NATIVE_DESKTOP_ALLOWED", "0"],
    ]) {
      expect(guard({ ...hosted, [name]: wrong })).toThrow(blocked);
      expect(guard({ ...hosted, [name]: undefined })).toThrow(blocked);
    }
    for (const platform of ["darwin", "linux"])
      expect(guard(hosted, platform)).toThrow(blocked);
  });
});
