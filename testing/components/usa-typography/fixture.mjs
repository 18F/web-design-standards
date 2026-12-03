import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * USWDS ships typography as CSS classes, four example templates and a line
 * length partial, none with a story of its own: the only story that renders
 * them is Components/Prose, whose template includes the type setting
 * template. The fonts package's template is the Design Tokens/Fonts story,
 * rendered with that story's JSON. The variants are those actual Twig files,
 * never repaired here. `default` is the type setting template the Prose story
 * shows.
 */
const templates = {
  default: "packages/usa-type-setting/src/usa-type-setting.twig",
  headings: "packages/usa-type-setting/src/usa-type-setting--headings.twig",
  "line-length": "packages/usa-type-line-length/src/usa-type-line-length.twig",
  spacing: "packages/usa-type-spacing/src/usa-type-spacing.twig",
  fonts: "packages/usa-fonts/src/usa-fonts.twig",
};

/** The story arguments of the variants whose story passes any. */
const templateData = { fonts: "packages/usa-fonts/src/usa-fonts.json" };

/**
 * The type setting package ships a line length partial that no template
 * includes. It is byte-identical to the line length template the
 * `line-length` variant renders, so the fixture refuses to start once the two
 * differ rather than leave the partial untested.
 */
const lineLengthPartial =
  "packages/usa-type-setting/src/usa-type-setting--line-length.twig";

/**
 * The `display` integration is a consumer example, not USWDS markup: a
 * landing page heading and introduction a site might write with the
 * documented usa-display, usa-intro, usa-content, usa-paragraph and usa-list
 * classes, which no shipped template combines.
 */
const displayMarkup = `<div class="grid-container">
  <h1 class="usa-display">Visit the national parks</h1>
  <p class="usa-intro">Great Smoky Mountains National Park straddles the border of North Carolina and Tennessee.</p>
  <div class="usa-content">
    <p class="usa-paragraph">Yosemite National Park is set within the Sierra Nevada mountains of California. It is famed for its giant, ancient sequoias, and for Tunnel View, the iconic vista of towering Bridalveil Fall and the granite cliffs of El Capitan and Half Dome.</p>
    <ul class="usa-list">
      <li>Plan your visit before you arrive</li>
      <li>Check road and trail conditions</li>
      <li>Carry water on every hike</li>
    </ul>
    <p class="usa-paragraph">Rangers lead free walks every morning from the visitor center.</p>
  </div>
</div>`;

/**
 * The `dark-background` integration is a consumer example of the
 * usa-dark-background container, which upstream shows only in the link
 * template: paragraph text with a link and a span, the elements its styles
 * color.
 */
const darkBackgroundMarkup = `<div class="usa-dark-background padding-2">
  <p>Paragraph text on a dark background with <a class="usa-link" href="#typography-example">a link on a dark background</a> inside it.</p>
  <span>Span text on a dark background</span>
</div>`;

const consumerExamples = {
  display: displayMarkup,
  "dark-background": darkBackgroundMarkup,
};

export const variants = Object.keys(templates);
export const integrations = Object.keys(consumerExamples);

/**
 * The type spacing example's blocks: each grid column, and each section
 * between the grid rows.
 */
export const spacingBlocks =
  "#typography-example > .grid-container > :not(.grid-row), #typography-example > .grid-container > .grid-row > *";
export const spacingBlockCount = 8;

/**
 * The fonts example's blocks: each typeface's heading, then its description
 * and specimen columns.
 */
export const fontsBlocks =
  "#typography-example > section > h4, #typography-example > section > .grid-row > *";
export const fontsBlockCount = 6;

const render = async (file, dataFile) =>
  Twig.twig({ data: await readFile(file, "utf8") }).render(
    dataFile ? JSON.parse(await readFile(dataFile, "utf8")) : {},
  );

/** The markup of a variant or integration as rendered, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (Object.hasOwn(consumerExamples, variant))
    return consumerExamples[variant];
  if (!Object.hasOwn(templates, variant))
    throw new Error(`Unknown typography variant: ${variant}`);
  return render(templates[variant], templateData[variant]);
}

/** The raw markup of the line length partial no variant renders. */
export const rawPartialMarkup = () => render(lineLengthPartial);

/**
 * The shared fixture shell caps <main> at 40rem and adds its own h1, so the
 * full-width type spacing grid and sections could never reach their desktop
 * layout and every heading outline would gain a heading the templates do not
 * have. This page is a plain USWDS page: built CSS and JS around the markup,
 * which sits in a div in one <main> as in the shared shell, nothing else.
 * html-validate gives <main> no content model, so markup placed straight in
 * it would hide an element a page's div does not permit.
 */
const page = ({ markup }) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Typography accessibility test</title><link rel="stylesheet" href="/assets/css/uswds.css"></head><body><main><div id="typography-example">${markup}</div></main><script src="/assets/js/uswds.min.js"></script></body></html>`;

export async function startFixtureServer() {
  const [partial, template] = await Promise.all([
    readFile(lineLengthPartial, "utf8"),
    readFile(templates["line-length"], "utf8"),
  ]);
  if (partial !== template)
    throw new Error(
      `${lineLengthPartial} no longer matches ${templates["line-length"]}: give it its own variant`,
    );
  return startServer({
    name: "typography",
    shell: page,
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
