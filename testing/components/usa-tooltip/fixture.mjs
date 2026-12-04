import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * Render the component's actual Twig files. Do not repair their behavior here.
 * The stories pass no arguments, so each template renders as it stands. The
 * three upstream test patterns are the only stories with link, span, icon
 * and footer triggers, so they are variants too.
 */
const source = "packages/usa-tooltip/src";
const stories = {
  default: "usa-tooltip.twig",
  utility: "usa-tooltip--utilities.twig",
  test: "test/test-patterns/test-usa-tooltip-utilities.twig",
  "no-wrapper": "test/test-patterns/test-usa-tooltip-no-wrapper.twig",
  "non-button": "test/test-patterns/test-usa-tooltip-non-button.twig",
};

export const variants = Object.keys(stories);
export const integrations = [];

export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(stories, variant))
    throw new Error(`Unknown tooltip variant: ${variant}`);
  const template = Twig.twig({
    data: await readFile(path.join(source, stories[variant]), "utf8"),
  });
  return template.render({});
}

/**
 * Observes activation without handling it: each click that reaches a trigger,
 * recorded by its visible text, its aria-label or, for an image link, the
 * image's alt text.
 */
const consumerScript = `
  window.tooltipClicks = [];
  document.addEventListener('click', event => {
    const trigger = event.target.closest('.usa-tooltip__trigger');
    if (trigger) window.tooltipClicks.push(trigger.getAttribute('aria-label') ?? (trigger.textContent.trim() || trigger.querySelector('img')?.alt));
  }, true);
`;

export function startFixtureServer() {
  return startServer({
    name: "tooltip",
    title: "Tooltip accessibility test",
    heading: "Tooltip test",
    plural: "tooltips",
    stickyHeading: "Help topics",
    consumerScript,
    // Storybook serves the sprite and footer images beside the story, so the
    // templates reference ./img/; this serves the built images at that path.
    assets: { "/img/": "dist/img" },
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
