import path from "node:path";
import { fileURLToPath } from "node:url";
import { root } from "./harness-config.mjs";
import { projectTags } from "./known-issues.mjs";
import {
  components,
  directory,
  excludeSuffixes,
  reporters,
  shared,
} from "./vitest-projects.mjs";

// The three Vitest configurations, built from the suites the harness
// configuration names. A project's own vitest.accessibility*.config.mjs files
// only pass these to defineConfig, so they hold no settings of their own.

// The engine's own tests, wherever testing/support/ sits in the project.
const engine = path
  .relative(root, path.dirname(fileURLToPath(import.meta.url)))
  .split(path.sep)
  .join("/");

// Browser suite: every environment that runs on any Linux, macOS or Windows
// machine. Select one component with `--project 'checkbox/*'`.
export function browserConfig() {
  const output = process.env.ACCESSIBILITY_RESULTS_DIR || "test-results/all";
  const browserTimeouts = { testTimeout: 20000, hookTimeout: 30000 };
  const touchDevices = { chromium: "Pixel 7", webkit: "iPhone 13" };

  return {
    test: {
      reporters: reporters(output),
      maxWorkers: 2,
      projects: [
        {
          test: {
            ...shared,
            name: "harness/unit",
            include: [`${engine}/**/*.unit.test.mjs`],
            tags: projectTags("unit"),
          },
        },
        ...components.flatMap((component) => {
          const files = directory(component);
          return [
            ...["chromium", "firefox", "webkit"].map((browserName) => ({
              test: {
                ...shared,
                ...browserTimeouts,
                name: `${component}/${browserName}`,
                tags: projectTags(browserName),
                include: [`${files}/*.test.mjs`],
                exclude: excludeSuffixes(component, [browserName]),
                provide: { browserName },
              },
            })),
            ...["chromium", "webkit"].map((browserName) => ({
              test: {
                ...shared,
                ...browserTimeouts,
                name: `${component}/${browserName}-touch`,
                tags: projectTags(`${browserName}-touch`),
                include: [
                  `${files}/*.touch.test.mjs`,
                  `${files}/*.${browserName}-touch.test.mjs`,
                ],
                provide: {
                  browserName,
                  touchDevice: touchDevices[browserName],
                },
              },
            })),
            {
              test: {
                ...shared,
                testTimeout: 45000,
                hookTimeout: 30000,
                name: `${component}/chromium-zoom`,
                tags: projectTags("chromium-zoom"),
                include: [`${files}/*.zoom.test.mjs`],
              },
            },
            {
              test: {
                ...shared,
                name: `${component}/unit`,
                tags: projectTags("unit"),
                include: [`${files}/*.unit.test.mjs`],
              },
            },
          ];
        }),
      ],
    },
  };
}

// Hosted screen readers. Runs only on disposable GitHub-hosted runners; see
// native/driver.mjs for the guard.
export function nativeConfig() {
  const reader = process.env.ACCESSIBILITY_NATIVE_READER || "native";
  const output =
    process.env.ACCESSIBILITY_RESULTS_DIR || `test-results/${reader}`;

  return {
    test: {
      reporters: reporters(output),
      maxWorkers: 1,
      projects: components.map((component) => ({
        test: {
          ...shared,
          testTimeout: 180000,
          hookTimeout: 180000,
          name: `${component}/native`,
          tags: projectTags(reader),
          include: [`${directory(component)}/*.native.test.mjs`],
        },
      })),
    },
  };
}

// Windows contrast themes. Changes system settings, so the component projects
// run only on disposable GitHub-hosted Windows runners; see
// windows-contrast.ps1. harness/pwsh runs that script's guard wherever pwsh is
// installed and changes nothing; the harness job runs it on Linux.
export function windowsConfig() {
  const output =
    process.env.ACCESSIBILITY_RESULTS_DIR || "test-results/windows-contrast";

  return {
    test: {
      reporters: reporters(output),
      maxWorkers: 1,
      fileParallelism: false,
      projects: [
        {
          test: {
            ...shared,
            name: "harness/pwsh",
            include: [`${engine}/**/*.pwsh.test.mjs`],
            tags: projectTags("pwsh"),
          },
        },
        ...components.map((component) => ({
          test: {
            ...shared,
            testTimeout: 90000,
            hookTimeout: 90000,
            name: `${component}/windows-contrast`,
            tags: projectTags("windows-contrast"),
            include: [`${directory(component)}/*.windows.test.mjs`],
          },
        })),
      ],
    },
  };
}
