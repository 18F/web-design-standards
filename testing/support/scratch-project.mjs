// A throwaway project for the engine's own tests: a copy of testing/support/
// with a package.json whose harness configuration each test chooses. The
// configuration is read once and frozen, so a test asks the copy from a fresh
// process started in the scratch directory.
import { cp, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { root } from "./harness-config.mjs";

const engine = path.dirname(fileURLToPath(import.meta.url));

// Every runner condition of the hosted desktop lanes but the repository.
export const hostedRunner = {
  GITHUB_ACTIONS: "true",
  RUNNER_ENVIRONMENT: "github-hosted",
  RUNNER_OS: "Windows",
  ACCESSIBILITY_WINDOWS_CONTRAST: "1",
  NATIVE_DESKTOP_ALLOWED: "1",
};

// trustedRepositories values that must trust nothing, by what is wrong with
// them.
export const untrustingLists = {
  "no list": undefined,
  "an empty list": [],
  "a blank entry": [""],
  "a null list": null,
  "a name that is not in a list": "uswds/uswds",
};

// Only the variables named here reach a child process.
export const childEnvironment = (variables) =>
  Object.fromEntries(
    Object.entries({
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      ...variables,
    }).filter(([, value]) => value !== undefined),
  );

export async function scratchProject() {
  const directory = await mkdtemp(path.join(tmpdir(), "harness-scratch-"));
  await cp(engine, path.join(directory, "testing/support"), {
    recursive: true,
    filter: (source) => path.basename(source) !== "node_modules",
  });
  // Engine modules import Vitest, Playwright and pngjs.
  await symlink(
    path.join(root, "node_modules"),
    path.join(directory, "node_modules"),
    "junction",
  );
  return {
    directory,
    // Gives the project a configuration with this trustedRepositories.
    configure: (trustedRepositories) =>
      writeFile(
        path.join(directory, "package.json"),
        JSON.stringify({
          name: "scratch",
          private: true,
          imports: { "#support/*": "./testing/support/*" },
          accessibilityHarness: {
            project: "Example",
            components: { root: "suites", prefix: "ex-" },
            catalog: "catalog",
            adapter: "adapter.mjs",
            checkIdPrefixes: "check-id-prefixes.json",
            trustedRepositories,
          },
        }),
      ),
    remove: () => rm(directory, { recursive: true, force: true }),
  };
}
