import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * The component's actual Twig files. Their markup is never repaired here. The
 * stories pass no arguments, so each template renders as it stands.
 */
const source = "packages/usa-collection/src";
const stories = {
  default: "usa-collection.twig",
  "fancy-date": "usa-collection--fancy-date.twig",
  media: "usa-collection--media.twig",
  "only-headers": "usa-collection--only-headers.twig",
};
export const variants = Object.keys(stories);
export const integrations = [];

/** The markup of a variant as rendered, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(stories, variant))
    throw new Error(`Unknown collection variant: ${variant}`);
  return Twig.twig({
    data: await readFile(path.join(source, stories[variant]), "utf8"),
  }).render({});
}

/**
 * The media story's images are sample site content on performance.gov, which
 * the isolated browser never loads. A consumer supplies its own pictures, so
 * the served page shows a built USWDS photo in their place and keeps every
 * alt text. The markup checks read the story as rendered.
 */
const localImages = (markup) =>
  markup.replace(
    /(<img class="usa-collection__img" src=")https:\/\/[^"]+"/g,
    '$1/img/hero.jpg"',
  );

/**
 * The title links point to other sites. A consumer records each activation by
 * the link's position among the titles and keeps the page, so no test leaves
 * the fixture.
 */
const consumerScript = `
  window.collectionClicks = [];
  document.addEventListener('click', event => {
    const link = event.target.closest('.usa-collection__heading a');
    if (!link) return;
    event.preventDefault();
    window.collectionClicks.push([...document.querySelectorAll('.usa-collection__heading a')].indexOf(link));
  }, true);`;

/**
 * Bare pages without USWDS assets: a list of three items, each holding a
 * picture with alt text and a level 3 heading whose only content is a link.
 * They show how the screen reader in this runner announces an ordinary list,
 * an image and a heading link, with and without list markers, before any
 * USWDS markup or styling is involved.
 */
const probeItem = (number) =>
  `<li><img src="/img/circle-124.png" alt="Probe picture ${number}" width="62" height="62"><h3><a href="#probe-${number}">Probe title ${number}</a></h3><p>Probe description.</p></li>`;
const probeMarkup = (unmarked) =>
  `<ul${unmarked ? ' style="list-style: none"' : ""}>${[1, 2, 3].map(probeItem).join("")}</ul>`;

export function startFixtureServer() {
  return startServer({
    name: "collection",
    title: "Collection accessibility test",
    heading: "Collection test",
    plural: "collections",
    stickyHeading: "Latest updates",
    consumerScript,
    // Storybook serves the sprite beside the story, so the templates
    // reference ./img/; this serves the built images at that path.
    assets: { "/img/": "dist/img" },
    render: async (pathname, searchParams) => {
      if (pathname === "/")
        return {
          markup: localImages(
            await rawMarkupFor(searchParams.get("variant") || "default"),
          ),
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
