import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * The component's actual Twig file, which includes the type setting template
 * the prose story shows. Its markup is never repaired here.
 */
const template = "packages/usa-prose/src/usa-prose.twig";

export const variants = ["default"];
export const integrations = [];

/** The markup of a variant as rendered, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (!variants.includes(variant))
    throw new Error(`Unknown prose variant: ${variant}`);
  return Twig.twig({
    path: template,
    namespaces: { components: "packages/" },
    async: false,
    rethrow: true,
  }).render({});
}

export function startFixtureServer() {
  return startServer({
    name: "prose",
    title: "Prose accessibility test",
    heading: "Prose test",
    plural: "prose examples",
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
