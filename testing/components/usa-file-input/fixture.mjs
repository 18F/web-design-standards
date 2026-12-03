import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import { JSDOM } from "jsdom";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * Render the component's actual Twig files. Do not repair their behavior here.
 */
const source = "packages/usa-file-input/src";
const storyArgs = { error_hint_text: "", invalid_file_text: "" };

const content = async (story) =>
  JSON.parse(
    await readFile(
      path.join(source, "content", `usa-file-input${story}.json`),
      "utf8",
    ),
  );

/** Each variant is a shipped story, rendered with that story's args. */
const stories = {
  default: async () => content(""),
  error: async () => content("~error"),
  multiple: async () => content("~multiple"),
  specific: async () => content("~specific"),
  wildcard: async () => content("~wildcard"),
  disabled: async () => ({
    ...(await content("")),
    disabled_state: "disabled",
  }),
  "aria-disabled": async () => ({
    ...(await content("")),
    disabled_state: "aria-disabled",
  }),
  test: async () => ({
    DefaultContent: await content(""),
    SpecificContent: await content("~specific"),
  }),
};
export const variants = Object.keys(stories);

/** Consumer examples built around the unchanged multiple rendering. */
export const integrations = ["review"];

export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(stories, variant))
    throw new Error(`Unknown file input variant: ${variant}`);
  const args = { ...storyArgs, ...(await stories[variant]()) };
  if (variant === "test")
    return Twig.twig({
      path: path.resolve(source, "test/test-patterns/test-usa-file-input.twig"),
      namespaces: { components: path.resolve("packages") },
      async: false,
    }).render(args);
  return Twig.twig({
    data: await readFile(path.join(source, "usa-file-input.twig"), "utf8"),
  }).render(args);
}

/**
 * A consumer upload form: the shipped multiple file input gets a form, a submit
 * button and a review step, so a person can check and change the files before
 * submitting them.
 */
async function reviewMarkup() {
  const dom = new JSDOM(
    `<form id="upload-form" class="usa-form">${await rawMarkupFor("multiple")}<button type="submit" class="usa-button">Review files</button></form>`,
  );
  const rendered = dom.window.document.querySelector("form").outerHTML;
  dom.window.close();
  return `${rendered}
    <section id="upload-review" aria-labelledby="review-heading" hidden><h2 id="review-heading" tabindex="-1">Review files</h2><ul id="upload-summary"></ul><button type="button" class="usa-button" id="change-upload">Change files</button><button type="button" class="usa-button" id="submit-upload">Submit files</button></section>
    <p id="upload-receipt" role="status"></p>`;
}

async function markupFor(variant) {
  if (integrations.includes(variant)) return reviewMarkup();
  return rawMarkupFor(variant);
}

/**
 * Records the file names the review form would send instead of navigating.
 */
const consumerScript = `
  const form = document.querySelector('#upload-form');
  window.submissions = [];
  if (form) {
    const review = document.querySelector('#upload-review');
    const summary = document.querySelector('#upload-summary');
    const receipt = document.querySelector('#upload-receipt');
    const field = document.querySelector('#file-input-multiple');
    const names = () => Array.from(field.files, file => file.name);
    form.addEventListener('submit', event => {
      event.preventDefault();
      summary.replaceChildren(...names().map(name => {
        const item = document.createElement('li');
        item.textContent = name;
        return item;
      }));
      form.hidden = true;
      review.hidden = false;
      document.querySelector('#review-heading').focus();
    });
    document.querySelector('#change-upload').addEventListener('click', () => {
      review.hidden = true;
      form.hidden = false;
      field.focus();
    });
    document.querySelector('#submit-upload').addEventListener('click', () => {
      window.submissions.push(names());
      receipt.textContent = 'Files submitted: ' + names().join(', ');
      review.hidden = true;
    });
  }
`;

export function startFixtureServer() {
  return startServer({
    name: "file-input",
    title: "File input accessibility test",
    heading: "File input test",
    plural: "file inputs",
    stickyHeading: "Upload form",
    consumerScript,
    render: async (pathname, searchParams) =>
      pathname === "/"
        ? { markup: await markupFor(searchParams.get("variant") || "default") }
        : undefined,
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
