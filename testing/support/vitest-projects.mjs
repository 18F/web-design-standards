import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { configDefaults } from "vitest/config";
import EvidenceReporter from "./evidence-reporter.mjs";
import { config, root } from "./harness-config.mjs";

// A test file's suffix selects the project environments it runs in.
// Everything else is the file's own concern: it contains no browser or
// platform conditionals.
//
//   name.test.mjs                 desktop Chromium, Firefox and WebKit
//   name.<browser>.test.mjs       one desktop browser: chromium, firefox, webkit
//   name.touch.test.mjs           touch emulation in Chromium and WebKit
//   name.<browser>-touch.test.mjs touch emulation in one browser
//   name.zoom.test.mjs            real Chromium tab zoom
//   name.unit.test.mjs            Node only, no browser
//   name.native.test.mjs          hosted screen readers (native config only)
//   name.windows.test.mjs         Windows contrast themes (windows config only)
export const suffixEnvironments = {
  "": ["chromium", "firefox", "webkit"],
  chromium: ["chromium"],
  firefox: ["firefox"],
  webkit: ["webkit"],
  touch: ["chromium-touch", "webkit-touch"],
  "chromium-touch": ["chromium-touch"],
  "webkit-touch": ["webkit-touch"],
  zoom: ["chromium-zoom"],
  unit: ["unit"],
  native: ["native"],
  windows: ["windows-contrast"],
};

// A component's suite directory is <components.root>/<components.prefix><name>
// in the harness configuration: testing/components/usa-<name> for USWDS.
const { root: suites, prefix } = config.components;
export const directory = (component) => `${suites}/${prefix}${component}`;

const suiteRoot = path.join(root, suites);
const componentDirectories = existsSync(suiteRoot)
  ? readdirSync(suiteRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name.startsWith(prefix))
      .map((entry) => entry.name)
      .sort()
  : [];
const hasTests = (name) =>
  readdirSync(path.join(root, suites, name)).some((file) =>
    file.endsWith(".test.mjs"),
  );

// Components under test: every suite directory with a test file, so adding a
// suite registers it without editing this file.
export const components = componentDirectories
  .filter(hasTests)
  .map((name) => name.slice(prefix.length));

// Every component the requirements report tracks: the components under test,
// then every other directory with a requirements.csv, whose tests are not
// written yet (see testing/support/scaffold-component.mjs).
export const trackedComponents = [
  ...components,
  ...componentDirectories
    .filter(
      (name) =>
        !hasTests(name) &&
        existsSync(path.join(root, suites, name, "requirements.csv")),
    )
    .map((name) => name.slice(prefix.length)),
];

// Files with any environment suffix except the ones listed.
export const excludeSuffixes = (component, keep = []) => [
  ...configDefaults.exclude,
  ...Object.keys(suffixEnvironments)
    .filter((suffix) => suffix && !keep.includes(suffix))
    .map((suffix) => `${directory(component)}/*.${suffix}.test.mjs`),
];

export const shared = {
  environment: "node",
  retry: 0,
  // expect.poll defaults to 1 second, and hosted CI runners can be up to five
  // times slower than a laptop, so a correct state that settles late failed.
  expect: { requireAssertions: true, poll: { timeout: 5000 } },
  // Gives each test its line, so the report links a switched-off or failed
  // test to its code.
  includeTaskLocation: true,
};

export const reporters = (output) => [
  "verbose",
  ["json", { outputFile: path.join(output, "results.json") }],
  ["junit", { outputFile: path.join(output, "junit.xml") }],
  new EvidenceReporter({ outputFile: path.join(output, "evidence.json") }),
];
