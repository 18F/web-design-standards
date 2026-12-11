import { describe } from "vitest";
import { test, expect } from "#components/usa-banner/browser.mjs";
import {
  copy,
  example,
  expectGuidanceOpen,
  guidanceFor,
  lockIcon,
  lockName,
  lockSelector,
  toggle,
} from "#components/usa-banner/assertions.mjs";

/**
 * The languages the banner `section`'s parts resolve to, as a screen reader
 * picks its voice: each node's own lang attribute or its nearest ancestor's,
 * where a node directly in a shadow root takes its host's. The lock icon,
 * matched by `lockQuery`, is named by the desc its aria-labelledby names
 * or by its aria-label. Serialized into the browser: no references outside
 * the function.
 */
const bannerLanguages = (section, lockQuery) => {
  const resolve = (node) => {
    for (let at = node; at; at = at.parentElement ?? at.getRootNode().host)
      if (at.hasAttribute("lang")) return at.getAttribute("lang");
    return null;
  };
  const lock = section.querySelector(lockQuery);
  const labelledBy = lock.getAttribute("aria-labelledby");
  const nameSource = labelledBy
    ? lock.getRootNode().getElementById(labelledBy)
    : lock;
  return {
    region: resolve(section),
    button: resolve(section.querySelector(".usa-banner__button-text")),
    guidance: [...section.querySelectorAll(".usa-banner__guidance p")].map(
      resolve,
    ),
    lockName: labelledBy
      ? nameSource.textContent.trim()
      : lock.getAttribute("aria-label"),
    lockNameLanguage: resolve(nameSource),
  };
};

/** The languages the first banner's parts resolve to. */
const languagesOf = (page) =>
  example(page)
    .locator(".usa-banner")
    .first()
    .evaluate(bannerLanguages, lockSelector);

/**
 * Scenario: find the region the banner's section exposes.
 * Expected: exactly one region in the example carries the story's label, and
 * it is the banner.
 */
async function expectRegionNamedByLabel(page, label) {
  const region = example(page).getByRole("region", {
    name: label,
    exact: true,
  });
  expect(await region.count(), `Regions named "${label}"`).toBe(1);
  expect(
    await region.evaluate((element) => element.matches("section.usa-banner")),
    `The region named "${label}" must be the banner`,
  ).toBe(true);
}

/**
 * Scenario: find the button named by the story's action text.
 * Expected: exactly one button carries that name, and it is the banner's
 * button.
 */
async function expectButtonNamedByAction(page, action) {
  const named = page.getByRole("button", { name: action, exact: true });
  expect(await named.count(), `Buttons named "${action}"`).toBe(1);
  expect(
    await named.evaluate(
      (element, target) => element === target,
      await toggle(page).elementHandle(),
    ),
    `The button named "${action}" must be the banner's button`,
  ).toBe(true);
}

/**
 * Scenario: on load, compare the button's exposed expanded state with its
 * guidance's visibility.
 * Expected: the button is collapsed and its guidance is hidden.
 */
async function expectCollapsedOnLoad(page, action) {
  await expectGuidanceOpen(toggle(page), false);
  expect(
    await page
      .getByRole("button", { name: action, exact: true, expanded: false })
      .count(),
    `Collapsed "${action}" buttons`,
  ).toBe(1);
}

/**
 * Scenario: follow the button's aria-controls in the live document, or in
 * the shadow root the button is rendered in.
 * Expected: it names exactly one element, the guidance that follows the
 * button's header in the same banner.
 */
async function expectButtonControlsItsGuidance(page) {
  const reference = await toggle(page).evaluate((button) => {
    const id = button.getAttribute("aria-controls");
    const matches = button.getRootNode().querySelectorAll(`[id="${id}"]`);
    return {
      matches: matches.length,
      follows:
        button.closest(".usa-banner__header")?.nextElementSibling ===
        matches[0],
      guidance: matches[0]?.matches(".usa-banner__content") ?? false,
    };
  });
  expect(reference, "Guidance reference").toEqual({
    matches: 1,
    follows: true,
    guidance: true,
  });
}

/**
 * Scenario: click the button three times.
 * Expected: the clicks open, close and open the guidance, and the exposed
 * expanded state follows each change.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/
 */
async function expectStateFollowsClicks(page, action) {
  const button = toggle(page);
  for (const open of [true, false, true]) {
    await button.click();
    await expectGuidanceOpen(button, open);
    expect(
      await page
        .getByRole("button", { name: action, exact: true, expanded: open })
        .count(),
      `"${action}" buttons exposed as ${open ? "expanded" : "collapsed"}`,
    ).toBe(1);
  }
}

/**
 * Scenario: open the guidance and list the images the banner exposes.
 * Expected: the flag and the two guidance icons are hidden, and the one
 * image left is the lock, with a name.
 */
async function expectOnlyLockExposed(page) {
  const button = toggle(page);
  await button.click();
  await expectGuidanceOpen(button, true);
  expect(
    await example(page).getByRole("img").count(),
    "Images exposed in the banner",
  ).toBe(1);
  expect(
    await guidanceFor(button)
      .locator(lockSelector)
      .and(example(page).getByRole("img", { name: /\S/ }))
      .count(),
    "Named lock icons",
  ).toBe(1);
}

/**
 * Scenario: open the guidance and resolve the language of the lock icon's
 * name, the text of the desc its aria-labelledby names or its aria-label, as
 * a screen reader picks its voice.
 * Expected: the English name resolves to English; a translated name would
 * resolve to the banner's language.
 */
async function expectLockNameInItsLanguage(page) {
  const button = toggle(page);
  await button.click();
  await expectGuidanceOpen(button, true);
  const languages = await languagesOf(page);
  expect(
    languages.lockNameLanguage,
    `Language of the lock name "${languages.lockName}"`,
  ).toBe(languages.lockName === lockName ? "en" : languages.region);
}

/**
 * Scenario: resolve the language of the banner's region, its button text and
 * each guidance paragraph, as a screen reader picks its voice.
 * Expected: each resolves to the language its copy is written in, through
 * the web component's host when the banner renders in a shadow root.
 */
async function expectCopyInItsLanguage(page, variant) {
  const { region, button, guidance } = await languagesOf(page);
  const { language } = copy[variant];
  expect(
    { region, button, guidance },
    "Languages of the banner's copy",
  ).toEqual({
    region: language,
    button: language,
    guidance: [language, language],
  });
}

describe("default variant", () => {
  test("[BN-S01] The banner is a region named by its label", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectRegionNamedByLabel(page, copy["default"].label);
  });

  test("[BN-S02] The button is named by the action text it shows", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectButtonNamedByAction(page, copy["default"].action);
  });

  test("[BN-S03] The button is collapsed with its guidance hidden on load", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectCollapsedOnLoad(page, copy["default"].action);
  });

  test("[BN-S04] The button controls the guidance that follows its header", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectButtonControlsItsGuidance(page);
  });

  test("[BN-S05] The exposed expanded state follows each click", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectStateFollowsClicks(page, copy["default"].action);
  });

  test("[BN-S06] Decorative images are hidden and the lock icon is a named image", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectOnlyLockExposed(page);
  });

  test("[BN-S07] The lock icon's name resolves to the language it is written in", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectLockNameInItsLanguage(page);
  });

  test("[BN-S08] The banner's copy resolves to the language it is written in", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectCopyInItsLanguage(page, "default");
  });
});

describe("default-spanish variant", () => {
  test("[BN-S01] The banner is a region named by its label", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectRegionNamedByLabel(page, copy["default-spanish"].label);
  });

  test("[BN-S02] The button is named by the action text it shows", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectButtonNamedByAction(page, copy["default-spanish"].action);
  });

  test("[BN-S03] The button is collapsed with its guidance hidden on load", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectCollapsedOnLoad(page, copy["default-spanish"].action);
  });

  test("[BN-S04] The button controls the guidance that follows its header", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectButtonControlsItsGuidance(page);
  });

  test("[BN-S05] The exposed expanded state follows each click", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectStateFollowsClicks(page, copy["default-spanish"].action);
  });

  test("[BN-S06] Decorative images are hidden and the lock icon is a named image", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectOnlyLockExposed(page);
  });

  /**
   * Scenario: open the default-spanish story's guidance and resolve the
   * language of the lock icon's English name, "Locked padlock icon".
   * Expected: the name resolves to English, not to the Spanish page's
   * language.
   */
  test(
    "[BN-S07] The lock icon's name resolves to the language it is written in",
    { tags: ["BN-LOCK-NAME-LANGUAGE"] },
    async ({ page, openBanner }) => {
      await openBanner("default-spanish");
      await expectLockNameInItsLanguage(page);
    },
  );

  test("[BN-S08] The banner's copy resolves to the language it is written in", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectCopyInItsLanguage(page, "default-spanish");
  });
});

describe("mil variant", () => {
  test("[BN-S01] The banner is a region named by its label", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectRegionNamedByLabel(page, copy["mil"].label);
  });

  test("[BN-S02] The button is named by the action text it shows", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectButtonNamedByAction(page, copy["mil"].action);
  });

  test("[BN-S03] The button is collapsed with its guidance hidden on load", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectCollapsedOnLoad(page, copy["mil"].action);
  });

  test("[BN-S04] The button controls the guidance that follows its header", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectButtonControlsItsGuidance(page);
  });

  test("[BN-S05] The exposed expanded state follows each click", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectStateFollowsClicks(page, copy["mil"].action);
  });

  test("[BN-S06] Decorative images are hidden and the lock icon is a named image", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectOnlyLockExposed(page);
  });

  test("[BN-S07] The lock icon's name resolves to the language it is written in", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectLockNameInItsLanguage(page);
  });

  test("[BN-S08] The banner's copy resolves to the language it is written in", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectCopyInItsLanguage(page, "mil");
  });
});

describe("mil-spanish variant", () => {
  test("[BN-S01] The banner is a region named by its label", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectRegionNamedByLabel(page, copy["mil-spanish"].label);
  });

  test("[BN-S02] The button is named by the action text it shows", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectButtonNamedByAction(page, copy["mil-spanish"].action);
  });

  test("[BN-S03] The button is collapsed with its guidance hidden on load", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectCollapsedOnLoad(page, copy["mil-spanish"].action);
  });

  test("[BN-S04] The button controls the guidance that follows its header", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectButtonControlsItsGuidance(page);
  });

  test("[BN-S05] The exposed expanded state follows each click", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectStateFollowsClicks(page, copy["mil-spanish"].action);
  });

  test("[BN-S06] Decorative images are hidden and the lock icon is a named image", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectOnlyLockExposed(page);
  });

  /**
   * Scenario: open the mil-spanish story's guidance and resolve the
   * language of the lock icon's English name, "Locked padlock icon".
   * Expected: the name resolves to English, not to the Spanish page's
   * language.
   */
  test(
    "[BN-S07] The lock icon's name resolves to the language it is written in",
    { tags: ["BN-LOCK-NAME-LANGUAGE"] },
    async ({ page, openBanner }) => {
      await openBanner("mil-spanish");
      await expectLockNameInItsLanguage(page);
    },
  );

  test("[BN-S08] The banner's copy resolves to the language it is written in", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectCopyInItsLanguage(page, "mil-spanish");
  });
});

describe("consumer web component example", () => {
  test("[BN-S01] The banner is a region named by its label", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectRegionNamedByLabel(page, copy["web-component"].label);
  });

  test("[BN-S02] The button is named by the action text it shows", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectButtonNamedByAction(page, copy["web-component"].action);
  });

  test("[BN-S03] The button is collapsed with its guidance hidden on load", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectCollapsedOnLoad(page, copy["web-component"].action);
  });

  /**
   * Scenario: follow the aria-controls of the web component's button in its
   * shadow root.
   * Expected: it names the guidance that follows the button's header.
   */
  test(
    "[BN-S04] The button controls the guidance that follows its header",
    { tags: ["BN-WEB-COMPONENT-RELATION-MISSING"] },
    async ({ page, openBanner }) => {
      await openBanner("web-component");
      await expectButtonControlsItsGuidance(page);
    },
  );

  test("[BN-S05] The exposed expanded state follows each click", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectStateFollowsClicks(page, copy["web-component"].action);
  });

  test("[BN-S06] Decorative images are hidden and the lock icon is a named image", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectOnlyLockExposed(page);
  });

  test("[BN-S07] The lock icon's name resolves to the language it is written in", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectLockNameInItsLanguage(page);
  });

  test("[BN-S08] The banner's copy resolves to the language it is written in", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectCopyInItsLanguage(page, "web-component");
  });
});

describe("consumer Spanish web component example", () => {
  test("[BN-S01] The banner is a region named by its label", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-spanish");
    await expectRegionNamedByLabel(page, copy["web-component-spanish"].label);
  });

  test("[BN-S02] The button is named by the action text it shows", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-spanish");
    await expectButtonNamedByAction(page, copy["web-component-spanish"].action);
  });

  test("[BN-S03] The button is collapsed with its guidance hidden on load", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-spanish");
    await expectCollapsedOnLoad(page, copy["web-component-spanish"].action);
  });

  /**
   * Scenario: follow the aria-controls of the Spanish web component's
   * button in its shadow root.
   * Expected: it names the guidance that follows the button's header.
   */
  test(
    "[BN-S04] The button controls the guidance that follows its header",
    { tags: ["BN-WEB-COMPONENT-RELATION-MISSING"] },
    async ({ page, openBanner }) => {
      await openBanner("web-component-spanish");
      await expectButtonControlsItsGuidance(page);
    },
  );

  test("[BN-S05] The exposed expanded state follows each click", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-spanish");
    await expectStateFollowsClicks(page, copy["web-component-spanish"].action);
  });

  test("[BN-S06] Decorative images are hidden and the lock icon is a named image", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-spanish");
    await expectOnlyLockExposed(page);
  });

  /**
   * Scenario: open the Spanish web component's guidance and resolve the
   * language of the lock icon's English name, "Locked padlock icon".
   * Expected: the name resolves to English, not to the element's Spanish.
   */
  test(
    "[BN-S07] The lock icon's name resolves to the language it is written in",
    { tags: ["BN-LOCK-NAME-LANGUAGE"] },
    async ({ page, openBanner }) => {
      await openBanner("web-component-spanish");
      await expectLockNameInItsLanguage(page);
    },
  );

  test("[BN-S08] The banner's copy resolves to the language it is written in", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-spanish");
    await expectCopyInItsLanguage(page, "web-component-spanish");
  });
});

describe("consumer mil web component example", () => {
  test("[BN-S01] The banner is a region named by its label", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-mil");
    await expectRegionNamedByLabel(page, copy["web-component-mil"].label);
  });

  test("[BN-S02] The button is named by the action text it shows", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-mil");
    await expectButtonNamedByAction(page, copy["web-component-mil"].action);
  });

  test("[BN-S03] The button is collapsed with its guidance hidden on load", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-mil");
    await expectCollapsedOnLoad(page, copy["web-component-mil"].action);
  });

  /**
   * Scenario: follow the aria-controls of the .mil web component's button
   * in its shadow root.
   * Expected: it names the guidance that follows the button's header.
   */
  test(
    "[BN-S04] The button controls the guidance that follows its header",
    { tags: ["BN-WEB-COMPONENT-RELATION-MISSING"] },
    async ({ page, openBanner }) => {
      await openBanner("web-component-mil");
      await expectButtonControlsItsGuidance(page);
    },
  );

  test("[BN-S05] The exposed expanded state follows each click", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-mil");
    await expectStateFollowsClicks(page, copy["web-component-mil"].action);
  });

  test("[BN-S06] Decorative images are hidden and the lock icon is a named image", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-mil");
    await expectOnlyLockExposed(page);
  });

  test("[BN-S07] The lock icon's name resolves to the language it is written in", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-mil");
    await expectLockNameInItsLanguage(page);
  });

  test("[BN-S08] The banner's copy resolves to the language it is written in", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-mil");
    await expectCopyInItsLanguage(page, "web-component-mil");
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the default story's section loses its aria-label.
   * Expected: the region check finds no region named by the label.
   */
  test(
    "[BN-S01] A banner without its label fails the region check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await example(page)
        .locator(".usa-banner")
        .evaluate((section) => section.removeAttribute("aria-label"));
      await expect(
        expectRegionNamedByLabel(page, copy.default.label),
      ).rejects.toThrow(/Regions named "Official website/);
    },
  );

  /**
   * Scenario: the default story's button gets aria-label "Open".
   * Expected: the name check finds no button named by the action text.
   */
  test(
    "[BN-S02] A button named apart from its action text fails the name check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await toggle(page).evaluate((button) =>
        button.setAttribute("aria-label", "Open"),
      );
      await expect(
        expectButtonNamedByAction(page, copy.default.action),
      ).rejects.toThrow(/Buttons named "Here’s how you know"/);
    },
  );

  /**
   * Scenario: the default story's guidance loses its hidden attribute while
   * the button stays collapsed.
   * Expected: the state check rejects shown guidance behind a collapsed
   * button.
   */
  test(
    "[BN-S03] Shown guidance behind a collapsed button fails the state check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await guidanceFor(toggle(page)).evaluate((guidance) =>
        guidance.removeAttribute("hidden"),
      );
      await expect(
        expectCollapsedOnLoad(page, copy.default.action),
      ).rejects.toThrow(/Banner guidance state/);
    },
  );

  /**
   * Scenario: the default story's button names the page's main element in
   * aria-controls.
   * Expected: the reference check rejects the element that is not the
   * guidance.
   */
  test(
    "[BN-S04] A button that controls another element fails the reference check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await toggle(page).evaluate((button) =>
        button.setAttribute("aria-controls", "main-content"),
      );
      await expect(expectButtonControlsItsGuidance(page)).rejects.toThrow(
        /Guidance reference/,
      );
    },
  );

  /**
   * Scenario: a click listener on the default story's button stops each
   * click before the banner's handler sees it.
   * Expected: the state check rejects the guidance that stays closed.
   */
  test(
    "[BN-S05] A button whose clicks change nothing fails the state check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await toggle(page).evaluate((button) =>
        button.addEventListener("click", (event) => event.stopPropagation()),
      );
      await expect(
        expectStateFollowsClicks(page, copy.default.action),
      ).rejects.toThrow(/Banner guidance state/);
    },
  );

  /**
   * Scenario: the default story's flag shows to assistive technology with
   * alt text "U.S. flag".
   * Expected: the image check rejects the second exposed image.
   */
  test(
    "[BN-S06] An exposed flag fails the image check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await example(page)
        .locator(".usa-banner__header-flag")
        .evaluate((flag) => {
          flag.removeAttribute("aria-hidden");
          flag.setAttribute("alt", "U.S. flag");
        });
      await expect(expectOnlyLockExposed(page)).rejects.toThrow(
        /Images exposed in the banner/,
      );
    },
  );

  /**
   * Scenario: the default story's lock icon is marked as Spanish.
   * Expected: the language check rejects the English name that resolves to
   * Spanish.
   */
  test(
    "[BN-S07] An English lock name marked as Spanish fails the language check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await lockIcon(page).evaluate((svg) => svg.setAttribute("lang", "es"));
      await expect(expectLockNameInItsLanguage(page)).rejects.toThrow(
        /Language of the lock name "Locked padlock icon"/,
      );
    },
  );

  /**
   * Scenario: the Spanish web component's banner section, inside its shadow
   * root, is marked as English.
   * Expected: the copy language check rejects the Spanish copy that resolves
   * to English.
   */
  test(
    "[BN-S08] A Spanish web component marked as English fails the copy language check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("web-component-spanish");
      await example(page)
        .locator(".usa-banner")
        .evaluate((section) => section.setAttribute("lang", "en"));
      await expect(
        expectCopyInItsLanguage(page, "web-component-spanish"),
      ).rejects.toThrow(/Languages of the banner's copy/);
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: the default-spanish story's lock icon is marked as English.
   * Expected: the language check accepts the corrected markup, so its
   * failure on the shipped markup is the markup's.
   */
  test(
    "[BN-S07] An English lock name marked as English passes the language check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default-spanish");
      await lockIcon(page).evaluate((svg) => svg.setAttribute("lang", "en"));
      await expectLockNameInItsLanguage(page);
    },
  );
});
