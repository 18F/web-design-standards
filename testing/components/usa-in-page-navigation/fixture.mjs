import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

// Render the component's actual Twig files with the args of each shipped
// story. Do not repair their behavior here.
const source = "packages/usa-in-page-navigation/src";
const patterns = `${source}/test/test-patterns`;

/**
 * Upstream stories, one per `usa-in-page-navigation.stories.js` export. The
 * Test* stories are shipped test patterns with their own markup, so each is a
 * variant rather than an option of the default story.
 */
const stories = {
  default: { template: `${source}/usa-in-page-navigation.twig` },
  "custom-content-selector": {
    template: `${patterns}/test-custom-content-selector.twig`,
    args: { customContentSelector: true },
  },
  "custom-header-selector": {
    template: `${patterns}/test-custom-header-selector.twig`,
    args: { headingType: "All" },
  },
  "hidden-headers": { template: `${patterns}/test-hidden-headers.twig` },
  "minimum-headers": {
    template: `${patterns}/test-minimum-header.twig`,
    args: { headerLevels: 1, minimumHeaderCount: 1 },
  },
  "nested-headers": { template: `${patterns}/test-nested-headers.twig` },
};

/**
 * The minimum headers story with its documented controls set so the page has
 * fewer headings than the minimum, where the script builds no navigation.
 */
const options = {
  "below-minimum": {
    template: `${patterns}/test-minimum-header.twig`,
    args: { headerLevels: 1, minimumHeaderCount: 2 },
  },
};
const parameters = { ...stories, ...options };

export const variants = Object.keys(stories);
export const configurations = Object.keys(options);
/** Consumer examples built around the unchanged default rendering. */
export const integrations = ["sticky-header"];

export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(parameters, variant))
    throw new Error(`Unknown in-page navigation variant: ${variant}`);
  const { template, args } = parameters[variant];
  const content =
    variant === "default"
      ? JSON.parse(
          await readFile(`${source}/usa-in-page-navigation.json`, "utf8"),
        )
      : {};
  return Twig.twig({
    data: await readFile(template, "utf8"),
    rethrow: true,
  }).render({ ...content, ...args });
}

// The consumer's sticky page header is exactly 4rem tall. The consumer sets
// the documented data-scroll-offset to clear it by 2rem, and
// sticky-header.scss raises the aside's documented top setting to clear it.
export const stickyHeaderHeight = 64;
const stickyHeaderOffset = 96;

async function markupFor(variant) {
  if (variant !== "sticky-header") return rawMarkupFor(variant);
  const markup = (await rawMarkupFor("default")).replace(
    'data-scroll-offset="0"',
    `data-scroll-offset="${stickyHeaderOffset}"`,
  );
  return `<header id="sticky-heading">Agency site header</header>${markup}`;
}

const stickyHeaderStyle = `<style>#sticky-heading{box-sizing:border-box;position:sticky;top:0;z-index:1;height:${stickyHeaderHeight}px;padding:1rem;background:white;color:black;border-bottom:2px solid black}</style>`;

// The template renders its own <main> beside the navigation, so the example
// sits directly in <body>: inside the shared shell's <main> it would nest one
// main landmark in another. The focusable buttons before and after give Tab a
// place to start and to land outside the component. The example gets the
// 1rem padding of Storybook's default padded layout, where the stories ship:
// the nested headers story's card group has -8px side margins that assume a
// page gutter.
const page = ({ markup, stylesheet, sticky }) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>In-page navigation accessibility test</title><link rel="stylesheet" href="${stylesheet}">${sticky ? stickyHeaderStyle : ""}</head><body><button id="before-in-page-navigation" type="button">Before in-page navigation</button><div id="in-page-navigation-example" class="padding-2">${markup}</div><button id="after-in-page-navigation" type="button">After in-page navigation</button><script src="/assets/js/uswds.min.js"></script></body></html>`;

// Same contract as the shared fixture server with a page-level shell.
//
// `stickyHeader` compiles sticky-header.scss before the server starts, so the
// sticky header page loads as fast as the others. The compile takes seconds,
// longer than a page load may, so only files that open that page pay it.
export function startFixtureServer({ stickyHeader = false } = {}) {
  return startServer({
    name: "in-page-navigation",
    shell: page,
    stylesheets: stickyHeader
      ? {
          "/sticky-header.css":
            "testing/components/usa-in-page-navigation/sticky-header.scss",
        }
      : {},
    render: async (pathname, searchParams) => {
      if (pathname !== "/") return undefined;
      const variant = searchParams.get("variant") || "default";
      const sticky = integrations.includes(variant);
      if (sticky && !stickyHeader)
        throw new Error(
          "variant=sticky-header needs startFixtureServer({ stickyHeader: true })",
        );
      return {
        markup: await markupFor(variant),
        stylesheet: sticky ? "/sticky-header.css" : "/assets/css/uswds.css",
        sticky,
      };
    },
  });
}

await runFixtureServerCli(import.meta.url, () =>
  startFixtureServer({ stickyHeader: true }),
);
