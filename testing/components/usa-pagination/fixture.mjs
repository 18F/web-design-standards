import Twig from "twig";
import { readFile } from "node:fs/promises";
import {
  runFixtureServerCli,
  sharedShell,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * The component's actual Twig files. Their markup is never repaired here. The
 * templates include each other through the `@components` namespace, as
 * Storybook resolves it.
 */
const source = "packages/usa-pagination/src";
const template = `${source}/usa-pagination.twig`;

/**
 * The Twig default and each shipped story: a story with a JSON file renders
 * the component template with it, and the two upstream test patterns render
 * their own templates, which include the component many times with their own
 * data. They are the only stories that show a first page without a previous
 * arrow, a single page and short lists, so they are variants too.
 */
const stories = {
  default: { content: "content/usa-pagination.json" },
  unbounded: { content: "content/usa-pagination~unbounded.json" },
  buttons: { content: "content/usa-pagination~button.json" },
  spanish: { content: "content/usa-pagination~lang-es.json" },
  "spanish-unbounded": {
    content: "content/usa-pagination~unbounded-lang-es.json",
  },
  test: { template: "test/test-patterns/test-pagination-all.twig" },
  "test-elements": {
    template: "test/test-patterns/test-pagination-elements.twig",
  },
};
export const variants = Object.keys(stories);
export const integrations = ["status", "spanish-wrapper"];

const renderTemplate = (path, data) =>
  Twig.twig({
    path,
    async: false,
    rethrow: true,
    namespaces: { components: "packages/" },
  }).render(data);

const storyData = async (variant) =>
  JSON.parse(await readFile(`${source}/${stories[variant].content}`, "utf8"));

/** The markup of a variant as rendered, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(stories, variant))
    throw new Error(`Unknown pagination variant: ${variant}`);
  const story = stories[variant];
  return story.template
    ? renderTemplate(`${source}/${story.template}`, {})
    : renderTemplate(template, await storyData(variant));
}

/**
 * The `status` integration is a consumer example: the buttons story acting on
 * the page it sits on. Every page of its 24 is rendered in advance by the
 * unchanged template, with that page current, into a <template>. A consumer
 * script swaps the pagination for the chosen page's markup, updates the
 * results line, moves focus to the same arrow when the new markup still has
 * it and otherwise to the new current page, and writes "Page N of 24" in a
 * status region. `statusPages` is that page count.
 */
export const statusPages = 24;
async function statusMarkup() {
  const data = await storyData("buttons");
  const pages = [];
  for (let current = 1; current <= statusPages; current += 1)
    pages.push(
      `<template id="pagination-page-${current}">${renderTemplate(template, {
        ...data,
        pagination: { ...data.pagination, current },
      })}</template>`,
    );
  const { current } = data.pagination;
  return `<h2>Search results</h2><p id="pagination-results">Results ${current * 10 - 9} to ${current * 10} of ${statusPages * 10}</p><div id="pagination-slot">${renderTemplate(template, data)}</div><p id="pagination-status" role="status" aria-atomic="true"></p>${pages.join("")}`;
}

/**
 * The `spanish-wrapper` integration is a consumer example: both Spanish
 * stories on the English page inside a wrapper marked as Spanish, as a site
 * marks a Spanish section.
 */
const spanishWrapperMarkup = async () =>
  `<div lang="es">${await rawMarkupFor("spanish")}${await rawMarkupFor("spanish-unbounded")}</div>`;

/**
 * The links are integration targets with placeholder hrefs, so a consumer
 * records each activation by the control's aria-label, trimmed, instead of
 * navigating. The status page's script swaps the pagination as described
 * above.
 */
const consumerScript = `
  window.paginationClicks = [];
  document.addEventListener('click', event => {
    const control = event.target.closest('.usa-pagination a, .usa-pagination button');
    if (control) window.paginationClicks.push(control.getAttribute('aria-label').trim());
  }, true);
  const slot = document.querySelector('#pagination-slot');
  if (slot) {
    slot.addEventListener('click', event => {
      const control = event.target.closest('.usa-pagination button');
      if (!control) return;
      const current = Number(slot.querySelector('[aria-current="page"]').textContent);
      const arrow = control.classList.contains('usa-pagination__previous-page') ? 'previous' : control.classList.contains('usa-pagination__next-page') ? 'next' : null;
      const target = arrow === 'previous' ? current - 1 : arrow === 'next' ? current + 1 : Number(control.textContent);
      slot.replaceChildren(document.querySelector('#pagination-page-' + target).content.cloneNode(true));
      document.querySelector('#pagination-results').textContent = 'Results ' + (target * 10 - 9) + ' to ' + (target * 10) + ' of ${statusPages * 10}';
      (arrow && slot.querySelector('.usa-pagination__' + arrow + '-page') || slot.querySelector('[aria-current="page"]')).focus();
      document.querySelector('#pagination-status').textContent = 'Page ' + target + ' of ${statusPages}';
    });
  }`;

/**
 * A bare page without USWDS assets: a named navigation landmark holding a
 * list of three links named by aria-label, the second marked as the current
 * page with aria-current, then a button that writes a message into a status
 * region. It shows how the screen reader in this runner announces an
 * ordinary navigation list, a link whose name extends its text, a current
 * page and a status message before any USWDS markup or styling is involved.
 */
const probeMarkup = `<nav aria-label="Reader probe"><ul><li><a href="#probe-1" aria-label="Probe page 1">1</a></li><li><a href="#probe-2" aria-label="Probe page 2" aria-current="page">2</a></li><li><a href="#probe-3" aria-label="Probe page 3">3</a></li></ul></nav><button id="probe-update" type="button">Update probe</button><p id="probe-status" role="status"></p><script>document.querySelector('#probe-update').addEventListener('click', () => { document.querySelector('#probe-status').textContent = 'Probe updated'; });</script>`;

/**
 * Every page sits in the shared shell's plain layout. Its sentinels read
 * "Before paginations" and "After paginations".
 */
export function startFixtureServer() {
  return startServer({
    name: "pagination",
    shell: sharedShell({
      name: "pagination",
      title: "Pagination accessibility test",
      heading: "Pagination test",
      plural: "paginations",
      hasTheme: false,
      exampleClass: () => "",
      consumerScript,
    }),
    // Storybook serves the sprite beside the story, so the arrows reference
    // ./img/sprite.svg; this serves the built images at that path.
    assets: { "/img/": "dist/img" },
    render: async (pathname, searchParams) => {
      const variant = searchParams.get("variant") || "default";
      if (pathname === "/") {
        if (variant === "status") return { markup: await statusMarkup() };
        if (variant === "spanish-wrapper")
          return { markup: await spanishWrapperMarkup() };
        return { markup: await rawMarkupFor(variant) };
      }
      if (pathname === "/native-prerequisite")
        return { markup: probeMarkup, bare: true };
      return undefined;
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
