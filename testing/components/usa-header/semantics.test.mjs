import { describe } from "vitest";
import { test, expect } from "#components/usa-header/browser.mjs";
import { accessibleNode } from "#support/accessibility-tree.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  allSubmenuButtons,
  closeButton,
  layouts,
  menuButton,
  mobileViewport,
  submenuFor,
  visibleControls,
  visibleLabel,
} from "#components/usa-header/header.mjs";
import {
  expectExpandedMatchesSubmenu,
  expectMobileNavClosed,
  openMobileHeader,
  openMobileNavWithKeyboard,
} from "#components/usa-header/assertions.mjs";

// Every shipped story gets the same semantic checks. Each describe opens one
// story; the helpers below hold the check and its source.

/**
 * Scenario: inspect the desktop header in the accessibility tree.
 * Expected: one banner landmark holds the site title link and one navigation
 * landmark named "Primary navigation"; primary, submenu and secondary menus
 * are lists whose items are the story's links and buttons.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/landmarks/examples/navigation.html
 */
async function expectLandmarksAndLists(page, variant) {
  const { primary, secondary, submenuLinks } = layouts[variant];
  const banner = page.getByRole("banner");
  expect(await banner.count()).toBe(1);
  expect(
    await banner.getByRole("link", { name: "<Project title>" }).count(),
  ).toBe(1);
  const nav = banner.getByRole("navigation", {
    name: "Primary navigation",
    exact: true,
  });
  expect(await nav.count()).toBe(1);
  expect(await page.getByRole("navigation").count()).toBe(1);
  const primaryList = nav.locator(".usa-nav__primary");
  expect((await accessibleNode(primaryList)).role).toBe("list");
  const items = primaryList.locator(":scope > li");
  expect(await items.count()).toBe(primary.length);
  for (const [index, label] of primary.entries()) {
    expect((await accessibleNode(items.nth(index))).role).toBe("listitem");
    expect(
      normalizeSpace(
        await items.nth(index).locator(":scope > :is(a, button)").innerText(),
      ),
    ).toBe(label);
  }
  for (const [index, button] of (await allSubmenuButtons(page)).entries()) {
    await button.click();
    const submenu = await submenuFor(page, button);
    const lists = submenu
      .locator("xpath=descendant-or-self::ul")
      .filter({ visible: true });
    expect(await lists.count()).toBeGreaterThan(0);
    for (const list of await lists.all())
      expect((await accessibleNode(list)).role).toBe("list");
    expect(await submenu.getByRole("listitem").count()).toBe(
      submenuLinks[index],
    );
    expect(await submenu.getByRole("link").count()).toBe(submenuLinks[index]);
    await button.click();
  }
  const secondaryList = nav.locator(".usa-nav__secondary-links");
  expect(await secondaryList.count()).toBe(secondary.length ? 1 : 0);
  if (secondary.length) {
    expect((await accessibleNode(secondaryList)).role).toBe("list");
    expect(
      await secondaryList
        .getByRole("listitem")
        .evaluateAll((elements) =>
          elements.map((element) => element.innerText.trim()),
        ),
    ).toEqual(secondary);
  }
  expect(await nav.getByRole("search").count()).toBe(1);
}

/**
 * Scenario: click each desktop submenu button open, then closed.
 * Expected: aria-controls names the submenu, and aria-expanded and the
 * accessibility tree's expanded flag always match the submenu's visibility.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/
 */
async function expectExpandedStateTracksEachSubmenu(page) {
  const buttons = await allSubmenuButtons(page);
  expect(buttons.length).toBe(2);
  for (const button of buttons) {
    await expectExpandedMatchesSubmenu(page, button, false);
    expect((await accessibleNode(button)).flags).not.toContain("[expanded]");
    await button.click();
    await expectExpandedMatchesSubmenu(page, button, true);
    expect((await accessibleNode(button)).flags).toContain("[expanded]");
    await button.click();
    await expectExpandedMatchesSubmenu(page, button, false);
  }
}

/**
 * Scenario: find every element the header styles as current (.usa-current).
 * Expected: each also carries aria-current, so the current section is not
 * conveyed by styling alone.
 * Source: https://www.w3.org/TR/wai-aria-1.2/#aria-current
 */
async function expectCurrentItemsExposed(page, variant) {
  const current = page.locator(".usa-header .usa-current");
  expect(await current.count()).toBe(layouts[variant].secondary.length ? 2 : 1);
  for (const item of await current.all())
    expect(
      (await item.getAttribute("aria-current")) ?? "no aria-current",
      `"${await visibleLabel(item)}" is styled as current`,
    ).toMatch(/^(page|location|true)$/);
}

/**
 * Scenario: inspect the search button image and the icon pseudo-elements on
 * submenu buttons, in the desktop layout.
 * Expected: the search button's image gives it the name "Search"; chevron
 * and plus icons are CSS-only, so each submenu button's name is exactly its
 * visible text.
 * Source: https://www.w3.org/WAI/tutorials/images/decorative/
 */
async function expectSearchIconNamedAndChevronsDecorative(page) {
  const submit = page.locator(".usa-search button[type=submit]");
  expect(await submit.locator("img").getAttribute("alt")).toBe("Search");
  expect(await accessibleNode(submit)).toMatchObject({
    role: "button",
    name: "Search",
  });
  for (const button of await allSubmenuButtons(page)) {
    expect(await button.locator("img, svg").count()).toBe(0);
    const icon = await button
      .locator("span")
      .evaluate((element) => getComputedStyle(element, "::after").content);
    expect(icon).toBe('""');
    expect((await accessibleNode(button)).name).toBe(
      normalizeSpace(await button.innerText()),
    );
  }
}

/**
 * Scenario: open the mobile navigation and inspect its close button, whose
 * only content is an image.
 * Expected: the image's alt text names the button "Close".
 */
async function expectCloseButtonNamed(page) {
  await page.setViewportSize(mobileViewport);
  await openMobileNavWithKeyboard(page);
  expect(await closeButton(page).locator("img").getAttribute("alt")).toBe(
    "Close",
  );
  expect(await accessibleNode(closeButton(page))).toMatchObject({
    role: "button",
    name: "Close",
  });
}

/**
 * Scenario: every visible link, button and field in the desktop header with
 * each submenu open in turn, then the mobile menu button.
 * Expected: each accessible name contains the control's visible text, or the
 * rendered image's alt text for an icon-only button.
 */
async function expectNamesContainVisibleText(page) {
  const expectEach = async () => {
    let labeled = 0;
    for (const control of await visibleControls(page).all()) {
      const label = await visibleLabel(control);
      if (!label) continue;
      labeled += 1;
      const { name } = await accessibleNode(control);
      expect(
        name.toLowerCase(),
        `Name of the control showing "${label}"`,
      ).toContain(label.toLowerCase());
    }
    // The site title and at least two primary items show text in every story.
    expect(labeled, "Controls with visible text").toBeGreaterThanOrEqual(3);
  };
  await expectEach();
  for (const button of await allSubmenuButtons(page)) {
    await button.click();
    await expectEach();
    await button.click();
  }
  await page.setViewportSize(mobileViewport);
  await expect.poll(() => menuButton(page).isVisible()).toBe(true);
  expect(await accessibleNode(menuButton(page))).toMatchObject({
    role: "button",
    name: "Menu",
  });
  // The button's text is styled in capitals; label in name ignores case.
  expect(normalizeSpace(await menuButton(page).innerText()).toLowerCase()).toBe(
    "menu",
  );
}

/**
 * Scenario: every link in the header, with its submenu open where it has one.
 * Expected: each link's name is its non-empty visible text, and each submenu
 * link sits in a list controlled by a named button, which supplies its
 * programmatic context.
 */
async function expectLinkPurposeFromTextAndContext(page) {
  const expectNamedByText = async (link) => {
    const text = normalizeSpace(await link.innerText());
    expect(text.length).toBeGreaterThan(0);
    expect(await accessibleNode(link)).toMatchObject({
      role: "link",
      name: text,
    });
  };
  const headerLinks = await page
    .locator(".usa-header a")
    .filter({ visible: true })
    .all();
  // The site title and at least one primary or secondary link.
  expect(headerLinks.length, "Visible header links").toBeGreaterThanOrEqual(2);
  for (const link of headerLinks) await expectNamedByText(link);
  for (const button of await allSubmenuButtons(page)) {
    const context = (await accessibleNode(button)).name;
    expect(context.length).toBeGreaterThan(0);
    await button.click();
    const submenu = await submenuFor(page, button);
    const links = submenu.locator("a");
    expect(await links.count()).toBeGreaterThan(0);
    for (const link of await links.all()) {
      await expectNamedByText(link);
      expect(
        await link.evaluate(
          (element, id) => element.closest(`[id="${id}"]`) !== null,
          await submenu.getAttribute("id"),
        ),
      ).toBe(true);
    }
    await button.click();
  }
}

// Everything the page shows outside the header, and the header's own logo
// and menu button, which the open panel covers.
const background = (page) =>
  page.locator("#before-header, main, #page-link, #after-header");

/**
 * Scenario: read the page's accessibility tree with the panel open, then
 * after closing it with Escape.
 * Expected: while open, the page behind (content, the logo and the menu
 * button) is hidden from assistive technology and the navigation is not;
 * after closing, everything is exposed again.
 * Sources: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
 * https://www.w3.org/TR/wai-aria-1.2/#aria-hidden
 */
async function expectBackgroundHiddenWhileOpen(page) {
  await openMobileNavWithKeyboard(page);
  expect(await background(page).count(), "Page elements behind the panel").toBe(
    4,
  );
  for (const element of await background(page).all())
    expect(
      await element.evaluate(
        (node) => node.closest("[aria-hidden=true]") !== null,
      ),
      `${await element.evaluate((node) => node.outerHTML.slice(0, 60))} must be hidden`,
    ).toBe(true);
  const tree = await page.locator("body").ariaSnapshot();
  expect(tree).toContain('navigation "Primary navigation"');
  expect(tree).not.toContain("Page link");
  expect(tree).not.toContain("Before header");
  expect(tree).not.toContain('button "Menu"');
  await page.keyboard.press("Escape");
  await expectMobileNavClosed(page);
  expect(await page.locator("[aria-hidden=true]:visible").count()).toBe(0);
  const restored = await page.locator("body").ariaSnapshot();
  for (const text of ["Page link", "Before header", 'button "Menu"'])
    expect(restored).toContain(text);
}

/**
 * Scenario: inspect the menu button before opening the panel, while it is
 * open (reading the attribute, since the open panel hides the button), and
 * after closing it.
 * Expected: aria-controls names the navigation panel and aria-expanded is
 * false, true, then false.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/
 */
async function expectMenuButtonExpandedState(page) {
  const button = menuButton(page);
  const controls = await button.getAttribute("aria-controls");
  expect(controls, "The menu button must name the panel it opens").toBeTruthy();
  expect(
    await page
      .locator(`[id="${controls}"]`)
      .evaluate((element) => element.matches(".usa-nav")),
  ).toBe(true);
  expect(await button.getAttribute("aria-expanded")).toBe("false");
  await openMobileNavWithKeyboard(page);
  expect(await button.getAttribute("aria-expanded")).toBe("true");
  await page.keyboard.press("Escape");
  expect(await button.getAttribute("aria-expanded")).toBe("false");
}

describe("default variant", () => {
  test("[HD-S01] The header is a banner with a named navigation landmark and list menus", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectLandmarksAndLists(page, "default");
  });

  test("[HD-S02] Each submenu button's expanded state matches its submenu", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectExpandedStateTracksEachSubmenu(page);
  });

  /**
   * Scenario: in the default header on desktop, find each element styled as
   * current with .usa-current: the current primary item.
   * Expected: each also carries aria-current of page, location or true, so a
   * screen reader is told which item is current.
   */
  test(
    "[HD-S03] The current section is exposed with aria-current",
    { tags: ["HD-CURRENT-STATE-MISSING"] },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await expectCurrentItemsExposed(page, "default");
    },
  );

  test("[HD-S04] The search icon names its button and menu icons stay decorative", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectSearchIconNamedAndChevronsDecorative(page);
  });

  test("[HD-S05] The mobile close button is named Close", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectCloseButtonNamed(page);
  });

  test("[HD-S06] Accessible names contain the visible text", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectNamesContainVisibleText(page);
  });

  test("[HD-S07] Link purpose comes from link text and its submenu button", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectLinkPurposeFromTextAndContext(page);
  });
});

describe("megamenu variant", () => {
  test("[HD-S01] The header is a banner with a named navigation landmark and list menus", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectLandmarksAndLists(page, "megamenu");
  });

  test("[HD-S02] Each submenu button's expanded state matches its submenu", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectExpandedStateTracksEachSubmenu(page);
  });

  /**
   * Scenario: in the megamenu header on desktop, find each element styled
   * as current with .usa-current: the current primary item.
   * Expected: each also carries aria-current of page, location or true, so a
   * screen reader is told which item is current.
   */
  test(
    "[HD-S03] The current section is exposed with aria-current",
    { tags: ["HD-CURRENT-STATE-MISSING"] },
    async ({ page, openHeader }) => {
      await openHeader("megamenu");
      await expectCurrentItemsExposed(page, "megamenu");
    },
  );

  test("[HD-S04] The search icon names its button and menu icons stay decorative", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectSearchIconNamedAndChevronsDecorative(page);
  });

  /**
   * Scenario: open the megamenu header's panel with the keyboard in the
   * 800px layout and inspect its close button, whose only content is an image.
   * Expected: the image's alt text is "Close", so the button's accessible name
   * is "Close".
   */
  test(
    "[HD-S05] The mobile close button is named Close",
    { tags: ["HD-CLOSE-NAME-MISSING"] },
    async ({ page, openHeader }) => {
      await openHeader("megamenu");
      await expectCloseButtonNamed(page);
    },
  );

  test("[HD-S06] Accessible names contain the visible text", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectNamesContainVisibleText(page);
  });

  test("[HD-S07] Link purpose comes from link text and its submenu button", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectLinkPurposeFromTextAndContext(page);
  });
});

describe("extended variant", () => {
  test("[HD-S01] The header is a banner with a named navigation landmark and list menus", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectLandmarksAndLists(page, "extended");
  });

  test("[HD-S02] Each submenu button's expanded state matches its submenu", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectExpandedStateTracksEachSubmenu(page);
  });

  /**
   * Scenario: in the extended header on desktop, find each element styled as
   * current with .usa-current: the current primary item and the current
   * secondary link.
   * Expected: each also carries aria-current of page, location or true, so a
   * screen reader is told which item is current.
   */
  test(
    "[HD-S03] The current section is exposed with aria-current",
    { tags: ["HD-CURRENT-STATE-MISSING"] },
    async ({ page, openHeader }) => {
      await openHeader("extended");
      await expectCurrentItemsExposed(page, "extended");
    },
  );

  test("[HD-S04] The search icon names its button and menu icons stay decorative", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectSearchIconNamedAndChevronsDecorative(page);
  });

  /**
   * Scenario: open the extended header's panel with the keyboard in the 800px
   * layout and inspect its close button, whose only content is an image.
   * Expected: the image's alt text is "Close", so the button's accessible name
   * is "Close".
   */
  test(
    "[HD-S05] The mobile close button is named Close",
    { tags: ["HD-CLOSE-NAME-MISSING"] },
    async ({ page, openHeader }) => {
      await openHeader("extended");
      await expectCloseButtonNamed(page);
    },
  );

  test("[HD-S06] Accessible names contain the visible text", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectNamesContainVisibleText(page);
  });

  test("[HD-S07] Link purpose comes from link text and its submenu button", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectLinkPurposeFromTextAndContext(page);
  });
});

describe("extended megamenu variant", () => {
  test("[HD-S01] The header is a banner with a named navigation landmark and list menus", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectLandmarksAndLists(page, "extended-megamenu");
  });

  test("[HD-S02] Each submenu button's expanded state matches its submenu", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectExpandedStateTracksEachSubmenu(page);
  });

  /**
   * Scenario: in the extended megamenu header on desktop, find each element
   * styled as current with .usa-current: the current primary item and the
   * current secondary link.
   * Expected: each also carries aria-current of page, location or true, so a
   * screen reader is told which item is current.
   */
  test(
    "[HD-S03] The current section is exposed with aria-current",
    { tags: ["HD-CURRENT-STATE-MISSING"] },
    async ({ page, openHeader }) => {
      await openHeader("extended-megamenu");
      await expectCurrentItemsExposed(page, "extended-megamenu");
    },
  );

  test("[HD-S04] The search icon names its button and menu icons stay decorative", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectSearchIconNamedAndChevronsDecorative(page);
  });

  /**
   * Scenario: open the extended megamenu header's panel with the keyboard in
   * the 800px layout and inspect its close button, whose only content is an
   * image.
   * Expected: the image's alt text is "Close", so the button's accessible name
   * is "Close".
   */
  test(
    "[HD-S05] The mobile close button is named Close",
    { tags: ["HD-CLOSE-NAME-MISSING"] },
    async ({ page, openHeader }) => {
      await openHeader("extended-megamenu");
      await expectCloseButtonNamed(page);
    },
  );

  test("[HD-S06] Accessible names contain the visible text", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectNamesContainVisibleText(page);
  });

  test("[HD-S07] Link purpose comes from link text and its submenu button", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectLinkPurposeFromTextAndContext(page);
  });
});

describe("default variant at 800px", () => {
  test("[HD-S08] The page behind the open panel is hidden from assistive technology", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "default");
    await expectBackgroundHiddenWhileOpen(page);
  });

  /**
   * Scenario: in the default header's 800px layout, read the menu button's
   * aria-controls and aria-expanded before opening the panel with the keyboard,
   * while it is open, and after Escape closes it.
   * Expected: aria-controls names the navigation panel, and aria-expanded reads
   * false, true, then false.
   */
  test(
    "[HD-S09] The menu button exposes whether the panel is open",
    { tags: ["HD-MENU-STATE-MISSING"] },
    async ({ page, openHeader }) => {
      await openMobileHeader(page, openHeader, "default");
      await expectMenuButtonExpandedState(page);
    },
  );
});

describe("megamenu variant at 800px", () => {
  test("[HD-S08] The page behind the open panel is hidden from assistive technology", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "megamenu");
    await expectBackgroundHiddenWhileOpen(page);
  });
});

describe("extended variant at 800px", () => {
  test("[HD-S08] The page behind the open panel is hidden from assistive technology", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "extended");
    await expectBackgroundHiddenWhileOpen(page);
  });
});

describe("extended megamenu variant at 800px", () => {
  test("[HD-S08] The page behind the open panel is hidden from assistive technology", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "extended-megamenu");
    await expectBackgroundHiddenWhileOpen(page);
  });
});
