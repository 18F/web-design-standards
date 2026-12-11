import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** Render the component's actual Twig file. Do not repair its behavior here. */
const template = "packages/usa-memorable-date/src/usa-memorable-date.twig";

/** Documented Twig parameters only. Each variant is a shipped story. */
const parameters = {
  default: {},
  disabled: { disabled_state: "disabled" },
  "aria-disabled": { disabled_state: "aria-disabled" },
};
export const variants = Object.keys(parameters);

/** The memorable date ships no script, so there is no consumer example. */
export const integrations = [];

export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(parameters, variant))
    throw new Error(`Unknown memorable date variant: ${variant}`);
  return Twig.twig({ data: await readFile(template, "utf8") }).render(
    parameters[variant],
  );
}

export function startFixtureServer() {
  return startServer({
    name: "memorable-date",
    title: "Memorable date accessibility test",
    heading: "Memorable date test",
    plural: "memorable dates",
    stickyHeading: "Personal details",
    consumerScript: "",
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
