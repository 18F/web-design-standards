import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * Render the component's actual Twig files. Do not repair their behavior here.
 */
const source = "packages/usa-button/src";
const buttonTemplate = "usa-button.twig";
const linkTemplate = "usa-button--links/usa-button--links.twig";

/**
 * The story file's default args. Every story merges its content JSON over them.
 */
const storyDefaults = {
  is_demo: true,
  type: "button",
  add_icon: false,
  icon_name: "add_circle_outline",
};
const content = async (file) =>
  JSON.parse(await readFile(path.join(source, "content", file), "utf8"));

/** Shipped stories, each rendered exactly as Storybook renders it. */
const stories = {
  default: { template: buttonTemplate, content: "usa-button.json" },
  secondary: { template: buttonTemplate, content: "usa-button~secondary.json" },
  "accent-cool": {
    template: buttonTemplate,
    content: "usa-button~accent-cool.json",
  },
  "accent-warm": {
    template: buttonTemplate,
    content: "usa-button~accent-warm.json",
  },
  base: { template: buttonTemplate, content: "usa-button~base.json" },
  outline: { template: buttonTemplate, content: "usa-button~outline.json" },
  "outline-inverse": {
    template: buttonTemplate,
    content: "usa-button~outline-inverse.json",
  },
  big: { template: buttonTemplate, content: "usa-button~big.json" },
  unstyled: { template: buttonTemplate, content: "usa-button~unstyled.json" },
  icon: {
    template: buttonTemplate,
    content: "usa-button.json",
    parameters: { add_icon: true },
  },
  links: {
    template: linkTemplate,
    parameters: { modifier: "", text: "Link styled as button" },
  },
};

/**
 * Documented Twig parameters that no story combines: the link template with
 * the outline inverse modifier, and the Type attribute control set to submit.
 */
const consumerExamples = {
  "links-outline-inverse": {
    template: linkTemplate,
    parameters: {
      modifier: "usa-button--outline usa-button--inverse",
      text: "Link styled as button",
    },
  },
  form: {
    template: buttonTemplate,
    content: "usa-button.json",
    parameters: { type: "submit" },
  },
};

export const variants = Object.keys(stories);
export const integrations = Object.keys(consumerExamples);

export async function rawMarkupFor(variant) {
  const example = stories[variant] ?? consumerExamples[variant];
  if (!example) throw new Error(`Unknown button variant: ${variant}`);
  const template = Twig.twig({
    data: await readFile(path.join(source, example.template), "utf8"),
  });
  return template.render({
    ...storyDefaults,
    ...(example.content ? await content(example.content) : {}),
    ...example.parameters,
  });
}

/**
 * Storybook serves the icon sprite beside the story, so the Twig references
 * ./img/sprite.svg. A consumer points that reference at its own copy of the
 * sprite; this one is the built sprite in dist/img.
 */
async function markupFor(variant) {
  const markup = (await rawMarkupFor(variant)).replaceAll(
    'href="./img/sprite.svg#',
    'href="/assets/img/sprite.svg#',
  );
  return variant === "form"
    ? `<form id="button-form" action="/submitted">${markup}</form>`
    : markup;
}

/**
 * Observes activation without handling it: clicks that reach the page and
 * form submissions, which the consumer records instead of navigating away.
 */
const consumerScript = `
  window.buttonClicks = [];
  document.addEventListener('click', event => {
    const control = event.target.closest('.usa-button');
    if (control) window.buttonClicks.push(control.textContent.trim());
  }, true);
  window.buttonSubmissions = [];
  document.querySelector('#button-form')?.addEventListener('submit', event => {
    event.preventDefault();
    window.buttonSubmissions.push(event.submitter?.textContent.trim() ?? null);
  });
`;

export function startFixtureServer() {
  return startServer({
    name: "button",
    title: "Button accessibility test",
    heading: "Button test",
    plural: "buttons",
    stickyHeading: "Page actions",
    consumerScript,
    render: async (pathname, searchParams) =>
      pathname === "/"
        ? { markup: await markupFor(searchParams.get("variant") || "default") }
        : undefined,
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
