import { describe } from "vitest";
import { test, expect } from "#components/usa-footer/browser.mjs";
import { expectEachTextContrast, expectTextContrast } from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import {
  resizeFooter,
  signupField,
  tabStops,
  textBlocks,
} from "#components/usa-footer/footer.mjs";
import {
  expectFocusPaintedOnEveryControl,
  expectFocusRingContrastOn,
} from "#components/usa-footer/assertions.mjs";
import {
  expectChevronsShowState,
  expectFieldBorderContrast,
  expectSocialIconsContrast,
} from "#components/usa-footer/paint.mjs";

const textLinks = ".usa-footer a:not(.usa-social-link)";
// A primary-dark (#1a4480) ring on every footer control, as USWDS could
// paint it on light gray.
const darkBlueRings =
  ".usa-footer :is(a, button, input):focus { outline-color: rgb(26, 68, 128) !important; }";

/**
 * Scenario: with an address typed into any sign-up field, at 1280px and at
 * 320px, measure every shown text block, then hover each text link at 1280px.
 * Expected: text has at least 4.5:1 contrast with its background, or 3:1 for
 * large headings, idle and hovered.
 */
async function expectFooterTextContrast(page) {
  if (await page.locator(signupField).count())
    await page.locator(signupField).fill("name@example.com");
  const text = page.locator(`${textBlocks}, ${signupField}`);
  for (const viewport of [narrowViewport, desktopContext.viewport]) {
    await resizeFooter(page, viewport);
    await expectEachTextContrast(text, {
      largeText: true,
      state: `${viewport.width}px`,
      minimumCount: 8,
    });
  }
  for (const link of await page.locator(textLinks).all()) {
    await link.hover();
    await expectTextContrast(link, { state: "hovered" });
  }
  await page.mouse.move(0, 0);
}

/**
 * Scenario: read the text decoration of every text link.
 * Expected: each is underlined, so links do not rely on color to stand out
 * from the headings and text around them.
 */
async function expectTextLinksUnderlined(page) {
  const links = await page.locator(textLinks).all();
  expect(links.length, "Text links").toBeGreaterThanOrEqual(7);
  for (const [index, link] of links.entries())
    expect(
      await link.evaluate(
        (element) => getComputedStyle(element).textDecorationLine,
      ),
      `Text decoration of footer text link ${index + 1}`,
    ).toContain("underline");
}

/**
 * Scenario: with forced colors emulated, Tab through every control at the
 * test's viewport, and with `collapsed` through the 320px big footer, opening
 * each section, comparing screenshots before and after each Tab. `kinds`
 * limits the check to the controls of those kinds.
 * Expected: forced colors apply and each checked control paints its focus
 * ring on all four sides.
 */
async function expectForcedColorsFocusPainted(page, variant, options) {
  await expectForcedColorsApplied(page);
  await expectFocusPaintedOnEveryControl(page, variant, options);
}

/**
 * Scenario: with forced colors emulated, remove each social icon comparing
 * the pixels, read the sign-up field's border, and at 320px remove each
 * section chevron closed and open.
 * Expected: forced colors apply, each icon and the border contrast at least
 * 3:1 with what they sit on, and each chevron with its button, pointing
 * right closed and down open.
 */
async function expectForcedColorsGraphicsVisible(page) {
  await expectForcedColorsApplied(page);
  await expectSocialIconsContrast(page);
  await expectFieldBorderContrast(page);
  await resizeFooter(page, narrowViewport);
  await expectChevronsShowState(page);
}

describe("default variant", () => {
  test("[FT-V01] Keyboard focus paints a ring on every control", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await expectFocusPaintedOnEveryControl(page, "default");
  });

  /**
   * Scenario: at 320px, Tab through the footer comparing screenshots before
   * and after each Tab onto a navigation link.
   * Expected: each navigation link paints its focus ring color on all four
   * sides.
   */
  test(
    "[FT-V01-mobile] Keyboard focus paints a ring on each navigation link at 320px",
    { tags: ["FT-PRIMARY-LINK-FOCUS-CLIPPED"] },
    async ({ page, openFooter }) => {
      await page.setViewportSize(narrowViewport);
      await openFooter("default");
      await expectFocusPaintedOnEveryControl(page, "default", {
        kinds: ["primary"],
      });
    },
  );

  test("[FT-V01-mobile] Keyboard focus paints a ring on the return, social and contact links at 320px", async ({
    page,
    openFooter,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openFooter("default");
    await expectFocusPaintedOnEveryControl(page, "default", {
      kinds: ["return", "social", "contact"],
    });
  });

  test("[FT-V02] The return link's focus ring has at least 3:1 contrast", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await expectFocusRingContrastOn(page, "default", ["return"]);
  });

  /**
   * Scenario: Tab through the footer, sampling the pixels just inside and
   * just outside the focus ring of each navigation and contact link.
   * Expected: each ring contrasts at least 3:1 with both.
   */
  test(
    "[FT-V02] Navigation and contact link focus rings have at least 3:1 contrast",
    { tags: ["FT-FOCUS-CONTRAST"] },
    async ({ page, openFooter }) => {
      await openFooter("default");
      await expectFocusRingContrastOn(page, "default", ["primary", "contact"]);
    },
  );

  /**
   * Scenario: Tab through the footer, sampling the pixels just inside and
   * just outside the focus ring of each social link.
   * Expected: each ring contrasts at least 3:1 with both.
   */
  test(
    "[FT-V02] Social link focus rings have at least 3:1 contrast",
    { tags: ["FT-SOCIAL-LINK-FOCUS-CONTRAST"] },
    async ({ page, openFooter }) => {
      await openFooter("default");
      await expectFocusRingContrastOn(page, "default", ["social"]);
    },
  );

  test("[FT-V03] Text has at least 4.5:1 contrast at 1280px and 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await expectFooterTextContrast(page);
  });

  test("[FT-V04] Text links are underlined", async ({ page, openFooter }) => {
    await openFooter("default");
    await expectTextLinksUnderlined(page);
  });

  test("[FT-V06] Social icons have at least 3:1 contrast", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await expectSocialIconsContrast(page);
  });

  /**
   * Scenario: with forced colors emulated, Tab through every control at
   * 1280px comparing screenshots before and after each Tab.
   * Expected: forced colors apply and each control paints its focus ring on
   * all four sides.
   */
  test(
    "[FT-V07] Forced colors keep a focus ring on every control",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openFooter }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openFooter("default");
      await expectForcedColorsFocusPainted(page, "default");
    },
  );

  /**
   * Scenario: with forced colors emulated at 320px, Tab through the footer
   * comparing screenshots before and after each Tab onto a navigation link.
   * Expected: forced colors apply and each navigation link paints its focus
   * ring on all four sides.
   */
  test(
    "[FT-V07] Forced colors keep a focus ring on each navigation link at 320px",
    { tags: ["FT-PRIMARY-LINK-FOCUS-CLIPPED", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openFooter }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await page.setViewportSize(narrowViewport);
      await openFooter("default");
      await expectForcedColorsFocusPainted(page, "default", {
        kinds: ["primary"],
      });
    },
  );

  /**
   * Scenario: with forced colors emulated at 320px, Tab through the footer
   * comparing screenshots before and after each Tab onto the return, social
   * and contact links.
   * Expected: forced colors apply and each of those links paints its focus
   * ring on all four sides.
   */
  test(
    "[FT-V07] Forced colors keep a focus ring on the return, social and contact links at 320px",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openFooter }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await page.setViewportSize(narrowViewport);
      await openFooter("default");
      await expectForcedColorsFocusPainted(page, "default", {
        kinds: ["return", "social", "contact"],
      });
    },
  );

  /**
   * Scenario: with forced colors emulated, remove each social icon comparing
   * the pixels.
   * Expected: forced colors apply and each icon contrasts at least 3:1 with
   * the link it sits on.
   */
  test(
    "[FT-V08] Forced colors keep social icons visible",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openFooter }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openFooter("default");
      await expectForcedColorsApplied(page);
      await expectSocialIconsContrast(page);
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab through the footer sampling
   * the pixels just inside and just outside each social link's focus ring.
   * Expected: forced colors apply and each ring contrasts at least 3:1 with
   * both.
   */
  test(
    "[FT-V09] Forced colors keep social link focus rings at 3:1 contrast",
    { tags: ["FT-SOCIAL-LINK-FOCUS-CONTRAST", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openFooter }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openFooter("default");
      await expectForcedColorsApplied(page);
      await expectFocusRingContrastOn(page, "default", ["social"]);
    },
  );
});

describe("big variant", () => {
  test("[FT-V01] Keyboard focus paints a ring on every control", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectFocusPaintedOnEveryControl(page, "big");
  });

  test("[FT-V01-mobile] Keyboard focus paints a ring on every control at 320px", async ({
    page,
    openFooter,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openFooter("big");
    await expectFocusPaintedOnEveryControl(page, "big", { collapsed: true });
  });

  test("[FT-V02] The return link's focus ring has at least 3:1 contrast", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectFocusRingContrastOn(page, "big", ["return"]);
  });

  /**
   * Scenario: Tab through the footer, sampling the pixels just inside and
   * just outside the focus ring of each navigation and contact link.
   * Expected: each ring contrasts at least 3:1 with both.
   */
  test(
    "[FT-V02] Navigation and contact link focus rings have at least 3:1 contrast",
    { tags: ["FT-FOCUS-CONTRAST"] },
    async ({ page, openFooter }) => {
      await openFooter("big");
      await expectFocusRingContrastOn(page, "big", ["secondary", "contact"]);
    },
  );

  /**
   * Scenario: Tab onto the sign-up field and button, sampling the pixels
   * just inside and just outside each focus ring.
   * Expected: each ring contrasts at least 3:1 with both.
   */
  test(
    "[FT-V02] Sign-up field and button focus rings have at least 3:1 contrast",
    { tags: ["FT-FOCUS-CONTRAST"] },
    async ({ page, openFooter }) => {
      await openFooter("big");
      await expectFocusRingContrastOn(page, "big", ["field", "submit"]);
    },
  );

  /**
   * Scenario: Tab through the footer, sampling the pixels just inside and
   * just outside the focus ring of each social link.
   * Expected: each ring contrasts at least 3:1 with both.
   */
  test(
    "[FT-V02] Social link focus rings have at least 3:1 contrast",
    { tags: ["FT-SOCIAL-LINK-FOCUS-CONTRAST"] },
    async ({ page, openFooter }) => {
      await openFooter("big");
      await expectFocusRingContrastOn(page, "big", ["social"]);
    },
  );

  /**
   * Scenario: at 320px, Tab onto each section button, sampling the pixels
   * just inside and just outside its focus ring.
   * Expected: each ring contrasts at least 3:1 with both.
   */
  test(
    "[FT-V02-mobile] Section button focus rings have at least 3:1 contrast at 320px",
    { tags: ["FT-FOCUS-CONTRAST"] },
    async ({ page, openFooter }) => {
      await page.setViewportSize(narrowViewport);
      await openFooter("big");
      await expectFocusRingContrastOn(page, "big", ["topic"], {
        collapsed: true,
      });
    },
  );

  test("[FT-V03] Text has at least 4.5:1 contrast at 1280px and 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectFooterTextContrast(page);
  });

  test("[FT-V04] Text links are underlined", async ({ page, openFooter }) => {
    await openFooter("big");
    await expectTextLinksUnderlined(page);
  });

  test("[FT-V05] Section chevrons have at least 3:1 contrast and turn when opened", async ({
    page,
    openFooter,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openFooter("big");
    await expectChevronsShowState(page);
  });

  test("[FT-V06] Social icons and the sign-up field border have at least 3:1 contrast", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectSocialIconsContrast(page);
    await expectFieldBorderContrast(page);
  });

  /**
   * Scenario: with forced colors emulated, Tab through every control at
   * 1280px comparing screenshots before and after each Tab.
   * Expected: forced colors apply and each control paints its focus ring on
   * all four sides.
   */
  test(
    "[FT-V07] Forced colors keep a focus ring on every control",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openFooter }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openFooter("big");
      await expectForcedColorsFocusPainted(page, "big");
    },
  );

  /**
   * Scenario: with forced colors emulated at 320px, Tab through every
   * control, opening each section, comparing screenshots before and after
   * each Tab.
   * Expected: forced colors apply and each control, section buttons
   * included, paints its focus ring on all four sides.
   */
  test(
    "[FT-V07] Forced colors keep a focus ring on every control at 320px",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openFooter }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await page.setViewportSize(narrowViewport);
      await openFooter("big");
      await expectForcedColorsFocusPainted(page, "big", { collapsed: true });
    },
  );

  /**
   * Scenario: with forced colors emulated, remove each social icon, read the
   * sign-up field's border, and at 320px remove each section chevron closed
   * and open.
   * Expected: forced colors apply, each graphic contrasts at least 3:1 with
   * what it sits on and each chevron points right closed and down open.
   */
  test(
    "[FT-V08] Forced colors keep social icons, section chevrons and the field border visible",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openFooter }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openFooter("big");
      await expectForcedColorsGraphicsVisible(page);
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab through the footer sampling
   * the pixels just inside and just outside each social link's focus ring.
   * Expected: forced colors apply and each ring contrasts at least 3:1 with
   * both.
   */
  test(
    "[FT-V09] Forced colors keep social link focus rings at 3:1 contrast",
    { tags: ["FT-SOCIAL-LINK-FOCUS-CONTRAST", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openFooter }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openFooter("big");
      await expectForcedColorsApplied(page);
      await expectFocusRingContrastOn(page, "big", ["social"]);
    },
  );
});

describe("slim variant", () => {
  test("[FT-V01] Keyboard focus paints a ring on every control", async ({
    page,
    openFooter,
  }) => {
    await openFooter("slim");
    await expectFocusPaintedOnEveryControl(page, "slim");
  });

  /**
   * Scenario: at 320px, Tab through the footer comparing screenshots before
   * and after each Tab onto a navigation link.
   * Expected: each navigation link paints its focus ring color on all four
   * sides.
   */
  test(
    "[FT-V01-mobile] Keyboard focus paints a ring on each navigation link at 320px",
    { tags: ["FT-PRIMARY-LINK-FOCUS-CLIPPED"] },
    async ({ page, openFooter }) => {
      await page.setViewportSize(narrowViewport);
      await openFooter("slim");
      await expectFocusPaintedOnEveryControl(page, "slim", {
        kinds: ["primary"],
      });
    },
  );

  test("[FT-V01-mobile] Keyboard focus paints a ring on the return and contact links at 320px", async ({
    page,
    openFooter,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openFooter("slim");
    await expectFocusPaintedOnEveryControl(page, "slim", {
      kinds: ["return", "contact"],
    });
  });

  test("[FT-V02] The return link's focus ring has at least 3:1 contrast", async ({
    page,
    openFooter,
  }) => {
    await openFooter("slim");
    await expectFocusRingContrastOn(page, "slim", ["return"]);
  });

  /**
   * Scenario: Tab through the footer, sampling the pixels just inside and
   * just outside the focus ring of each navigation and contact link.
   * Expected: each ring contrasts at least 3:1 with both.
   */
  test(
    "[FT-V02] Navigation and contact link focus rings have at least 3:1 contrast",
    { tags: ["FT-FOCUS-CONTRAST"] },
    async ({ page, openFooter }) => {
      await openFooter("slim");
      await expectFocusRingContrastOn(page, "slim", ["primary", "contact"]);
    },
  );

  test("[FT-V03] Text has at least 4.5:1 contrast at 1280px and 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("slim");
    await expectFooterTextContrast(page);
  });

  test("[FT-V04] Text links are underlined", async ({ page, openFooter }) => {
    await openFooter("slim");
    await expectTextLinksUnderlined(page);
  });

  /**
   * Scenario: with forced colors emulated, Tab through every control at
   * 1280px comparing screenshots before and after each Tab.
   * Expected: forced colors apply and each control paints its focus ring on
   * all four sides.
   */
  test(
    "[FT-V07] Forced colors keep a focus ring on every control",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openFooter }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openFooter("slim");
      await expectForcedColorsFocusPainted(page, "slim");
    },
  );

  /**
   * Scenario: with forced colors emulated at 320px, Tab through the footer
   * comparing screenshots before and after each Tab onto a navigation link.
   * Expected: forced colors apply and each navigation link paints its focus
   * ring on all four sides.
   */
  test(
    "[FT-V07] Forced colors keep a focus ring on each navigation link at 320px",
    { tags: ["FT-PRIMARY-LINK-FOCUS-CLIPPED", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openFooter }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await page.setViewportSize(narrowViewport);
      await openFooter("slim");
      await expectForcedColorsFocusPainted(page, "slim", {
        kinds: ["primary"],
      });
    },
  );

  /**
   * Scenario: with forced colors emulated at 320px, Tab through the footer
   * comparing screenshots before and after each Tab onto the return and
   * contact links.
   * Expected: forced colors apply and each of those links paints its focus
   * ring on all four sides.
   */
  test(
    "[FT-V07] Forced colors keep a focus ring on the return and contact links at 320px",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openFooter }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await page.setViewportSize(narrowViewport);
      await openFooter("slim");
      await expectForcedColorsFocusPainted(page, "slim", {
        kinds: ["return", "contact"],
      });
    },
  );
});

/**
 * Negative controls break one detail of a story and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: remove the focus ring from the contact links, then run the
   * focus paint check on the default footer.
   * Expected: the check rejects the phone link's missing ring.
   */
  test("[FT-V01] A contact link without a focus ring fails the focus paint check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await page.addStyleTag({
      content:
        ".usa-footer__contact-info a:focus { outline: none !important; }",
    });
    await expect(
      expectFocusPaintedOnEveryControl(page, "default"),
    ).rejects.toThrow(/Outline style on a "<\(800\) 555-GOVT>"/);
  });

  /**
   * Scenario: make the focus ring of the long link that wraps onto four lines
   * transparent, then run the focus paint check on the big footer.
   * Expected: the check rejects the wrapped link's ring, which no longer
   * differs from the footer around it.
   */
  test("[FT-V01] A wrapped link with a transparent focus ring fails the focus paint check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await page.addStyleTag({
      content:
        ".usa-footer__nav .grid-row > :first-child .usa-footer__secondary-link:nth-child(3) a:focus { outline-color: transparent !important; }",
    });
    await expect(expectFocusPaintedOnEveryControl(page, "big")).rejects.toThrow(
      "Focus ring must differ from its surroundings",
    );
  });

  /**
   * Scenario: at 320px, remove the focus ring from the section buttons, then
   * run the focus paint check on the collapsed big footer.
   * Expected: the check rejects the first section button's missing ring.
   */
  test("[FT-V01-mobile] A section button without a focus ring fails the focus paint check", async ({
    page,
    openFooter,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openFooter("big");
    await page.addStyleTag({
      content:
        ".usa-footer__primary-link--button:focus { outline: none !important; }",
    });
    await expect(
      expectFocusPaintedOnEveryControl(page, "big", { collapsed: true }),
    ).rejects.toThrow(/Outline style on button "<Topic>"/);
  });

  /**
   * Scenario: color the return link's focus ring the footer's own light
   * gray, then run the ring contrast check.
   * Expected: the check rejects the ring's contrast with the color around it.
   */
  test("[FT-V02] A pale return link focus ring fails the ring contrast check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await page.addStyleTag({
      content:
        ".usa-footer__return-to-top a:focus { outline-color: rgb(220, 222, 224) !important; }",
    });
    await expect(
      expectFocusRingContrastOn(page, "default", ["return"]),
    ).rejects.toThrow(/Focus ring contrast with the color/);
  });

  /**
   * Scenario: at 320px, color every section button's focus ring dark blue
   * (#1a4480), which passes, and then the first one's the footer's own light
   * gray, then run the ring contrast check on the section buttons.
   * Expected: the check rejects the first section button's ring.
   */
  test("[FT-V02-mobile] A pale section button focus ring fails the ring contrast check", async ({
    page,
    openFooter,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openFooter("big");
    await page.addStyleTag({
      content: `${darkBlueRings} .usa-footer__nav .grid-row > :first-child .usa-footer__primary-link--button:focus { outline-color: rgb(220, 222, 224) !important; }`,
    });
    await expect(
      expectFocusRingContrastOn(page, "big", ["topic"], { collapsed: true }),
    ).rejects.toThrow(
      /Focus ring contrast with the color (inside|outside) button "<Topic>": rgb\(220,222,224\)/,
    );
  });

  /**
   * Scenario: color the contact links light gray on the gray footer, then
   * run the text contrast check.
   * Expected: the check rejects the phone link's text below 4.5:1.
   */
  test("[FT-V03] Pale contact link text fails the text contrast check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await page.addStyleTag({
      content:
        ".usa-footer__contact-info a { color: rgb(169, 174, 177) !important; }",
    });
    await expect(expectFooterTextContrast(page)).rejects.toThrow(
      /"<\(800\) 555-GOVT>" \(320px.*must contrast at least 4\.5:1/,
    );
  });

  /**
   * Scenario: remove the underline from the contact links, then run the
   * underline check.
   * Expected: the check rejects the phone link, the first without one.
   */
  test("[FT-V04] A contact link without an underline fails the underline check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("slim");
    await page.addStyleTag({
      content:
        ".usa-footer__contact-info a { text-decoration: none !important; }",
    });
    await expect(expectTextLinksUnderlined(page)).rejects.toThrow(
      "Text decoration of footer text link 6",
    );
  });

  /**
   * Scenario: at 320px, give the open section button the closed button's
   * right-pointing chevron, then run the chevron check.
   * Expected: the check rejects the open button's chevron direction.
   */
  test("[FT-V05] An open section button with the closed chevron fails the chevron check", async ({
    page,
    openFooter,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openFooter("big");
    await page.addStyleTag({
      content:
        '.usa-footer__primary-link--button::before { -webkit-mask-image: url("/img/usa-icons/navigate_next.svg") !important; mask-image: url("/img/usa-icons/navigate_next.svg") !important; }',
    });
    await expect(expectChevronsShowState(page)).rejects.toThrow(
      "Direction of the chevron on an open section button",
    );
  });

  /**
   * Scenario: at 320px, paint the section chevrons light gray on the gray
   * footer, then run the chevron check.
   * Expected: the check rejects the closed chevron's contrast.
   */
  test("[FT-V05] A pale section chevron fails the chevron check", async ({
    page,
    openFooter,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openFooter("big");
    await page.addStyleTag({
      content:
        ".usa-footer__primary-link--button::before { background-color: rgb(210, 212, 214) !important; }",
    });
    await expect(expectChevronsShowState(page)).rejects.toThrow(
      /Chevron on a closed section button contrast/,
    );
  });

  /**
   * Scenario: fade the social icons to a tenth of their opacity, then run
   * the icon contrast check.
   * Expected: the check rejects the first icon's contrast.
   */
  test("[FT-V06] A faded social icon fails the icon contrast check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await page.addStyleTag({
      content: ".usa-social-link__icon { opacity: 0.1 !important; }",
    });
    await expect(expectSocialIconsContrast(page)).rejects.toThrow(
      /Icon in social link 1 contrast/,
    );
  });

  /**
   * Scenario: color the sign-up field's border the footer's light gray, then
   * run the border contrast check.
   * Expected: the check rejects the border's contrast.
   */
  test("[FT-V06] A pale sign-up field border fails the border contrast check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await page.addStyleTag({
      content:
        ".usa-sign-up input { border-color: rgb(220, 222, 224) !important; }",
    });
    await expect(expectFieldBorderContrast(page)).rejects.toThrow(
      /"email" border rgb\(220, 222, 224\) must contrast at least 3:1/,
    );
  });

  /**
   * Scenario: with forced colors emulated, remove the focus ring from the
   * social links, then run the forced-colors focus check.
   * Expected: the check rejects the first social link's missing ring.
   */
  test(
    "[FT-V07] A social link without a focus ring fails the forced-colors focus check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openFooter }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openFooter("default");
      await page.addStyleTag({
        content: ".usa-social-link:focus { outline: none !important; }",
      });
      await expect(
        expectForcedColorsFocusPainted(page, "default"),
      ).rejects.toThrow(/Outline style on a ""/);
    },
  );

  /**
   * Scenario: with forced colors emulated, hide the social icons, then run
   * the forced-colors graphics check.
   * Expected: the check rejects the first icon, which paints nothing.
   */
  test(
    "[FT-V08] A hidden social icon fails the forced-colors graphics check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openFooter }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openFooter("big");
      await page.addStyleTag({
        content: ".usa-social-link__icon { opacity: 0 !important; }",
      });
      await expect(expectForcedColorsGraphicsVisible(page)).rejects.toThrow(
        "Icon in social link 1 must be painted",
      );
    },
  );
});

/**
 * Positive controls repair one paint detail the way USWDS could and prove
 * the check then accepts it, so a failing check measures the defect.
 * Scenario: a story with the repaired detail.
 * Expected: the check passes.
 */
describe("positive controls", { tags: ["control"] }, () => {
  /**
   * Scenario: at 320px, draw the default footer's navigation link focus ring
   * 4px inside the link, as the big footer's section buttons do, then run
   * the focus paint check.
   * Expected: the check accepts every control.
   */
  test("[FT-V01-mobile] A navigation link with an inset focus ring passes the focus paint check", async ({
    page,
    openFooter,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openFooter("default");
    await page.addStyleTag({
      content:
        ".usa-footer__primary-link:focus { outline-offset: -4px !important; }",
    });
    await expectFocusPaintedOnEveryControl(page, "default");
  });

  /**
   * Scenario: color the focus ring of every footer link and of the sign-up
   * field and button dark blue (#1a4480), then run the ring contrast check on
   * each of them.
   * Expected: the check accepts every ring.
   */
  test("[FT-V02] A dark blue focus ring passes the ring contrast check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await page.addStyleTag({ content: darkBlueRings });
    const kinds = [...new Set(tabStops("big").map(({ kind }) => kind))];
    await expectFocusRingContrastOn(page, "big", kinds);
  });

  /**
   * Scenario: at 320px, color every section button's focus ring dark blue
   * (#1a4480), then run the ring contrast check on the section buttons.
   * Expected: the check accepts every ring.
   */
  test("[FT-V02-mobile] A dark blue section button focus ring passes the ring contrast check", async ({
    page,
    openFooter,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openFooter("big");
    await page.addStyleTag({ content: darkBlueRings });
    await expectFocusRingContrastOn(page, "big", ["topic"], {
      collapsed: true,
    });
  });
});
