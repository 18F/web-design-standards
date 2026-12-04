// Proves that windows-contrast.ps1 reads the project's trusted repositories
// for itself and blocks every repository when the list is missing or empty,
// with every other runner condition still required. Runs in the Windows
// configuration's harness/pwsh project, which needs PowerShell 7 (`pwsh`) on
// PATH, as GitHub's Linux runners have.
//
// The script runs only as a Restore that finds no saved state, so when the
// guard allows a run the script exits before touching anything.
import { execFile } from "node:child_process";
import path from "node:path";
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
const blocked =
  "Windows contrast tests require an explicitly enabled disposable GitHub-hosted Windows runner.";

let project;
beforeAll(async () => {
  project = await scratchProject();
});
afterAll(async () => {
  await project?.remove();
});

// PowerShell wraps and colors an uncaught error to fit a console, so the
// script runs inside a catch that prints only the message.
const quote = (text) => `'${text.replaceAll("'", "''")}'`;

// "allowed" or "blocked" for one run of the script, or its output when it
// fails some other way.
async function script(variables) {
  const file = path.join(
    project.directory,
    "testing/support/windows-contrast.ps1",
  );
  const state = path.join(project.directory, "no-saved-state.json");
  try {
    await run(
      "pwsh",
      [
        "-NoProfile",
        "-NonInteractive",
        "-Command",
        `try { & ${quote(file)} -Action Restore -StateFile ${quote(state)} } catch { [Console]::Error.WriteLine($_.Exception.Message); exit 1 }`,
      ],
      { env: childEnvironment(variables), timeout: 30000 },
    );
    return "allowed";
  } catch (error) {
    return error.stderr?.includes(blocked)
      ? "blocked"
      : `${error.message}\n${error.stdout}${error.stderr}`;
  }
}

const answers = () =>
  Promise.all(
    repositories.map((GITHUB_REPOSITORY) =>
      script({ ...hostedRunner, GITHUB_REPOSITORY }),
    ),
  );

describe("trusted repositories in windows-contrast.ps1", () => {
  test("admit only the repositories the configuration lists", async () => {
    await project.configure(["example/harness"]);
    expect(await answers()).toEqual(["blocked", "allowed", "blocked"]);
  }, 60000);

  test("block every repository without a usable list", async () => {
    for (const [problem, trustedRepositories] of Object.entries(
      untrustingLists,
    )) {
      await project.configure(trustedRepositories);
      expect(await answers(), problem).toEqual([
        "blocked",
        "blocked",
        "blocked",
      ]);
    }
  }, 90000);

  test("still require every other runner condition", async () => {
    await project.configure(["example/harness"]);
    const trusted = { ...hostedRunner, GITHUB_REPOSITORY: "example/harness" };
    const results = await Promise.all(
      Object.keys(hostedRunner).flatMap((name) => [
        script({ ...trusted, [name]: "wrong" }),
        script({ ...trusted, [name]: undefined }),
      ]),
    );
    expect(results).toEqual(results.map(() => "blocked"));
  }, 60000);
});
