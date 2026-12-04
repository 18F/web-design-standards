import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** The component's own Twig file. Do not repair its behavior here. */
const template =
  "packages/usa-date-range-picker/src/usa-date-range-picker.twig";

/** Upstream stories, one per `date-range-picker.stories.js` export. */
const stories = {
  default: {},
  "default-date": {
    defaultDateStart: "1995-03-06",
    defaultDateEnd: "1995-03-15",
  },
  "restricted-date": {
    restrictedDateStart: "1995-03-06",
    restrictedDateEnd: "1995-03-15",
  },
  disabled: { disabled_state: "disabled" },
  "aria-disabled": { disabled_state: "aria-disabled" },
};

export const variants = Object.keys(stories);
/** `?form=1` wraps any variant in the consumer form example. */
export const integrations = ["form"];

export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(stories, variant))
    throw new Error(`Unknown date range picker variant: ${variant}`);
  return Twig.twig({ data: await readFile(template, "utf8") }).render(
    stories[variant],
  );
}

async function markupFor(searchParams) {
  const markup = await rawMarkupFor(searchParams.get("variant") || "default");
  return searchParams.get("form") === "1"
    ? `<form id="consumer-form">${markup}<button id="submit-form" type="submit">Submit form</button></form>`
    : markup;
}

/**
 * Records each submission instead of navigating, so tests can read what the
 * form would send.
 */
const consumerScript = `
  const form = document.querySelector('#consumer-form');
  window.submissions = [];
  form?.addEventListener('submit', event => {
    event.preventDefault();
    window.submissions.push(Array.from(new FormData(event.currentTarget).entries()));
  });
`;

export function startFixtureServer() {
  return startServer({
    name: "date-range-picker",
    title: "Date range picker accessibility test",
    heading: "Date range picker test",
    plural: "date range pickers",
    consumerScript,
    render: async (pathname, searchParams) =>
      pathname === "/" ? { markup: await markupFor(searchParams) } : undefined,
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
