// Harness configuration: the `accessibilityHarness` object in the package.json
// of the project under test. The engine holds no design system's names; this
// object supplies them (see docs/engine-boundary.md).
//
// The file is found by walking up from this module's directory, never from the
// working directory, because native setup runs inside the Aloud checkout,
// which has a package.json of its own. Uses only Node builtins, so the CI plan
// job reads it without npm install.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The first directory at or above `from` whose package.json has the field,
// and the field's value.
export function findConfig(from) {
  for (let directory = from; ; directory = path.dirname(directory)) {
    let manifest;
    try {
      manifest = JSON.parse(
        readFileSync(path.join(directory, "package.json"), "utf8"),
      );
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    if (manifest?.accessibilityHarness)
      return { root: directory, config: manifest.accessibilityHarness };
    if (path.dirname(directory) === directory)
      throw new Error(
        "No package.json above the harness has an accessibilityHarness field",
      );
  }
}

// Checks the field and fills in what is optional. componentNames spells out
// the components whose names are not their directory names in title case. A
// missing or malformed trustedRepositories trusts no repository.
export function settings(config) {
  const text = (name, value) => {
    if (typeof value !== "string")
      throw new Error(`accessibilityHarness.${name} must be a string`);
    return value;
  };
  const names = config.componentNames ?? {};
  if (
    typeof names !== "object" ||
    Array.isArray(names) ||
    Object.values(names).some((name) => typeof name !== "string")
  )
    throw new Error(
      "accessibilityHarness.componentNames must map components to names",
    );
  const trusted = Array.isArray(config.trustedRepositories)
    ? config.trustedRepositories.filter(
        (repository) => typeof repository === "string" && repository !== "",
      )
    : [];
  return Object.freeze({
    project: text("project", config.project),
    components: Object.freeze({
      root: text("components.root", config.components?.root),
      prefix: text("components.prefix", config.components?.prefix),
    }),
    catalog: text("catalog", config.catalog),
    adapter: text("adapter", config.adapter),
    checkIdPrefixes: text("checkIdPrefixes", config.checkIdPrefixes),
    componentNames: Object.freeze({ ...names }),
    trustedRepositories: Object.freeze(trusted),
  });
}

const found = findConfig(path.dirname(fileURLToPath(import.meta.url)));

// The project's root directory, which every configured path is relative to.
export const root = found.root;
export const config = settings(found.config);

// Whether a GITHUB_REPOSITORY value names a repository the configuration
// trusts with lanes that change desktop settings. An empty list trusts none.
export const isTrustedRepository = (
  repository,
  trusted = config.trustedRepositories,
) =>
  typeof repository === "string" &&
  repository !== "" &&
  Array.isArray(trusted) &&
  trusted.includes(repository);
