import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  sharedShell,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** The component's actual Twig file. Its markup is never repaired here. */
const template = "packages/usa-link/src/usa-link.twig";

/** The upstream story renders the Twig file with no arguments. */
export const variants = ["default"];

/** The page every link of the `visited` consumer example points at. */
export const visitedPage = "/?variant=default";

/** The shipped Twig output. */
const shippedMarkup = async () =>
  Twig.twig({ data: await readFile(template, "utf8") }).render({});

/**
 * The external page the shipped and consumer external links point at. No
 * test loads it: browser contexts reach only the fixture server.
 */
export const externalHref =
  "https://i.giphy.com/media/WPzQF6ruiIIVzHNlwX/source.gif";

/**
 * Consumer examples, each built the way a site writes links:
 *
 * - `visited`: the shipped examples with every href pointing at the default
 *   story page, which a test opens first, so each link has been visited.
 *   Browsers hide visited styles from scripts, so only screenshots show them.
 * - `long-labels`: long link text in running sentences, on a light and a dark
 *   background, with and without the external icon and a new tab, to wrap at
 *   320px wide and at 400% browser zoom.
 */
const consumerExamples = {
  visited: async () =>
    (await shippedMarkup()).replaceAll(
      /href="[^"]*"/g,
      `href="${visitedPage}"`,
    ),
  "long-labels":
    async () => `<p>Before you apply, read the <a class="usa-link" href="javascript:void(0);">eligibility requirements for the small business disaster recovery loan program</a> on this site.</p>

<p>The agency also publishes an <a class="usa-link usa-link--external" rel="noreferrer" href="${externalHref}">annual report on the accessibility of federal websites and digital services</a> on another site.</p>

<p>You can keep the <a class="usa-link usa-link--external" rel="noreferrer" target="_blank" href="${externalHref}">complete guide to federal accessibility requirements for public websites</a> open while you work.</p>

<div class="usa-dark-background padding-1 display-inline-block">
  <p><a class="usa-link usa-link--alt usa-link--external" rel="noreferrer" href="${externalHref}">An alternate external link with a long label on a dark background</a> also wraps.</p>
</div>`,
};
export const integrations = Object.keys(consumerExamples);

/** The markup of a variant or integration as rendered, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (Object.hasOwn(consumerExamples, variant))
    return consumerExamples[variant]();
  if (!variants.includes(variant))
    throw new Error(`Unknown link variant: ${variant}`);
  return shippedMarkup();
}

/**
 * Observes activation without handling it: every click on a link in the
 * example, recorded as the link's position among them. The shipped
 * `javascript:void(0);` hrefs go nowhere, and nothing here stops an external
 * link from following its href.
 */
const consumerScript = `
  window.linkClicks = [];
  document.addEventListener('click', event => {
    const link = event.target.closest('#link-example a');
    if (link) window.linkClicks.push([...document.querySelectorAll('#link-example a')].indexOf(link));
  }, true);`;

/**
 * A bare page without USWDS assets: a sentence whose link starts with
 * "External.", text that CSS generates in a ::before pseudo-element and moves
 * off screen, the technique and words the external link uses for its hidden
 * label. It shows whether the screen reader in this runner speaks generated
 * text as part of a link before any USWDS markup or styling is involved.
 */
const probePage = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Link screen reader probe</title><style>body{margin:0}main{max-width:40rem;padding:1rem}.probe-link::before{content:"External.";position:absolute;left:-999em}</style></head><body><main><h1>Link probe</h1><button id="before-link" type="button">Before links</button><p>This sentence holds a <a class="probe-link" href="#probe-target">probe link</a> to read.</p><button id="after-link" type="button">After links</button><p id="probe-target">Probe target</p></main></body></html>`;

/** The story and consumer examples sit in the shared shell. */
const storyShell = sharedShell({
  name: "link",
  title: "Link accessibility test",
  heading: "Link test",
  plural: "links",
  stickyHeading: "Site header",
  hasTheme: false,
  exampleClass: () => "",
  consumerScript,
});

const page = ({ markup, bare, probe }, searchParams) => {
  if (!probe) return storyShell({ markup, bare }, searchParams);
  if ([...searchParams.keys()].length)
    throw new Error("The link probe page has no query parameters");
  return probePage;
};

export function startFixtureServer() {
  return startServer({
    name: "link",
    shell: page,
    render: async (pathname, searchParams) => {
      if (pathname === "/")
        return {
          markup: await rawMarkupFor(searchParams.get("variant") || "default"),
        };
      if (pathname === "/native-prerequisite") return { probe: true };
      return undefined;
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
