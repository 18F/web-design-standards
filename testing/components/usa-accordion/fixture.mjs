import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** Render the component's actual Twig file. Do not repair its behavior here. */
const template = "packages/usa-accordion/src/usa-accordion.twig";
const content = "packages/usa-accordion/src/content";

/** The shipped stories, rendered from their own parameter files. */
const stories = {
  default: "usa-accordion.json",
  bordered: "usa-accordion~bordered.json",
  multiselectable: "usa-accordion~multiselectable.json",
  "icon-start": "usa-accordion~icon-start.json",
  "icon-end": "usa-accordion~icon-end.json",
};

const longTitle =
  "Freedom of religion, speech, the press, assembly and the right to petition the government for a redress of grievances";
const longPanel = Array.from(
  { length: 12 },
  (_, index) =>
    `<p>Paragraph ${index + 1} of the long panel. Congress shall make no law respecting an establishment of religion, or prohibiting the free exercise thereof.</p>`,
).join("");

/**
 * Consumer examples built through the documented Twig parameters only: the
 * shipped default story with different titles or panel content.
 */
const consumerExamples = {
  // A link inside the open first panel, so Tab has content to enter.
  linked: (story) => ({
    ...story,
    items: story.items.map((item, index) =>
      index === 0
        ? {
            ...item,
            content: `<p>Read the <a id="panel-link" href="/amendments">full text of the First Amendment</a>.</p>`,
          }
        : item,
    ),
  }),
  // Long titles that must wrap beside the icon.
  "long-title": (story) => ({
    ...story,
    items: story.items.map((item) => ({ ...item, title: longTitle })),
  }),
  "long-title-end": (story) => ({
    ...story,
    modifier: "usa-accordion--icon-end",
    items: story.items.map((item) => ({ ...item, title: longTitle })),
  }),
  // First and second panels taller than the viewport, the first open. Opening
  // the second closes the first, which moves the second button upward.
  "long-panel": (story) => ({
    ...story,
    items: story.items.map((item, index) =>
      index < 2 ? { ...item, content: longPanel } : item,
    ),
  }),
};

export const variants = Object.keys(stories);
export const integrations = Object.keys(consumerExamples);

async function parametersFor(variant) {
  if (Object.hasOwn(stories, variant))
    return JSON.parse(
      await readFile(path.join(content, stories[variant]), "utf8"),
    );
  if (Object.hasOwn(consumerExamples, variant))
    return consumerExamples[variant](await parametersFor("default"));
  throw new Error(`Unknown accordion variant: ${variant}`);
}

export async function rawMarkupFor(variant) {
  return Twig.twig({ data: await readFile(template, "utf8") }).render(
    await parametersFor(variant),
  );
}

export function startFixtureServer() {
  return startServer({
    name: "accordion",
    title: "Accordion accessibility test",
    heading: "Accordion test",
    plural: "accordions",
    consumerScript: "",
    render: async (pathname, searchParams) =>
      pathname === "/"
        ? {
            markup: await rawMarkupFor(
              searchParams.get("variant") || "default",
            ),
          }
        : undefined,
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
