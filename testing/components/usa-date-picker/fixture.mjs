import { readFile } from "node:fs/promises";
import Twig from "twig";
import { build } from "esbuild";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** The component's own Twig file. Do not repair its behavior here. */
const template = "packages/usa-date-picker/src/usa-date-picker.twig";

/** Upstream stories, one per `usa-date-picker.stories.js` export. */
const stories = {
  default: {},
  "default-date": { defaultDate: "1995-03-06" },
  "range-date": { rangeDate: "2022-01-07" },
  "restricted-date": {
    restrictedDateStart: "1995-03-06",
    restrictedDateEnd: "1995-03-15",
  },
  disabled: { disabled_state: "disabled" },
  "aria-disabled": { disabled_state: "aria-disabled" },
};

/** Calendar boundary and preset cases built from documented Twig parameters. */
const options = {
  "leap-boundary": {
    defaultDate: "2024-02-28",
    restrictedDateStart: "2024-02-27",
    restrictedDateEnd: "2024-03-02",
  },
  "year-boundary": { defaultDate: "2026-12-31" },
  "month-end": { defaultDate: "2026-01-31" },
  "leap-day": { defaultDate: "2024-02-29" },
  "year-window-bounds": {
    defaultDate: "2026-06-15",
    restrictedDateStart: "2010-01-01",
    restrictedDateEnd: "2038-12-31",
  },
  "disabled-preset": { disabled_state: "disabled", defaultDate: "1995-03-06" },
  "aria-disabled-preset": {
    disabled_state: "aria-disabled",
    defaultDate: "1995-03-06",
  },
};
const parameters = { ...stories, ...options };

export const variants = Object.keys(stories);
export const configurations = Object.keys(options);
/** `?form=1` wraps any variant or configuration in the consumer form example. */
export const integrations = ["form"];

export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(parameters, variant))
    throw new Error(`Unknown date picker variant: ${variant}`);
  return Twig.twig({ data: await readFile(template, "utf8") }).render(
    parameters[variant],
  );
}

let lifecycleBundle;
/**
 * The production bundle does not expose `disable`, `ariaDisable` or `enable`.
 * A consumer bundler imports them from the unchanged source module; this does
 * the same so lifecycle tests call the documented procedures.
 */
async function lifecycleScript() {
  lifecycleBundle ??= build({
    entryPoints: ["packages/usa-date-picker/src/index.js"],
    bundle: true,
    platform: "browser",
    format: "iife",
    globalName: "datePickerTestAPI",
    write: false,
    logLevel: "silent",
  }).then((result) =>
    result.outputFiles[0].text.replaceAll("</script", "<\\/script"),
  );
  return `<script>${await lifecycleBundle}</script>`;
}

async function markupFor(searchParams) {
  const markup = await rawMarkupFor(searchParams.get("variant") || "default");
  const api = searchParams.get("api") === "1" ? await lifecycleScript() : "";
  return searchParams.get("form") === "1"
    ? `<form id="consumer-form">${markup}<button id="submit-form" type="submit">Submit form</button></form>${api}`
    : `${markup}${api}`;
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
    name: "date-picker",
    title: "Date picker accessibility test",
    heading: "Date picker test",
    plural: "date pickers",
    consumerScript,
    render: async (pathname, searchParams) =>
      pathname === "/" ? { markup: await markupFor(searchParams) } : undefined,
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
