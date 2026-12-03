import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  sharedShell,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** The component's actual Twig file. Its markup is never repaired here. */
const source = "packages/usa-card/src";
const template = "usa-card.twig";

/**
 * The data of each shipped story, which Storybook renders as
 * `Component(args)`. The Default story's args are usa-card~standard.json, not
 * usa-card.json, which no story uses.
 */
const content = {
  default: "content/usa-card~standard.json",
  flag: "content/usa-card~flag.json",
  media: "content/usa-card~media.json",
  test: "test/test-patterns/test-usa-card.json",
};
export const variants = Object.keys(content);
export const integrations = [];

/** The markup of a variant as rendered, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(content, variant))
    throw new Error(`Unknown card variant: ${variant}`);
  const twig = Twig.twig({
    data: await readFile(path.join(source, template), "utf8"),
  });
  return twig.render(
    JSON.parse(await readFile(path.join(source, content[variant]), "utf8")),
  );
}

/**
 * Every story image is the template's fallback, a photo on
 * designsystem.digital.gov. Isolated test pages block requests off the
 * fixture origin, so a consumer's own copy stands in: the built hero image
 * in dist/img, 2048 by 820. Only its source changes; the alt text stays.
 */
const storyImage =
  "https://designsystem.digital.gov/img/introducing-uswds-2-0/built-to-grow--alt.jpg";
const localImage = "/assets/img/hero.jpg";

const markupFor = async (variant) =>
  (await rawMarkupFor(variant)).replaceAll(storyImage, localImage);

/**
 * The card links are integration targets with a placeholder href, so a
 * consumer records each activation by the link's position among the card
 * links. Every link reads "Visit Florida Keys", so the position identifies
 * it.
 */
const consumerScript = `
  window.cardClicks = [];
  document.addEventListener('click', event => {
    const link = event.target.closest('.usa-card a');
    if (link) window.cardClicks.push([...document.querySelectorAll('.usa-card a')].indexOf(link));
  }, true);`;

/**
 * A bare page without USWDS assets: a list of three items, each holding a
 * level 2 heading, an image with alt text, a paragraph and a link, the parts
 * of a card. It shows how the screen reader in this runner announces that
 * structure before any USWDS markup or styling is involved. `unmarked`
 * removes the list markers, as .usa-card-group does.
 */
const probeItem = `<li><h2>Probe card</h2><img src="${localImage}" alt="Probe image" width="200" height="80"><p>Probe text</p><a href="#probe">Probe link</a></li>`;
const probeMarkup = (unmarked) =>
  `<ul${unmarked ? ' style="list-style: none"' : ""}>${probeItem.repeat(3)}</ul>`;

/**
 * The shared shell caps <main> at 40rem. Storybook shows the card stories
 * in its padded layout, across the whole canvas, and the grid columns are
 * sized for that: in a 40rem column the flag cards' text is 52px wide at
 * 1280px. The cap is lifted so the stories lay out as shipped. The sentinels
 * read "Before cards" and "After cards".
 */
const storyShell = sharedShell({
  name: "card",
  title: "Card accessibility test",
  heading: "Card test",
  plural: "cards",
  stickyHeading: "Page actions",
  hasTheme: false,
  exampleClass: () => "",
  consumerScript,
});

const page = (pageObject, searchParams) =>
  storyShell(pageObject, searchParams).replace(
    "</head>",
    "<style>main{max-width:none}</style></head>",
  );

export function startFixtureServer() {
  return startServer({
    name: "card",
    shell: page,
    render: async (pathname, searchParams) => {
      if (pathname === "/")
        return {
          markup: await markupFor(searchParams.get("variant") || "default"),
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
