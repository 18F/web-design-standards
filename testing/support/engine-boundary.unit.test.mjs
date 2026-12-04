// Holds the engine to the boundary in docs/engine-boundary.md: nothing in
// testing/support/ imports a component suite or design-system code, so the
// directory can leave the repository as it is. The engine reaches suites only
// through paths the harness configuration names.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

const self = fileURLToPath(import.meta.url);
const engine = path.dirname(self);

async function sources(directory) {
  const found = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory() && entry.name !== "node_modules")
      found.push(...(await sources(file)));
    else if (entry.isFile() && /\.(?:mjs|js)$/.test(entry.name))
      found.push(file);
  }
  return found;
}

// Static import and export specifiers, dynamic imports of a literal, and
// literal URLs resolved against the module.
const specifiers = (source) =>
  [
    ...source.matchAll(
      /\bfrom\s*["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']\s*\)|^\s*import\s*["']([^"']+)["']|new URL\(\s*["']([^"']+)["']\s*,\s*import\.meta\.url/gm,
    ),
  ].map((match) => match.slice(1).find(Boolean));

// The specifier when it leaves the engine, otherwise nothing.
function outsideEngine(specifier, file) {
  if (specifier.startsWith("#")) {
    return specifier.startsWith("#support/") ? undefined : specifier;
  }
  if (!specifier.startsWith(".")) return undefined;
  const target = path.relative(
    engine,
    path.resolve(path.dirname(file), specifier),
  );
  return target.startsWith("..") || path.isAbsolute(target)
    ? specifier
    : undefined;
}

describe("engine boundary", () => {
  test("no engine module imports outside testing/support", async () => {
    const leaks = [];
    // This file's own samples import outside the engine on purpose.
    for (const file of (await sources(engine)).filter((one) => one !== self))
      for (const specifier of specifiers(await readFile(file, "utf8")))
        if (outsideEngine(specifier, file))
          leaks.push(`${path.relative(engine, file)}: ${specifier}`);
    expect(leaks).toEqual([]);
  });

  test("catches each way out of the engine", () => {
    const file = path.join(engine, "native/driver.mjs");
    expect(
      [
        "#components/usa-list/speech.mjs",
        "../../components/usa-list/fixture.mjs",
        "../../../testing/uswds/adapter.mjs",
        "#uswds/adapter.mjs",
      ].map((specifier) => outsideEngine(specifier, file)),
    ).toEqual([
      "#components/usa-list/speech.mjs",
      "../../components/usa-list/fixture.mjs",
      "../../../testing/uswds/adapter.mjs",
      "#uswds/adapter.mjs",
    ]);
    expect(
      [
        "#support/axe.mjs",
        "./speech.mjs",
        "../axe.mjs",
        "node:fs",
        "vitest",
      ].map((specifier) => outsideEngine(specifier, file)),
    ).toEqual([undefined, undefined, undefined, undefined, undefined]);
  });

  test("finds every import form", () => {
    expect(
      specifiers(`import a from "./a.mjs";
export { b } from '../b.mjs';
import "./c.mjs";
const d = await import("#components/d.mjs");
const e = new URL("../e/index.js", import.meta.url);`),
    ).toEqual([
      "./a.mjs",
      "../b.mjs",
      "./c.mjs",
      "#components/d.mjs",
      "../e/index.js",
    ]);
  });
});
