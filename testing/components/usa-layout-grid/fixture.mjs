import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * USWDS ships the layout grid as CSS classes only: no Twig template and no
 * story. The `default` variant renders the actual upstream documentation page
 * template, the only shipped Twig that lays out a page with the grid and the
 * usa-layout-docs sidenav. Its default story does not reorder the sidenav.
 */
const documentationTemplate =
  "packages/templates/usa-documentation/includes/_usa-docs-inner.twig";
const twigNamespaces = {
  components: "packages/",
  templates: "packages/templates/",
};

/**
 * The `grid` integration is a consumer example, not USWDS markup: a page a
 * site might write with the documented grid classes (responsive, fixed, auto
 * and fill columns, offsets, gaps and a nested grid). Fixed-width cells hold
 * short words, as a site must when columns never stack.
 */
const gridMarkup = `<main id="main-content" class="usa-section">
  <div class="grid-container">
    <h1>Layout grid consumer example</h1>
    <div class="grid-row grid-gap">
      <div class="tablet:grid-col-4"><p>Responsive column one stacks on small screens and sits in a row of three from the tablet breakpoint.</p></div>
      <div class="tablet:grid-col-4"><p>Responsive column two stacks on small screens and sits in a row of three from the tablet breakpoint.</p></div>
      <div class="tablet:grid-col-4"><p>Responsive column three stacks on small screens and sits in a row of three from the tablet breakpoint.</p></div>
    </div>
    <div class="grid-row grid-gap">
      <div class="mobile-lg:grid-col-6 desktop:grid-col-3"><p>Breakpoint column one is full width, then half width, then a quarter.</p></div>
      <div class="mobile-lg:grid-col-6 desktop:grid-col-3"><p>Breakpoint column two is full width, then half width, then a quarter.</p></div>
      <div class="mobile-lg:grid-col-6 desktop:grid-col-3"><p>Breakpoint column three is full width, then half width, then a quarter.</p></div>
      <div class="mobile-lg:grid-col-6 desktop:grid-col-3"><p>Breakpoint column four is full width, then half width, then a quarter.</p></div>
    </div>
    <div class="grid-row grid-gap">
      <div class="grid-col-4"><p>Fixed third keeps its width.</p></div>
      <div class="grid-col-8"><p>Fixed two thirds keeps its width at every size.</p></div>
    </div>
    <div class="grid-row grid-gap">
      <div class="grid-col-auto"><p>Auto</p></div>
      <div class="grid-col-fill"><p>Fill column takes the rest of the row.</p></div>
    </div>
    <div class="grid-row grid-gap">
      <div class="grid-col-8 grid-offset-2"><p>Offset column starts two columns in at every size.</p></div>
    </div>
    <div class="grid-row grid-gap">
      <div class="tablet:grid-col-6 tablet:grid-offset-3"><p>Responsive offset column is centered from the tablet breakpoint.</p></div>
    </div>
    <div class="grid-row grid-gap-lg">
      <div class="grid-col-6"><p>Large gap column one.</p></div>
      <div class="grid-col-6"><p>Large gap column two.</p></div>
    </div>
    <div class="grid-row grid-gap">
      <div class="tablet:grid-col-8">
        <div class="grid-row grid-gap">
          <div class="grid-col-6"><p>Nested column one sits inside the wide column.</p></div>
          <div class="grid-col-6"><p>Nested column two sits inside the wide column.</p></div>
        </div>
      </div>
      <div class="tablet:grid-col-4"><p>Column after the nested grid.</p></div>
    </div>
  </div>
</main>`;

/**
 * The `gaps` integration is a consumer example with one row of two half-width
 * columns per documented gap class. grid-gap-5 and grid-gap-6 pull the row
 * wider than the container's 1rem small-screen padding.
 */
const gapClasses = [
  "grid-gap",
  "grid-gap-0",
  "grid-gap-2px",
  "grid-gap-05",
  "grid-gap-1",
  "grid-gap-2",
  "grid-gap-3",
  "grid-gap-4",
  "grid-gap-5",
  "grid-gap-6",
  "grid-gap-sm",
  "grid-gap-md",
  "grid-gap-lg",
];
const gapMarkup = `<main id="main-content" class="usa-section">
  <div class="grid-container">
    <h1>Layout grid gap example</h1>
    ${gapClasses
      .map(
        (gapClass) => `<div class="grid-row ${gapClass}">
      <div class="grid-col-6"><p>Left of ${gapClass}</p></div>
      <div class="grid-col-6"><p>Right of ${gapClass}</p></div>
    </div>`,
      )
      .join("\n    ")}
  </div>
</main>`;

const consumerExamples = { grid: gridMarkup, gaps: gapMarkup };

export const variants = ["default"];
export const integrations = Object.keys(consumerExamples);

async function rawMarkupFor(variant) {
  if (Object.hasOwn(consumerExamples, variant))
    return consumerExamples[variant];
  if (!variants.includes(variant))
    throw new Error(`Unknown layout grid variant: ${variant}`);
  return Twig.twig({
    path: documentationTemplate,
    async: false,
    rethrow: true,
    namespaces: twigNamespaces,
  }).render({});
}

/**
 * The shared fixture shell caps <main> at 40rem and wraps the example in its
 * own <main>, so a page-level grid could never reach its desktop layout and
 * the documentation template would nest landmarks. This page is a plain USWDS
 * page: built CSS and JS around the markup, nothing else.
 */
const page = ({ markup }) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Layout grid accessibility test</title><link rel="stylesheet" href="/assets/css/uswds.css"></head><body>${markup}<script src="/assets/js/uswds.min.js"></script></body></html>`;

export function startFixtureServer() {
  return startServer({
    name: "layout-grid",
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
