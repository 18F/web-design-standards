import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

// Render the component's actual Twig file. Do not repair its behavior here.
const template = "packages/usa-banner/src/usa-banner.twig";
const content = "packages/usa-banner/src/content";

// The shipped stories, each with the language its copy is written in. The
// Spanish banner is for Spanish pages, so its page declares Spanish.
const stories = {
  default: { file: "usa-banner.json", language: "en" },
  "default-spanish": { file: "usa-banner~lang-es.json", language: "es" },
  mil: { file: "usa-banner~mil.json", language: "en" },
  "mil-spanish": { file: "usa-banner~mil-lang-es.json", language: "es" },
};

// Consumer pages built around unchanged stories. `two-banners` shows the .gov
// and .mil banners on one page, as a page of examples does.
const consumerExamples = {
  "two-banners": ["default", "mil"],
};

// Consumer pages of the shipped <usa-banner> custom element, the banner's
// second delivery: its built module renders the banner into an open shadow
// root from copy of its own, picked by its `lang` and `tld` attributes. Each
// is an English page, so the Spanish element shows whether it marks its own
// language.
const webComponents = {
  "web-component": "<usa-banner></usa-banner>",
  "web-component-spanish": '<usa-banner lang="es"></usa-banner>',
  "web-component-mil": '<usa-banner tld="mil"></usa-banner>',
};
const webComponentModule = "dist/components/usa-banner.js.mjs";

export const variants = Object.keys(stories);
export const integrations = [
  ...Object.keys(consumerExamples),
  ...Object.keys(webComponents),
];

/** Each page's language: its stories' copy language, else English. */
const languageOf = (variant) =>
  Object.hasOwn(webComponents, variant)
    ? "en"
    : stories[consumerExamples[variant]?.[0] ?? variant].language;

// The story file spreads each story's content over the default story's.
async function parametersFor(variant) {
  if (!Object.hasOwn(stories, variant))
    throw new Error(`Unknown banner variant: ${variant}`);
  const read = async (file) =>
    JSON.parse(await readFile(path.join(content, file), "utf8"));
  return {
    ...(await read(stories.default.file)),
    ...(await read(stories[variant].file)),
  };
}

const render = async (variant) =>
  Twig.twig({ data: await readFile(template, "utf8") }).render(
    await parametersFor(variant),
  );

export async function rawMarkupFor(variant) {
  if (Object.hasOwn(webComponents, variant)) return webComponents[variant];
  if (Object.hasOwn(consumerExamples, variant))
    return (
      await Promise.all(consumerExamples[variant].map((story) => render(story)))
    ).join("");
  return render(variant);
}

const pageText = {
  en: {
    title: "Banner accessibility test",
    before: "Before banner",
    heading: "Banner test",
    body: "Page content follows the banner.",
    after: "After banner",
  },
  es: {
    title: "Prueba de accesibilidad del banner",
    before: "Antes del banner",
    heading: "Prueba del banner",
    body: "El contenido de la página sigue al banner.",
    after: "Después del banner",
  },
};

// The banner is page-level: it sits directly in <body> at the top of the page,
// before the site header and <main>, as the USWDS guidance shows. The shared
// shell nests examples in a 40rem <main>, which would narrow the full-width
// banner. The focusable buttons before and after give Tab a place to start and
// to land outside the banner. A web component page runs the element's module
// inline, since the shared server has no type for .mjs files.
const page = ({ markup, language, module }) => {
  const text = pageText[language];
  return `<!doctype html><html lang="${language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${text.title}</title><link rel="stylesheet" href="/assets/css/uswds.css">${module ? `<script type="module">${module}</script>` : ""}</head><body><button id="before-banner" type="button">${text.before}</button><div id="banner-example">${markup}</div><main id="main-content"><h1>${text.heading}</h1><p>${text.body}</p><button id="after-banner" type="button">${text.after}</button></main><script src="/assets/js/uswds.min.js"></script></body></html>`;
};

// Same contract as the shared fixture server with a page-level shell. The
// Twig file references images at ./img/, which a site serves beside its
// pages; /img/ maps to the same built images.
export function startFixtureServer() {
  return startServer({
    name: "banner",
    shell: page,
    assets: { "/img/": "dist/img" },
    render: async (pathname, searchParams) => {
      if (pathname !== "/") return undefined;
      const variant = searchParams.get("variant") || "default";
      return {
        markup: await rawMarkupFor(variant),
        language: languageOf(variant),
        module: Object.hasOwn(webComponents, variant)
          ? await readFile(webComponentModule, "utf8")
          : undefined,
      };
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
