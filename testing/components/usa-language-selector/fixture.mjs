import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  sharedShell,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * Render the component's actual Twig files with each story's own parameter
 * file. Do not repair their behavior here.
 */
const source = "packages/usa-language-selector/src";
const stories = {
  default: {
    template: "usa-language-selector.twig",
    content: "usa-language-selector.json",
  },
  "three-or-more": {
    template:
      "usa-language-selector--three-or-more/usa-language-selector--three-or-more.twig",
    content:
      "usa-language-selector--three-or-more/usa-language-selector--three-or-more.json",
  },
  "in-header": {
    template:
      "usa-language-selector--header/usa-language-selector--header.twig",
    content: "usa-language-selector--header/usa-language-selector--header.json",
  },
  unstyled: {
    template:
      "usa-language-selector--unstyled/usa-language-selector--unstyled.twig",
    content:
      "usa-language-selector--unstyled/usa-language-selector--unstyled.json",
  },
};

export const variants = Object.keys(stories);
export const integrations = [];

export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(stories, variant))
    throw new Error(`Unknown language selector variant: ${variant}`);
  const { template, content } = stories[variant];
  return Twig.twig({
    path: path.join(source, template),
    namespaces: { components: "packages/" },
    async: false,
    rethrow: true,
  }).render(JSON.parse(await readFile(path.join(source, content), "utf8")));
}

/**
 * The other stories sit in the shared shell's plain layout. Its sentinels read
 * "Before language selector" and "After language selector".
 */
const storyShell = sharedShell({
  name: "language-selector",
  title: "Language selector accessibility test",
  heading: "Language selector test",
  plural: "language selector",
  hasTheme: false,
  exampleClass: () => "",
  consumerScript: "",
});

/**
 * The shared shell cannot hold the in-header example: it nests the example in
 * a 40rem <main>, where <header> is no banner landmark and the desktop header
 * has no room. The in-header example is page-level, like the header suite's
 * pages: its header sits directly in <body> before <main>, between the same
 * sentinels. The page has no theme or layout.
 */
function headerPage(markup, searchParams) {
  if (searchParams.has("theme") || searchParams.has("layout"))
    throw new Error(
      "The language-selector in-header page has no theme or layout",
    );
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Language selector accessibility test</title><link rel="stylesheet" href="/assets/css/uswds.css"><style>body{margin:0}</style></head><body><button id="before-language-selector" type="button">Before language selector</button><div id="language-selector-example">${markup}</div><main id="main-content"><h1>Language selector test</h1><p>Page content follows the header.</p><button id="after-language-selector" type="button">After language selector</button></main><script src="/assets/js/uswds.min.js"></script></body></html>`;
}

const page = ({ markup, pageLevel }, searchParams) =>
  pageLevel
    ? headerPage(markup, searchParams)
    : storyShell({ markup }, searchParams);

/**
 * The in-header Twig references icons at ./img/, which a site serves beside
 * its pages; /img/ maps to the same built images.
 */
export function startFixtureServer() {
  return startServer({
    name: "language-selector",
    shell: page,
    assets: { "/img/": "dist/img" },
    render: async (pathname, searchParams) => {
      if (pathname !== "/") return undefined;
      const variant = searchParams.get("variant") || "default";
      return {
        markup: await rawMarkupFor(variant),
        pageLevel: variant === "in-header",
      };
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
