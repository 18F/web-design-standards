import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * The component's actual Twig files, one per story. Their markup is never
 * repaired here.
 */
const source = "packages/usa-process-list/src";
const stories = {
  default: "usa-process-list.twig",
  "custom-sizing": "usa-process-list--custom-sizing.twig",
  "no-text": "usa-process-list--no-text.twig",
};

export const variants = Object.keys(stories);
export const integrations = [];

/** The markup of a variant as rendered, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(stories, variant))
    throw new Error(`Unknown process list variant: ${variant}`);
  return Twig.twig({
    data: await readFile(path.join(source, stories[variant]), "utf8"),
  }).render({});
}

/**
 * The process list's numbering: no list markers and a counter in each item's
 * `::before`.
 */
const countedStyle =
  "<style>.probe-counted{list-style:none;counter-reset:probe}.probe-counted>li{counter-increment:probe}.probe-counted>li::before{content:counter(probe)}</style>";

/**
 * Bare pages without USWDS assets. They show how the screen reader in this
 * runner announces an ordinary ordered list of steps, each with a heading and
 * a description, before any USWDS styling is involved. The `counted=1` query
 * parameter numbers the steps the way the process list does: `list-style:
 * none` with the number in each item's `::before`. Like the component, the
 * probe has no caption, so the screen reader reaches the list straight after
 * the before-control.
 */
const probeMarkup = (counted) =>
  `${counted ? countedStyle : ""}<ol${counted ? ' class="probe-counted"' : ""}>${[
    "first",
    "second",
    "third",
  ]
    .map(
      (step) => `<li><h4>Probe ${step} step</h4><p>Probe description</p></li>`,
    )
    .join("")}</ol>`;

export function startFixtureServer() {
  return startServer({
    name: "process-list",
    title: "Process list accessibility test",
    heading: "Process list test",
    plural: "process lists",
    consumerScript: "",
    render: async (pathname, searchParams) => {
      if (pathname === "/")
        return {
          markup: await rawMarkupFor(searchParams.get("variant") || "default"),
        };
      if (pathname === "/native-prerequisite")
        return {
          markup: probeMarkup(searchParams.get("counted") === "1"),
          bare: true,
        };
      return undefined;
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
