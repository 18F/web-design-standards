// Loads the design-system adapter the harness configuration names: the assets
// every fixture page serves and loads, and the class and selector conventions
// of the shared page shell. See docs/engine-boundary.md#design-system-adapter.
import { createRequire } from "node:module";
import path from "node:path";
import { config, root } from "./harness-config.mjs";

// Checks that a module has every export the engine reads.
export function checkAdapter(module, name) {
  const fail = (what) => {
    throw new Error(`The adapter ${name} must export ${what}`);
  };
  const texts = (value) =>
    Array.isArray(value) && value.every((item) => typeof item === "string");
  if (
    typeof module.assets !== "object" ||
    module.assets === null ||
    !texts(Object.values(module.assets))
  )
    fail("assets, an object of path prefixes and directories");
  for (const list of ["stylesheets", "scripts", "sassLoadPaths"])
    if (!texts(module[list])) fail(`${list}, a list of strings`);
  if (typeof module.componentSelector !== "function")
    fail("componentSelector, a function of the component name");
  if (
    typeof module.card?.container !== "string" ||
    typeof module.card?.body !== "string"
  )
    fail("card, the container and body classes of the card layout");
  if (!["undefined", "string"].includes(typeof module.card.containerStyle))
    fail("card.containerStyle, if any, as CSS declarations");
  return module;
}

// Loaded with require, which takes an ES module without top-level await, so
// this module has none either. Every fixture.mjs imports it while Vitest
// collects the test file, a step with no timeout. When every Windows job hung
// there, this module's await of a dynamic import of the adapter was the only
// top-level await in their module graph; require removes it.
export const adapter = checkAdapter(
  createRequire(import.meta.url)(path.resolve(root, config.adapter)),
  config.adapter,
);
