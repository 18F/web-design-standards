import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * Render the component's actual Twig files with each story's own parameter
 * files, merged in the order the story merges them. Do not repair their
 * behavior here.
 */
const source = "packages/usa-table/src";
const table = "usa-table.twig";
const scrollable = "usa-table--scrollable/usa-table--scrollable.twig";
const stacked = "usa-table--stacked/usa-table--stacked.twig";
const sortable = "usa-table--sortable/usa-table--sortable.twig";
const stories = {
  default: { template: table, content: ["usa-table.json"] },
  borderless: { template: table, content: ["usa-table~borderless.json"] },
  striped: { template: table, content: ["usa-table~striped.json"] },
  "sticky-header": {
    template: table,
    content: ["usa-table.json", "usa-table~stickyheader.json"],
  },
  sortable: {
    template: sortable,
    content: ["usa-table--sortable/usa-table--sortable.json"],
  },
  scrollable: {
    template: scrollable,
    content: ["usa-table--scrollable/usa-table--scrollable.json"],
  },
  "scrollable-striped": {
    template: scrollable,
    content: [
      "usa-table--scrollable/usa-table--scrollable.json",
      "usa-table--scrollable/usa-table--scrollable~striped.json",
    ],
  },
  "scrollable-compact": {
    template: scrollable,
    content: [
      "usa-table--scrollable/usa-table--scrollable.json",
      "usa-table--scrollable/usa-table--scrollable~compact.json",
    ],
  },
  "scrollable-compact-striped": {
    template: scrollable,
    content: [
      "usa-table--scrollable/usa-table--scrollable.json",
      "usa-table--scrollable/usa-table--scrollable~compact-striped.json",
    ],
  },
  stacked: {
    template: stacked,
    content: ["usa-table--stacked/usa-table--stacked.json"],
  },
  "stacked-borderless": {
    template: stacked,
    content: ["usa-table--stacked/usa-table--stacked~borderless.json"],
  },
  "stacked-header": {
    template: stacked,
    content: ["usa-table--stacked/usa-table--stacked~header.json"],
  },
  "stacked-header-borderless": {
    template: stacked,
    content: ["usa-table--stacked/usa-table--stacked~header-borderless.json"],
  },
};

export const variants = Object.keys(stories);

async function render(template, parameters) {
  return Twig.twig({
    path: path.join(source, template),
    namespaces: { components: "packages/" },
    async: false,
    rethrow: true,
  }).render(parameters);
}

async function storyParameters(variant) {
  const { content } = stories[variant];
  const files = await Promise.all(
    content.map(async (file) =>
      JSON.parse(await readFile(path.join(source, file), "utf8")),
    ),
  );
  return Object.assign({}, ...files);
}

/** The stacked story's table without the story's width-mobile wrapper. */
async function unwrappedTable(variant) {
  const markup = await rawMarkupFor(variant);
  return markup.slice(
    markup.indexOf("<table"),
    markup.lastIndexOf("</table>") + "</table>".length,
  );
}

/**
 * Consumer examples built through the documented Twig parameters, or the
 * stacked story's own table as a page places it.
 */
const consumerExamples = {
  // The stacked stories wrap the table in a 20rem width-mobile demo box that
  // forces the stacked layout at every width. A page puts the table in its
  // own column, where usa-table--stacked restacks below the mobile-lg
  // breakpoint.
  "stacked-page": () => unwrappedTable("stacked"),
  "stacked-header-page": () => unwrappedTable("stacked-header"),
  // The sortable Twig's sticky_header parameter without its scroll container,
  // which would disable the sticky header.
  "sortable-sticky": async () =>
    render(sortable, { scrollable: false, sticky_header: true }),
  // The sticky header story with a link in every row header, so Tab has
  // content below the sticky row.
  "sticky-links": async () => {
    const story = await storyParameters("sticky-header");
    return render(table, {
      ...story,
      tbody: story.tbody.map((row) =>
        row.map((cell) =>
          cell.scope
            ? { ...cell, title: `<a href="#documents">${cell.title}</a>` }
            : cell,
        ),
      ),
    });
  },
};
export const integrations = Object.keys(consumerExamples);

export async function rawMarkupFor(variant) {
  if (Object.hasOwn(consumerExamples, variant))
    return consumerExamples[variant]();
  if (!Object.hasOwn(stories, variant))
    throw new Error(`Unknown table variant: ${variant}`);
  return render(stories[variant].template, await storyParameters(variant));
}

export function startFixtureServer() {
  return startServer({
    name: "table",
    title: "Table accessibility test",
    heading: "Table test",
    plural: "tables",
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
