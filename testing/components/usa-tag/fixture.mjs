import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * Render the component's actual Twig file with each story's own parameter
 * file. Do not repair its behavior here.
 */
const source = "packages/usa-tag/src";
const template = "usa-tag.twig";
const content = {
  default: "usa-tag.json",
  big: "usa-tag~big.json",
};

export const variants = Object.keys(content);
export const integrations = [];

/**
 * Words appended to a story's title for `long=1`, enough to wrap a tag across
 * several lines at 320px wide. Commas, a semicolon, parentheses, Q and the
 * cedilla of Ç reach below the baseline, into the band where the next line's
 * background starts.
 */
const longTitle =
  "with a much longer label: façade, soupçon, aperçu (quick; quirky) and a queue of words that keeps going across several lines on a narrow screen";

/**
 * The markup of a variant as rendered, before DOM parsing. `long` passes the
 * story's title with more words through the template's `title` parameter.
 */
export async function rawMarkupFor(variant, { long = false } = {}) {
  if (!Object.hasOwn(content, variant))
    throw new Error(`Unknown tag variant: ${variant}`);
  const parameters = JSON.parse(
    await readFile(path.join(source, "content", content[variant]), "utf8"),
  );
  return Twig.twig({
    path: path.join(source, template),
    async: false,
    rethrow: true,
  }).render(
    long
      ? { ...parameters, title: `${parameters.title} ${longTitle}` }
      : parameters,
  );
}

/**
 * A bare page without USWDS assets: one ordinary span of text in the same
 * place as the tag, between the sentinels. It shows how the screen reader in
 * this runner reads a short piece of inline text before any USWDS markup or
 * styling is involved.
 */
const probeMarkup = "<span>Probe word</span>";

export function startFixtureServer() {
  return startServer({
    name: "tag",
    title: "Tag accessibility test",
    heading: "Tag test",
    plural: "tags",
    consumerScript: "",
    render: async (pathname, searchParams) => {
      if (pathname === "/")
        return {
          markup: await rawMarkupFor(searchParams.get("variant") || "default", {
            long: searchParams.get("long") === "1",
          }),
        };
      if (pathname === "/native-prerequisite")
        return { markup: probeMarkup, bare: true };
      return undefined;
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
