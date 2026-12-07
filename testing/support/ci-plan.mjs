#!/usr/bin/env node
// CI plan: chooses the components each accessibility.yml lane tests, from the
// test files on disk, so adding a component's tests adds its jobs.
//
//   node testing/support/ci-plan.mjs [--components list]
//
// Prints one `name=<JSON>` line per lane for $GITHUB_OUTPUT: `browser` and
// `windows_contrast` list components, `screen_reader` lists { component,
// reader } pairs. Every component is tested in every lane it has tests for,
// and --components (a comma list, blank for all) narrows the run. Uses only
// Node builtins, so the plan job needs no npm install.
import { readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { config, root } from "./harness-config.mjs";

export const readers = ["macos-voiceover", "windows-nvda"];

// The suffix rules of testing/support/vitest-projects.mjs: native and windows
// files run in their own lanes, unit files run in harness/unit and every other
// suffix is a browser environment.
const suffixLanes = { native: "native", windows: "windows", unit: null };

// Matches <root>/<prefix><name>/<file>.test.mjs, the harness configuration's
// component test files, capturing the name and the file's suffix.
const literal = (text) => text.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");
export const componentTestFile = ({ root: suites, prefix }) =>
  new RegExp(
    `^${literal(`${suites}/${prefix}`)}([^/]+)\\/[^/.]+(?:\\.([a-z-]+))?\\.test\\.mjs$`,
  );
const testFile = componentTestFile(config.components);

// files: repository paths of the component test files. requested: component
// names, empty for all.
export function plan({ files, requested = [] }) {
  const lanes = { browser: new Set(), native: new Set(), windows: new Set() };
  for (const file of files) {
    const match = file.match(testFile);
    if (!match) continue;
    const [, component, suffix = ""] = match;
    const lane = suffix in suffixLanes ? suffixLanes[suffix] : "browser";
    if (lane) lanes[lane].add(component);
  }

  const tested = new Set(
    Object.values(lanes).flatMap((components) => [...components]),
  );
  const unknown = requested.filter((component) => !tested.has(component));
  if (unknown.length)
    throw new Error(`No tests for requested components: ${unknown.join(", ")}`);

  const select = (lane) =>
    [...lanes[lane]]
      .filter(
        (component) => requested.length === 0 || requested.includes(component),
      )
      .sort();

  return {
    browser: select("browser"),
    screenReader: select("native").flatMap((component) =>
      readers.map((reader) => ({ component, reader })),
    ),
    windowsContrast: select("windows"),
  };
}

async function testFiles(directory) {
  const found = [];
  for (const entry of await readdir(path.join(root, directory), {
    withFileTypes: true,
  })) {
    const file = path.posix.join(directory, entry.name);
    if (entry.isDirectory() && entry.name !== "node_modules")
      found.push(...(await testFiles(file)));
    else if (entry.isFile() && entry.name.endsWith(".test.mjs"))
      found.push(file);
  }
  return found;
}

async function main(argv) {
  const { values } = parseArgs({
    args: argv,
    options: { components: { type: "string", default: "" } },
  });
  const requested = values.components
    .split(",")
    .map((component) => component.trim())
    .filter(Boolean);

  const lanes = plan({
    files: await testFiles(config.components.root),
    requested,
  });
  process.stdout.write(
    [
      `browser=${JSON.stringify(lanes.browser)}`,
      `screen_reader=${JSON.stringify(lanes.screenReader)}`,
      `screen_reader_macos=${JSON.stringify(lanes.screenReader.filter(({ reader }) => reader === "macos-voiceover"))}`,
      `screen_reader_windows=${JSON.stringify(lanes.screenReader.filter(({ reader }) => reader === "windows-nvda"))}`,
      `windows_contrast=${JSON.stringify(lanes.windowsContrast)}`,
    ].join("\n") + "\n",
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  await main(process.argv.slice(2));
