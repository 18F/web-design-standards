import { describe } from "vitest";
import { accessibleNode } from "#support/accessibility-tree.mjs";
import { test, expect } from "#components/usa-in-page-navigation/browser.mjs";
import {
  aside,
  currentLink,
  expectCurrentLink,
  jumpWithEnter,
  linkLabels,
  navLinks,
  sectionFor,
} from "#components/usa-in-page-navigation/navigation.mjs";

const titleText = "On this page";

/**
 * Scenario: inspect the built navigation in the accessibility tree.
 * Expected: the page has one navigation landmark, named "On this page" after
 * its title, holding that title as a level 4 heading and a list with one
 * item and one link per listed heading.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/landmarks/examples/navigation.html
 */
async function expectNamedLandmarkWithList(page, variant) {
  const count = linkLabels[variant].length;
  expect(
    await page.getByRole("navigation").count(),
    "Navigation landmarks",
  ).toBe(1);
  const nav = aside(page).getByRole("navigation", {
    name: titleText,
    exact: true,
  });
  expect(await nav.count(), `Navigations named "${titleText}"`).toBe(1);
  expect(
    await nav
      .getByRole("heading", { level: 4, name: titleText, exact: true })
      .count(),
    "Level 4 title headings",
  ).toBe(1);
  const list = nav.locator("ul");
  expect(await list.count(), "Lists in the navigation").toBe(1);
  expect((await accessibleNode(list)).role).toBe("list");
  const items = list.getByRole("listitem");
  expect(await items.count(), "List items").toBe(count);
  for (const item of await items.all())
    expect(await item.getByRole("link").count(), "Links in an item").toBe(1);
}

/**
 * Scenario: read each link's role, name and target, and the heading it
 * points to.
 * Expected: each link is named with exactly its heading's text, in page
 * order, and its href points into a heading with that same name.
 * Source: https://www.w3.org/TR/html-aam-1.0/#link-element-accessible-name-computation
 */
async function expectLinksNamedForTheirHeadings(page, variant) {
  const labels = linkLabels[variant];
  expect(await navLinks(page).count(), "Navigation links").toBe(labels.length);
  for (const [index, label] of labels.entries()) {
    const link = navLinks(page).nth(index);
    expect(await accessibleNode(link), `Link ${index + 1}`).toMatchObject({
      role: "link",
      name: label,
    });
    expect(
      await accessibleNode(await sectionFor(link)),
      `Heading link ${index + 1} points to`,
    ).toMatchObject({ role: "heading", name: label });
  }
}

// The role, name and level of every heading inside <main>.
const mainHeadings = async (page) => {
  const headings = [];
  for (const heading of await page.locator("main").getByRole("heading").all())
    headings.push(await accessibleNode(heading));
  return headings;
};

/**
 * Scenario: load the page with the USWDS script blocked and read every
 * heading in <main> from the accessibility tree, then load it with the
 * script and read them again.
 * Expected: the same headings, with the same names and levels, in the same
 * order: the anchors the script inserts change no heading.
 */
async function expectHeadingsUnchanged(page, openInPageNavigation, variant) {
  const script = "**/assets/js/uswds.min.js";
  await page.route(script, (route) => route.abort());
  await openInPageNavigation(variant);
  expect(await navLinks(page).count(), "Links without the script").toBe(0);
  const authored = await mainHeadings(page);
  expect(authored.length, "Headings in main").toBeGreaterThan(0);
  await page.unroute(script);
  await openInPageNavigation(variant);
  expect(await navLinks(page).count(), "Links with the script").toBe(
    linkLabels[variant].length,
  );
  expect(await mainHeadings(page)).toEqual(authored);
}

// Whether a link tells assistive technology it is the current one: a
// non-false aria-current token, or a name or description that says so.
const exposedAsCurrent = async (link) => {
  const { name } = await accessibleNode(link);
  return link.evaluate((element, accessibleName) => {
    const token = element.getAttribute("aria-current");
    const description = (element.getAttribute("aria-describedby") ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ");
    return (
      (token !== null && token !== "false") ||
      /\bcurrent\b/i.test(`${accessibleName} ${description}`)
    );
  }, name);
};

// Every link exposes current exactly when it is styled as current.
async function expectOnlyCurrentExposed(page) {
  expect(await currentLink(page).count(), "Links styled as current").toBe(1);
  for (const link of await navLinks(page).all()) {
    const styled = await link.evaluate((element) =>
      element.classList.contains("usa-current"),
    );
    expect(
      await exposedAsCurrent(link),
      styled
        ? `"${await link.innerText()}" is styled as current and must expose it`
        : `"${await link.innerText()}" is not current and must not expose it`,
    ).toBe(styled);
  }
}

/**
 * Scenario: after load, and after Enter jumps to the fourth section, find
 * the link styled as current (.usa-current).
 * Expected: that link, and no other, exposes its current state, through
 * aria-current or its name or description.
 * Source: https://www.w3.org/TR/wai-aria-1.2/#aria-current
 */
async function expectCurrentStateExposed(page) {
  await expectCurrentLink(page, linkLabels.default[0]);
  await expectOnlyCurrentExposed(page);
  await jumpWithEnter(page, 3);
  await expectCurrentLink(page, linkLabels.default[3]);
  await expectOnlyCurrentExposed(page);
}

// The level a link's item is exposed at: its aria-level, or else how many
// list items it is nested in.
const exposedLevel = (link) =>
  link.evaluate((element) => {
    const item = element.closest("li");
    const level = Number(item.getAttribute("aria-level"));
    if (level > 0) return level;
    let depth = 0;
    for (let node = item; node; node = node.parentElement?.closest("li"))
      depth += 1;
    return depth;
  });

/**
 * Scenario: compare the level each link's list item is exposed at with the
 * bold weight USWDS paints on top-level section links
 * (.usa-in-page-nav__item--primary).
 * Expected: every link shown without bold weight, a subsection, is exposed
 * at a deeper level than the bold section links, through nested lists or
 * aria-level.
 * Source: https://html.spec.whatwg.org/multipage/grouping-content.html#the-ul-element
 */
async function expectSubsectionsNested(page, variant) {
  expect(await navLinks(page).count(), "Navigation links").toBe(
    linkLabels[variant].length,
  );
  const sections = [];
  const subsections = [];
  for (const link of await navLinks(page).all()) {
    const primary = await link.evaluate((element) =>
      element.closest("li").matches(".usa-in-page-nav__item--primary"),
    );
    (primary ? sections : subsections).push({
      label: await link.innerText(),
      level: await exposedLevel(link),
    });
  }
  expect(sections.length, "Bold section links").toBeGreaterThan(0);
  expect(subsections.length, "Subsection links").toBeGreaterThan(0);
  const deepestSection = Math.max(...sections.map(({ level }) => level));
  for (const { label, level } of subsections)
    expect(
      level,
      `Subsection "${label}" must be exposed deeper than level ${deepestSection}`,
    ).toBeGreaterThan(deepestSection);
}

describe("default variant", () => {
  test("[IP-S01] The navigation is a landmark named by its title with a list of links", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectNamedLandmarkWithList(page, "default");
  });

  test("[IP-S02] Each link is named by its heading's text and points to that heading", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectLinksNamedForTheirHeadings(page, "default");
  });

  test("[IP-S03] The script leaves the page's headings, names and levels unchanged", async ({
    page,
    openInPageNavigation,
  }) => {
    await expectHeadingsUnchanged(page, openInPageNavigation, "default");
  });

  /**
   * Scenario: after load and after an Enter jump, read the state of the link
   * the navigation styles as current.
   * Expected: the current link alone exposes its current state.
   */
  test(
    "[IP-S04] The current link exposes its current state",
    { tags: ["IP-CURRENT-STATE-MISSING"] },
    async ({ page, openInPageNavigation }) => {
      await openInPageNavigation();
      await expectCurrentStateExposed(page);
    },
  );

  /**
   * Scenario: compare each link's exposed list level with the bold weight on
   * section links, where h3 links follow their h2 section.
   * Expected: each subsection link is exposed deeper than the section links.
   */
  test(
    "[IP-S05] Subsection links are exposed inside their sections",
    { tags: ["IP-SUBSECTION-RELATION-MISSING"] },
    async ({ page, openInPageNavigation }) => {
      await openInPageNavigation();
      await expectSubsectionsNested(page, "default");
    },
  );
});

describe("custom content selector variant", () => {
  test("[IP-S01] The navigation is a landmark named by its title with a list of links", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("custom-content-selector");
    await expectNamedLandmarkWithList(page, "custom-content-selector");
  });

  test("[IP-S02] Each link is named by its heading's text and points to that heading", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("custom-content-selector");
    await expectLinksNamedForTheirHeadings(page, "custom-content-selector");
  });
});

describe("custom header selector variant", () => {
  test("[IP-S01] The navigation is a landmark named by its title with a list of links", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("custom-header-selector");
    await expectNamedLandmarkWithList(page, "custom-header-selector");
  });

  test("[IP-S02] Each link is named by its heading's text and points to that heading", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("custom-header-selector");
    await expectLinksNamedForTheirHeadings(page, "custom-header-selector");
  });

  test("[IP-S03] The script leaves the page's headings, names and levels unchanged", async ({
    page,
    openInPageNavigation,
  }) => {
    await expectHeadingsUnchanged(
      page,
      openInPageNavigation,
      "custom-header-selector",
    );
  });

  /**
   * Scenario: compare each link's exposed list level with the bold weight on
   * the h1 link, where links for h2 to h6 follow it.
   * Expected: each subsection link is exposed deeper than the section link.
   */
  test(
    "[IP-S05] Subsection links are exposed inside their sections",
    { tags: ["IP-SUBSECTION-RELATION-MISSING"] },
    async ({ page, openInPageNavigation }) => {
      await openInPageNavigation("custom-header-selector");
      await expectSubsectionsNested(page, "custom-header-selector");
    },
  );
});

describe("hidden headers variant", () => {
  test("[IP-S01] The navigation is a landmark named by its title with a list of links", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("hidden-headers");
    await expectNamedLandmarkWithList(page, "hidden-headers");
  });

  test("[IP-S02] Each link is named by its heading's text and points to that heading", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("hidden-headers");
    await expectLinksNamedForTheirHeadings(page, "hidden-headers");
  });

  test("[IP-S03] The script leaves the page's headings, names and levels unchanged", async ({
    page,
    openInPageNavigation,
  }) => {
    await expectHeadingsUnchanged(page, openInPageNavigation, "hidden-headers");
  });
});

describe("minimum headers variant", () => {
  test("[IP-S01] The navigation is a landmark named by its title with a list of links", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("minimum-headers");
    await expectNamedLandmarkWithList(page, "minimum-headers");
  });

  test("[IP-S02] Each link is named by its heading's text and points to that heading", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("minimum-headers");
    await expectLinksNamedForTheirHeadings(page, "minimum-headers");
  });
});

describe("nested headers variant", () => {
  test("[IP-S01] The navigation is a landmark named by its title with a list of links", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("nested-headers");
    await expectNamedLandmarkWithList(page, "nested-headers");
  });

  test("[IP-S02] Each link is named by its heading's text and points to that heading", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("nested-headers");
    await expectLinksNamedForTheirHeadings(page, "nested-headers");
  });

  test("[IP-S03] The script leaves the page's headings, names and levels unchanged", async ({
    page,
    openInPageNavigation,
  }) => {
    await expectHeadingsUnchanged(page, openInPageNavigation, "nested-headers");
  });

  /**
   * Scenario: compare each link's exposed list level with the bold weight on
   * section links, where h3 links for a card and a summary box follow their
   * h2 section.
   * Expected: each subsection link is exposed deeper than the section links.
   */
  test(
    "[IP-S05] Subsection links are exposed inside their sections",
    { tags: ["IP-SUBSECTION-RELATION-MISSING"] },
    async ({ page, openInPageNavigation }) => {
      await openInPageNavigation("nested-headers");
      await expectSubsectionsNested(page, "nested-headers");
    },
  );
});

describe("below minimum configuration", () => {
  test("[IP-S06] Too few headings build no navigation, list or links", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("below-minimum");
    expect(await page.getByRole("navigation").count(), "Navigations").toBe(0);
    expect(await page.getByRole("list").count(), "Lists").toBe(0);
    expect(await page.getByRole("link").count(), "Links").toBe(0);
    expect(
      await page.locator("main").getByRole("heading").count(),
      "Headings in main",
    ).toBe(1);
  });
});
