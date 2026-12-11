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
const source = "packages/usa-button-group/src";
const groupTemplate = "usa-button-group.twig";
const content = async (file) =>
  JSON.parse(await readFile(path.join(source, "content", file), "utf8"));

/** Shipped stories, each rendered exactly as Storybook renders it. */
const stories = {
  default: { template: groupTemplate, content: "usa-button-group.json" },
  segmented: {
    template: groupTemplate,
    content: "usa-button-group~segmented.json",
  },
  "text-wrapping": {
    template: "test/test-patterns/test-usa-button-group--text-wrapping.twig",
  },
  nested: { template: "test/test-patterns/test-usa-button-group--nested.twig" },
};

/**
 * The Default and Segmented stories with the story file's "Disabled state"
 * control set to each of its other options.
 */
const options = {
  disabled: {
    template: groupTemplate,
    content: "usa-button-group.json",
    parameters: { disabled_state: "disabled" },
  },
  "aria-disabled": {
    template: groupTemplate,
    content: "usa-button-group.json",
    parameters: { disabled_state: "aria-disabled" },
  },
  "segmented-disabled": {
    template: groupTemplate,
    content: "usa-button-group~segmented.json",
    parameters: { disabled_state: "disabled" },
  },
  "segmented-aria-disabled": {
    template: groupTemplate,
    content: "usa-button-group~segmented.json",
    parameters: { disabled_state: "aria-disabled" },
  },
};
const examples = { ...stories, ...options };

export const variants = Object.keys(stories);
export const configurations = Object.keys(options);
export const integrations = [];

export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(examples, variant))
    throw new Error(`Unknown button group variant: ${variant}`);
  const example = examples[variant];
  const template = Twig.twig({
    data: await readFile(path.join(source, example.template), "utf8"),
  });
  return template.render({
    ...(example.content ? await content(example.content) : {}),
    ...example.parameters,
  });
}

/**
 * Observes activation without handling it: each click that reaches the page,
 * by the label of the button or link it reached. The group has no form, so
 * buttonSubmissions stays empty; it is there for the button suite's activation
 * readers.
 */
const consumerScript = `
  window.buttonClicks = [];
  window.buttonSubmissions = [];
  document.addEventListener('click', event => {
    const control = event.target.closest('.usa-button');
    if (control) window.buttonClicks.push(control.textContent.trim());
  }, true);
`;

export function startFixtureServer() {
  return startServer({
    name: "button-group",
    title: "Button group accessibility test",
    heading: "Button group test",
    plural: "button groups",
    consumerScript,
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
