import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

// Render the component's actual Twig files with the data of each shipped
// story. Do not repair their behavior here.
const templates = {
  default: "packages/usa-header/src/usa-header.twig",
  extended:
    "packages/usa-header/src/usa-header--extended/usa-header--extended.twig",
};
const content = {
  default: "packages/usa-header/src/usa-header.json",
  megamenu: "packages/usa-header/src/usa-header~megamenu.json",
  extended:
    "packages/usa-header/src/usa-header--extended/usa-header--extended.json",
  "extended-megamenu":
    "packages/usa-header/src/usa-header--extended/usa-header--extended-megamenu.json",
};
export const variants = Object.keys(content);
export const integrations = [];

const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));

// The story file spreads these defaults under every story's own content, and
// gives both extended stories the secondary links with search.
async function storyArguments(variant) {
  const defaults = {
    search: {
      ...(await readJson(
        "packages/usa-search/src/content/usa-search~small.json",
      )),
      search_js: true,
    },
    ...(await readJson("packages/usa-site-title/src/usa-site-title.json")),
  };
  const story = await readJson(content[variant]);
  if (!variant.startsWith("extended")) return { ...defaults, ...story };
  return {
    ...defaults,
    ...story,
    navSecondaryContent: {
      ...(await readJson(
        "packages/usa-nav/src/usa-nav__secondary/usa-nav__secondary.json",
      )),
      search: true,
    },
  };
}

export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(content, variant))
    throw new Error(`Unknown header variant: ${variant}`);
  const template = Twig.twig({
    path: templates[variant.startsWith("extended") ? "extended" : "default"],
    namespaces: { components: "packages/" },
    async: false,
    rethrow: true,
  });
  return template.render(await storyArguments(variant));
}

// The header is page-level: it sits directly in <body>, before <main>, as the
// USWDS guidance shows. The shared shell nests examples inside <main>, where
// <header> is not a banner landmark and the component's own aria-hidden
// sweep of non-navigation elements would hide <main> and the open navigation
// with it. The focusable buttons before and after give Tab a place to start
// and to land outside the header.
const page = ({ markup, stylesheet }) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Header accessibility test</title><link rel="stylesheet" href="${stylesheet}"></head><body><button id="before-header" type="button">Before header</button>${markup}<main id="main-content"><h1>Header test</h1><p>Page content follows the header.</p><p><a id="page-link" href="#main-content">Page link</a></p><button id="after-header" type="button">After header</button></main><script src="/assets/js/uswds.min.js"></script></body></html>`;

// Same contract as the shared fixture server with a page-level shell. The
// Twig files reference icons at ./img/, which a site serves beside its pages;
// /img/ maps to the same built images.
//
// `wideBreakpoint` compiles wide.scss before the server starts, so the
// `?breakpoint=wide` page loads as fast as the stock one. The compile takes
// seconds, longer than a page load may, so only files that open that page
// pay it, in their setup hook.
export function startFixtureServer({ wideBreakpoint = false } = {}) {
  return startServer({
    name: "header",
    shell: page,
    stylesheets: wideBreakpoint
      ? { "/wide.css": "testing/components/usa-header/wide.scss" }
      : {},
    assets: { "/img/": "dist/img" },
    render: async (pathname, searchParams) => {
      if (pathname !== "/") return undefined;
      const variant = searchParams.get("variant") || "default";
      const breakpoint = searchParams.get("breakpoint") || "default";
      if (!["default", "wide"].includes(breakpoint))
        throw new Error(`Unknown header breakpoint: ${breakpoint}`);
      if (breakpoint === "wide" && !wideBreakpoint)
        throw new Error(
          "breakpoint=wide needs startFixtureServer({ wideBreakpoint: true })",
        );
      return {
        markup: await rawMarkupFor(variant),
        stylesheet:
          breakpoint === "wide" ? "/wide.css" : "/assets/css/uswds.css",
      };
    },
  });
}

await runFixtureServerCli(import.meta.url, () =>
  startFixtureServer({ wideBreakpoint: true }),
);
