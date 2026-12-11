import { expect } from "vitest";
import { recordsOf } from "#support/activation.mjs";
import { expectTabThroughLinks, focusedIndex } from "#support/focus.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { externalHref, visitedPage } from "#components/usa-link/fixture.mjs";

export const links = "#link-example a";

/** The desktop and the 320px layouts most checks run in. */
export const viewports = [{ width: 1280, height: 900 }, narrowViewport];

/**
 * The text `external-link.scss` generates in each external link's visually
 * hidden ::before, read before the link's own text: one for a link that
 * opens in the same tab, one for `target="_blank"`.
 */
export const hiddenLabels = {
  "same-tab": "External.",
  "new-tab": "External, opens in a new tab.",
};

const voidHref = "javascript:void(0);";

/**
 * The links of each variant and integration in document order: the visible
 * label, which hidden label the external style adds, whether the link sits on
 * the dark background, its href, and the accessibility tree lines of its
 * sentence before and after it. The `visited` integration repeats the shipped
 * links with every href pointing at the default story page.
 */
const shipped = [
  {
    label: "a text link",
    href: voidHref,
    before: ["text: This is"],
    after: "on a light background.",
  },
  {
    label: "a visited link",
    href: voidHref,
    before: ["text: This is"],
    after: ".",
  },
  {
    label: "external website",
    external: "same-tab",
    href: externalHref,
    before: [
      "text: This is a link that opens in the",
      "emphasis: current",
      "text: tab and goes to an",
    ],
    after: ".",
  },
  {
    label: "external website",
    external: "new-tab",
    href: externalHref,
    before: [
      "text: This is a link that opens in a",
      "emphasis: new",
      "text: tab and goes to an",
    ],
    after: ".",
  },
  {
    label: "a text link on a dark background",
    dark: true,
    href: voidHref,
    before: ["text: This is"],
    after: ".",
  },
  {
    label: "This",
    external: "same-tab",
    dark: true,
    href: externalHref,
    before: [],
    after: "is an alternate external text link on a dark background.",
  },
];
export const layouts = {
  default: shipped,
  visited: shipped.map((link) => ({ ...link, href: visitedPage })),
  "long-labels": [
    {
      label:
        "eligibility requirements for the small business disaster recovery loan program",
      href: voidHref,
      before: ["text: Before you apply, read the"],
      after: "on this site.",
    },
    {
      label:
        "annual report on the accessibility of federal websites and digital services",
      external: "same-tab",
      href: externalHref,
      before: ["text: The agency also publishes an"],
      after: "on another site.",
    },
    {
      label:
        "complete guide to federal accessibility requirements for public websites",
      external: "new-tab",
      href: externalHref,
      before: ["text: You can keep the"],
      after: "open while you work.",
    },
    {
      label:
        "An alternate external link with a long label on a dark background",
      external: "same-tab",
      dark: true,
      href: externalHref,
      before: [],
      after: "also wraps.",
    },
  ],
};

/** The accessible name of a link in `layouts`: any hidden label, then its text. */
export const expectedName = ({ label, external }) =>
  external ? `${hiddenLabels[external]} ${label}` : label;

/**
 * The accessibility tree of a variant's example: each link in its own
 * paragraph, between the sentence parts around it.
 */
export const readingTree = (variant) =>
  layouts[variant]
    .flatMap((link) => [
      "- paragraph:",
      ...link.before.map((part) => `  - ${part}`),
      `  - link "${expectedName(link)}":`,
      `    - /url: ${link.href}`,
      `  - text: ${link.after}`,
    ])
    .join("\n");

/**
 * The text of the sentence around a link in `layouts`, as a screen reader
 * reads it: the words before the link, any hidden label, the visible label
 * and the words after it. The hidden label is generated text with no space
 * after it, so it runs into the label.
 */
export function sentenceText({ before, external, label, after }) {
  const words = before.map((part) => part.replace(/^\w+: /, "")).join(" ");
  const hidden = external ? hiddenLabels[external] : "";
  const tail = /^[.,]/.test(after) ? after : ` ${after}`;
  return `${words ? `${words} ` : ""}${hidden}${label}${tail}`;
}

/** A CSS selector for the paragraph that holds link `index`. */
export const sentenceSelector = (page, index) =>
  page.evaluate((position) => {
    const steps = [];
    let element = document
      .querySelectorAll("#link-example a")
      [position].closest("p");
    while (element.id !== "link-example") {
      steps.unshift(
        `:nth-child(${[...element.parentElement.children].indexOf(element) + 1})`,
      );
      element = element.parentElement;
    }
    return `#link-example > ${steps.join(" > ")}`;
  }, index);

/**
 * The position of the focused element among the example's links, or -1 when
 * focus is elsewhere.
 */
export const focusedLinkIndex = (page) => focusedIndex(page, links);

/** The positions of the links clicked so far, in order. */
export const linkClicks = recordsOf("linkClicks");

/**
 * The Tab walk over the example's links: focuses the sentinel before the
 * example, then presses Tab once per link in `variant`, expecting each press
 * to land on the next link in document order. `visit(index, before)` runs on
 * each link, where `before` is an unfocusedShot taken before that press when
 * `unfocusedShots` is on. `options` pass to `expectTabThroughLinks`, such as
 * `unfocusedShots`, `key` and `leave`.
 */
export function walkLinks(page, variant, visit, options = {}) {
  const labels = layouts[variant].map(({ label }) => label);
  return expectTabThroughLinks(page, labels, {
    name: "link",
    selector: links,
    visit,
    ...options,
  });
}

/**
 * Keeps the external links offline. A same-tab request from `page` to the
 * external site is recorded and answered with 204 No Content, which leaves
 * the page where it is; a new tab gets a blank page, since a tab that never
 * loads would not open. Returns the URLs `page` requested, the URLs of the
 * other tabs open in its context, and `expectTabs`.
 *
 * `expectTabs(expected, message)` checks the new tabs `page` has opened so
 * far against `expected`. Playwright lists a new tab only once its first page
 * has loaded, and each tab loads in a process of its own, so the list comes
 * late and out of order: under load WebKit has listed a tab opened after a
 * key before the tab the key opened. In WebKit no Playwright event, route
 * included, follows the order the tabs opened in. So `page` also records
 * each click on a link whose target, or its base element's, asks for a new
 * tab, the way observeWindowRequests counts window.open calls. A click the
 * key dispatches, or a script dispatches while handling it, runs before the
 * key returns, and each click is read only after that, once no listener can
 * cancel it, so the record holds every such tab in the order it opened.
 * `expectTabs` expects the record to be `expected`, then clicks a link of its
 * own that opens a barrier tab, waits until the other tabs are `expected` and
 * the barrier, in any order, and closes the barrier.
 *
 * The record counts the request, not the tab: WebKit drops a tab that a click
 * handler opens before its own link loads in the same tab, and that click
 * still counts. A tab opened any other way, such as by a form, a modified
 * click, a link outside the document, a click a script makes later, such as
 * from a timer, or a click a listener on the window stops before the record
 * sees it, is found only in the list, which can show it after the barrier,
 * so at a later key or not at all.
 */
export async function routeExternalLinks(page) {
  const { origin } = new URL(externalHref);
  const pattern = `${origin}/**`;
  const barrierUrl = `${origin}/barrier`;
  const requested = [];
  // A context route registered after the isolation route runs first.
  await page.context().route(pattern, (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<!doctype html><title>External page</title>",
    }),
  );
  // A page route runs before every context route.
  await page.route(pattern, (route) => {
    requested.push(route.request().url());
    return route.fulfill({ status: 204 });
  });
  // Seen in the capture phase on the window, before listeners on the page's
  // elements can stop the click.
  await page.evaluate(() => {
    window.linkTabClicks = [];
    window.linkTabs = [];
    window.addEventListener(
      "click",
      (event) => {
        const link = event
          .composedPath()
          .find((node) => node.matches?.("a[href], area[href]"));
        if (link) window.linkTabClicks.push({ event, link });
      },
      true,
    );
  });
  const others = () =>
    page
      .context()
      .pages()
      .filter((tab) => tab !== page);
  const opened = () => others().map((tab) => tab.url());
  // The hrefs of the links clicked so far that asked for a new tab, without
  // the barriers.
  const tabRequests = () =>
    page.evaluate((barrier) => {
      const base = document.querySelector("base[target]");
      for (const { event, link } of window.linkTabClicks.splice(0)) {
        const target = link.hasAttribute("target")
          ? link.target
          : (base?.target ?? "");
        const sameTab =
          ["", "_self", "_parent", "_top"].includes(target.toLowerCase()) ||
          (window.name && target === window.name);
        if (!event.defaultPrevented && !sameTab && link.href !== barrier)
          window.linkTabs.push(link.href);
      }
      return window.linkTabs;
    }, barrierUrl);
  async function expectTabs(expected, message) {
    expect(await tabRequests(), message).toEqual(expected);
    await page.evaluate((href) => {
      const barrier = document.createElement("a");
      barrier.href = href;
      barrier.target = "_blank";
      document.body.append(barrier);
      barrier.click();
      barrier.remove();
    }, barrierUrl);
    await expect
      .poll(() => opened().sort(), { message })
      .toEqual([...expected, barrierUrl].sort());
    await Promise.all(
      others()
        .filter((tab) => tab.url() === barrierUrl)
        .map((tab) => tab.close()),
    );
  }
  return { requested: () => [...requested], opened, expectTabs };
}
