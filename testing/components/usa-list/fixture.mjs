import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** The component's actual Twig file. Its markup is never repaired here. */
const template = "packages/usa-list/src/usa-list.twig";

export const variants = ["default"];

/**
 * The shipped Twig has no nested list, but the usa-list mixin styles one
 * (`.usa-list ul, .usa-list ol`). The `nested` integration is a consumer
 * example that nests plain lists inside each styled list type, the way that
 * rule expects.
 */
const consumerExamples = {
  nested: `<ul class="usa-list">
  <li>First unordered item
    <ul>
      <li>First nested item</li>
      <li>Second nested item</li>
    </ul>
  </li>
  <li>Second unordered item</li>
</ul>
<ol class="usa-list">
  <li>First ordered item
    <ol>
      <li>First nested step</li>
      <li>Second nested step</li>
    </ol>
  </li>
  <li>Second ordered item</li>
</ol>`,
};
export const integrations = Object.keys(consumerExamples);

/** The markup of a variant or integration as rendered, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (Object.hasOwn(consumerExamples, variant))
    return consumerExamples[variant];
  if (!variants.includes(variant))
    throw new Error(`Unknown list variant: ${variant}`);
  return Twig.twig({ data: await readFile(template, "utf8") }).render({});
}

/**
 * Bare pages without USWDS assets. They show how the screen reader in this
 * runner announces an ordinary HTML list, with and without its markers,
 * before any USWDS styling is involved.
 */
const probeMarkup = (unmarked) =>
  `<h3>Reader probe</h3><ul${unmarked ? ' style="list-style: none"' : ""}><li>Probe item</li><li>Probe item</li><li>Probe item</li></ul>`;

export function startFixtureServer() {
  return startServer({
    name: "list",
    title: "List accessibility test",
    heading: "List test",
    plural: "lists",
    consumerScript: "",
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
