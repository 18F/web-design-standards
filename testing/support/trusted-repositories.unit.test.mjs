// Proves that a project whose harness configuration trusts no repository can
// run neither the native reader lanes nor the Windows contrast lanes, even on
// a runner that meets every other condition. windows-contrast.pwsh.test.mjs
// proves the same of the PowerShell guard.
//
// Nothing here starts a reader or changes a desktop setting: the guards only
// throw or return.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import {
  childEnvironment,
  hostedRunner,
  scratchProject,
  untrustingLists,
} from "./scratch-project.mjs";

const run = promisify(execFile);
const repositories = ["uswds/uswds", "example/harness", ""];
const readerBlocked =
  "Native accessibility tests require an explicitly enabled, disposable GitHub runner in a trusted repository";
const windowsBlocked =
  "Actual Windows contrast tests for the checkbox require ACCESSIBILITY_WINDOWS_CONTRAST=1 on a disposable GitHub-hosted Windows runner";

let project;
beforeAll(async () => {
  project = await scratchProject();
});
afterAll(async () => {
  await project?.remove();
});

// Each JavaScript guard's answer for each repository, from a fresh process:
// "allowed" or the error it threw.
const ask = `
const { assertHostedReader } = await import("./testing/support/native/driver.mjs");
const { requireDisposableWindows } = await import("./testing/support/windows-contrast.mjs");
const outcome = (guard) => {
  try { guard(); return "allowed"; } catch (error) { return error.message; }
};
const answers = {};
for (const repository of JSON.parse(process.env.REPOSITORIES)) {
  const env = { ...process.env, GITHUB_REPOSITORY: repository };
  answers[repository] = {
    reader: outcome(() => assertHostedReader("macos-voiceover", { env, platform: "darwin" })),
    windows: outcome(() => requireDisposableWindows("checkbox", { env, platform: "win32" })),
  };
}
console.log(JSON.stringify(answers));
`;

async function guards() {
  const { stdout } = await run(
    process.execPath,
    ["--input-type=module", "-e", ask],
    {
      cwd: project.directory,
      env: childEnvironment({
        ...hostedRunner,
        REPOSITORIES: JSON.stringify(repositories),
      }),
    },
  );
  return JSON.parse(stdout);
}

const allowed = { reader: "allowed", windows: "allowed" };
const blocked = { reader: readerBlocked, windows: windowsBlocked };

describe("trusted repositories in a project's configuration", () => {
  test("admit only the repositories the configuration lists", async () => {
    await project.configure(["example/harness"]);
    expect(await guards()).toEqual({
      "uswds/uswds": blocked,
      "example/harness": allowed,
      "": blocked,
    });
  }, 30000);

  test("block every repository without a usable list", async () => {
    for (const [problem, trustedRepositories] of Object.entries(
      untrustingLists,
    )) {
      await project.configure(trustedRepositories);
      expect(await guards(), problem).toEqual(
        Object.fromEntries(repositories.map((name) => [name, blocked])),
      );
    }
  }, 90000);
});
