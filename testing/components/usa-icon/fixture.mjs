import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * The component's actual Twig files and story content. Their markup is never
 * repaired here.
 */
const source = "packages/usa-icon/src";
const stories = {
  default: { template: "usa-icon.twig", content: "usa-icon.json" },
  sizes: {
    template: "usa-icon--sizes/usa-icon--sizes.twig",
    content: "usa-icon--sizes/usa-icon--sizes.json",
  },
};

export const variants = Object.keys(stories);

/**
 * Both stories show only icons that sit beside text, so they are hidden from
 * screen readers. These consumer examples follow the two other ways USWDS
 * markup uses an icon. `standalone` is an icon that carries meaning by
 * itself, named with `role="img"` and `aria-label` (as the tooltip test
 * pattern names its icon) or with an SVG `title` (as the banner names its
 * lock): beside contact details at the inline size and as a status at a
 * fixed size. `controls` is an icon-only button named by its own
 * `aria-label` (as the modal close button is) and a link named by visually
 * hidden text, each with its icon hidden.
 */
const consumerExamples = {
  standalone: `<p><svg class="usa-icon" role="img" aria-label="Phone"><use href="/assets/img/sprite.svg#phone"></use></svg> 1-800-555-0100</p>
<p><svg class="usa-icon" role="img" aria-label="Email"><use href="/assets/img/sprite.svg#mail"></use></svg> help@example.gov</p>
<p><svg class="usa-icon" role="img" aria-labelledby="address-icon-title"><title id="address-icon-title">Address</title><use href="/assets/img/sprite.svg#location_on"></use></svg> 1800 F Street NW</p>
<p>Application status <svg class="usa-icon usa-icon--size-5" role="img" aria-label="Approved"><use href="/assets/img/sprite.svg#check_circle"></use></svg></p>`,
  controls: `<p><button type="button" class="usa-button usa-button--unstyled" aria-label="Close this window"><svg class="usa-icon usa-icon--size-4" aria-hidden="true" focusable="false" role="img"><use href="/assets/img/sprite.svg#close"></use></svg></button></p>
<p><a class="usa-link" href="#account-settings"><svg class="usa-icon usa-icon--size-4" aria-hidden="true" focusable="false" role="img"><use href="/assets/img/sprite.svg#settings"></use></svg><span class="usa-sr-only">Account settings</span></a></p>`,
};
export const integrations = Object.keys(consumerExamples);

const content = async (file) =>
  JSON.parse(await readFile(path.join(source, file), "utf8"));

/**
 * The gallery story's icons in the order it shows them, each with the `name`
 * its tile shows and the `meta` words the filter also matches.
 */
export const galleryIcons = async () =>
  (await content(stories.default.content)).icons.items;

/** The markup of a variant or integration as rendered, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (Object.hasOwn(consumerExamples, variant))
    return consumerExamples[variant];
  const story = stories[variant];
  if (!story) throw new Error(`Unknown icon variant: ${variant}`);
  const template = Twig.twig({
    data: await readFile(path.join(source, story.template), "utf8"),
  });
  return template.render(await content(story.content));
}

/**
 * Storybook serves the icon sprite beside the story, so the Twig references
 * ./img/sprite.svg. A consumer points that reference at its own copy of the
 * sprite; this one is the built sprite in dist/img.
 */
const markupFor = async (variant) =>
  (await rawMarkupFor(variant)).replaceAll(
    'href="./img/sprite.svg#',
    'href="/assets/img/sprite.svg#',
  );

/**
 * A bare page without USWDS assets. It shows how the screen reader in this
 * runner announces an ordinary inline SVG image named with `aria-label`,
 * before any USWDS markup or sprite is involved.
 */
const probeMarkup = `<h2>Reader probe</h2><p><svg role="img" aria-label="Probe circle" width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle></svg> Probe text</p>`;

export function startFixtureServer() {
  return startServer({
    name: "icon",
    title: "Icon accessibility test",
    heading: "Icon test",
    plural: "icons",
    consumerScript: "",
    render: async (pathname, searchParams) => {
      if (pathname === "/")
        return {
          markup: await markupFor(searchParams.get("variant") || "default"),
        };
      if (pathname === "/native-prerequisite")
        return { markup: probeMarkup, bare: true };
      return undefined;
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
