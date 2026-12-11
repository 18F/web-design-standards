import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * Render the component's actual Twig file with each story's own parameter
 * file. Do not repair its markup here.
 */
const source = "packages/usa-icon-list/src";
const template = "usa-icon-list.twig";
const content = {
  default: "usa-icon-list.json",
  "custom-rich": "usa-icon-list~custom-size-rich.json",
  "custom-size": "usa-icon-list~custom-size.json",
  rich: "usa-icon-list~rich-content.json",
  simple: "usa-icon-list~simple-content.json",
};

export const variants = Object.keys(content);
export const integrations = [];

/** The markup of a variant as rendered, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(content, variant))
    throw new Error(`Unknown icon list variant: ${variant}`);
  return Twig.twig({
    path: path.join(source, template),
    async: false,
    rethrow: true,
  }).render(
    JSON.parse(
      await readFile(path.join(source, "content", content[variant]), "utf8"),
    ),
  );
}

/**
 * Bare pages without USWDS assets. They show how the screen reader in this
 * runner announces an ordinary HTML list, with and without its markers,
 * before any USWDS styling is involved.
 */
const probeMarkup = (unmarked) =>
  `<ul${unmarked ? ' style="list-style: none"' : ""}><li>Probe item</li><li>Probe item</li><li>Probe item</li></ul>`;

/**
 * The Twig references the sprite at ./img/, which a site serves beside its
 * pages; /img/ maps to the same built images.
 */
export function startFixtureServer() {
  return startServer({
    name: "icon-list",
    title: "Icon list accessibility test",
    heading: "Icon list test",
    plural: "icon lists",
    consumerScript: "",
    assets: { "/img/": "dist/img" },
    render: async (pathname, searchParams) => {
      if (pathname === "/")
        return {
          markup: await rawMarkupFor(searchParams.get("variant") || "default"),
        };
      if (pathname === "/native-prerequisite")
        return {
          markup: probeMarkup(searchParams.get("unmarked") === "1"),
          bare: true,
        };
      return undefined;
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
