import Twig from "twig";
import { readFile } from "node:fs/promises";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** The component's actual Twig file. Its markup is never repaired here. */
const template = "packages/usa-identifier/src/usa-identifier.twig";

/**
 * The data of the Twig default and of each shipped story. The story file
 * passes each JSON file alone, so `img_path` and `placeholder_link` stay
 * unset, as they do in the stories.
 */
const content = {
  default: "packages/usa-identifier/src/content/usa-identifier.json",
  "default-spanish":
    "packages/usa-identifier/src/content/usa-identifier~lang-es.json",
  "multiple-logos":
    "packages/usa-identifier/src/content/usa-identifier~multiple-logos.json",
  "multiple-logos-spanish":
    "packages/usa-identifier/src/content/usa-identifier~multiple-logos-lang-es.json",
  "no-logos":
    "packages/usa-identifier/src/content/usa-identifier~no-logos.json",
  "no-logos-spanish":
    "packages/usa-identifier/src/content/usa-identifier~no-logos-lang-es.json",
  "taxpayer-disclaimer":
    "packages/usa-identifier/src/content/usa-identifier~taxpayer-disclaimer.json",
  "taxpayer-disclaimer-spanish":
    "packages/usa-identifier/src/content/usa-identifier~taxpayer-disclaimer-lang-es.json",
};
export const variants = Object.keys(content);
export const integrations = ["sticky-header"];

/** The markup of a variant as rendered, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(content, variant))
    throw new Error(`Unknown identifier variant: ${variant}`);
  return Twig.twig({ path: template, async: false, rethrow: true }).render(
    JSON.parse(await readFile(content[variant], "utf8")),
  );
}

/**
 * The links are integration targets with placeholder hrefs: an empty href
 * reloads the page and the USA.gov link leaves the local fixture. A consumer
 * therefore records each activation as the link's position among the
 * identifier's links and cancels the navigation, so a test can count
 * activations on the page it opened.
 */
const consumerScript = `
  window.identifierClicks = [];
  document.addEventListener('click', event => {
    const link = event.target.closest('.usa-identifier a');
    if (!link) return;
    event.preventDefault();
    window.identifierClicks.push([...document.querySelectorAll('.usa-identifier a')].indexOf(link));
  }, true);`;

/**
 * A bare page without USWDS assets: a named section holding a link whose
 * only content is an image with alt text, then a named navigation landmark
 * holding a list of seven links. It shows how the screen reader in this
 * runner announces an ordinary region, image link and navigation list before
 * any USWDS markup or styling is involved.
 */
const probeLinks = ["one", "two", "three", "four", "five", "six", "seven"]
  .map(
    (number) => `<li><a href="#probe-${number}">Probe link ${number}</a></li>`,
  )
  .join("");
const probeMarkup = `<section aria-label="Reader probe"><a href="#probe-agency"><img src="/img/circle-gray-20.svg" alt="Probe agency logo" width="48" height="48"></a><p>A probe website of the <a href="#probe-parent">Probe parent</a></p></section><nav aria-label="Probe links"><ul>${probeLinks}</ul></nav>`;

/**
 * The sticky header integration's site header, pinned to the top, and the
 * viewport of content above the identifier.
 */
const stickyStyle =
  "<style>#sticky-heading{position:sticky;top:0;z-index:1;background:white;color:black;padding:1rem;border-bottom:2px solid black}main{padding-top:100vh}</style>";

/**
 * The identifier is page-level: USWDS places it at the end of the page,
 * after <main>, full width. The shared shell nests examples in a <main>
 * capped at 40rem, which would hide the two and four column layouts its
 * required links take at tablet and desktop widths. The focusable buttons
 * before and after give Tab a place to start and to land outside the
 * identifier. The `sticky-header` integration is a consumer page with a
 * sticky site header and enough content above the identifier that Tab must
 * scroll each link into view.
 */
function page({ markup, bare = false, sticky = false }, searchParams) {
  if (searchParams.has("theme") || searchParams.has("layout"))
    throw new Error("The identifier fixture has no theme or layout");
  const assets = bare
    ? ""
    : '<link rel="stylesheet" href="/assets/css/uswds.css">';
  const header = sticky
    ? '<header id="sticky-heading">Site header</header>'
    : "";
  const scripts = bare
    ? ""
    : `<script src="/assets/js/uswds.min.js"></script><script>${consumerScript}</script>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Identifier accessibility test</title>${assets}${sticky ? stickyStyle : ""}</head><body>${header}<main id="main-content"><h1>Identifier test</h1><p>Page content comes before the identifier.</p><button id="before-identifier" type="button">Before identifier</button></main>${markup}<button id="after-identifier" type="button">After identifier</button>${scripts}</body></html>`;
}

/**
 * The logos reference ./img/, which a site serves beside its pages; /img/
 * maps to the same built images.
 */
export function startFixtureServer() {
  return startServer({
    name: "identifier",
    shell: page,
    assets: { "/img/": "dist/img" },
    render: async (pathname, searchParams) => {
      const variant = searchParams.get("variant") || "default";
      if (pathname === "/")
        return variant === "sticky-header"
          ? { markup: await rawMarkupFor("default"), sticky: true }
          : { markup: await rawMarkupFor(variant) };
      if (pathname === "/native-prerequisite")
        return { markup: probeMarkup, bare: true };
      return undefined;
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
