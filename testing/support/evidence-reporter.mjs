import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { titleCheckIds } from "./check-ids.mjs";

const require = createRequire(import.meta.url);

async function provenance() {
  const core = path.dirname(require.resolve("playwright-core/package.json"));
  const { browsers } = JSON.parse(
    await readFile(path.join(core, "browsers.json"), "utf8"),
  );
  const git = (...args) =>
    execFileSync("git", args, { encoding: "utf8" }).trim();
  return {
    commit: git("rev-parse", "HEAD"),
    workingTreeDirty:
      git("status", "--porcelain", "--untracked-files=normal") !== "",
    platform: process.platform,
    architecture: process.arch,
    osRelease: os.release(),
    node: process.version,
    vitest: require("vitest/package.json").version,
    playwright: require("playwright/package.json").version,
    expectedBrowserBuilds: browsers
      .filter(({ name }) => ["chromium", "firefox", "webkit"].includes(name))
      .map(({ name, revision, browserVersion }) => ({
        name,
        revision,
        browserVersion,
      })),
    knownBugsEnabled: process.env.RUN_KNOWN_BUGS === "1",
    nativeReader: process.env.ACCESSIBILITY_NATIVE_READER || null,
    windowsContrast: process.env.ACCESSIBILITY_WINDOWS_CONTRAST === "1",
    runnerImage: process.env.ImageOS || null,
    runnerImageVersion: process.env.ImageVersion || null,
    githubRunId: process.env.GITHUB_RUN_ID || null,
    githubRunAttempt: process.env.GITHUB_RUN_ATTEMPT || null,
  };
}

// The first line of an error, capped so one long line (a serialized DOM
// snapshot or a whole accessibility tree) cannot swell evidence.json or the
// report pages that quote it.
export const errorLineLimit = 300;
export function firstErrorLine(message) {
  if (typeof message !== "string" || message === "")
    return "Error with no message";
  const [line] = message.split("\n");
  return line.length > errorLineLimit
    ? `${line.slice(0, errorLineLimit)}...`
    : line;
}

// The describe titles from a suite up to its test file.
function describePath(suite) {
  const titles = [];
  for (let node = suite; node.type === "suite"; node = node.parent)
    titles.unshift(node.name);
  return titles;
}

// Writes evidence.json: run provenance, one record per test with the project
// (<component>/<environment>), file and line, check ID, tags and outcome, and
// one record per error raised outside a test: a file that failed to load or a
// beforeAll hook that threw. Such an error leaves the tests beneath it with no
// result or skipped. The requirements report reads this file; it does not
// interpret results itself.
export default class EvidenceReporter {
  constructor({ outputFile }) {
    this.outputFile = outputFile;
  }

  async onInit() {
    this.startedAt = new Date().toISOString();
    this.provenance = await provenance();
  }

  async onTestRunEnd(testModules, unhandledErrors) {
    const tests = [];
    const fileErrors = [];
    for (const testModule of testModules) {
      const [component, environment] = testModule.project.name.split("/");
      for (const scope of [testModule, ...testModule.children.allSuites()])
        for (const { message } of scope.errors())
          fileErrors.push({
            project: testModule.project.name,
            component,
            environment,
            file: testModule.relativeModuleId,
            describePath: describePath(scope),
            error: firstErrorLine(message),
          });
      for (const testCase of testModule.children.allTests()) {
        const { state, errors = [] } = testCase.result();
        tests.push({
          project: testModule.project.name,
          component,
          environment,
          file: testModule.relativeModuleId,
          line: testCase.location?.line ?? null,
          fullName: testCase.fullName,
          ids: titleCheckIds(testCase.name),
          tags: testCase.tags,
          state,
          durationMs: testCase.diagnostic()?.duration ?? null,
          errors: errors.map(({ message }) => firstErrorLine(message)),
        });
      }
    }
    await mkdir(path.dirname(this.outputFile), { recursive: true });
    await writeFile(
      this.outputFile,
      `${JSON.stringify(
        {
          startedAt: this.startedAt,
          finishedAt: new Date().toISOString(),
          provenance: this.provenance,
          unhandledErrors: unhandledErrors.length,
          fileErrors,
          tests,
        },
        null,
        2,
      )}\n`,
    );
  }
}
