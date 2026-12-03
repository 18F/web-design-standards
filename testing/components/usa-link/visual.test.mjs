import { describe } from "vitest";
import { test, expect } from "#components/usa-link/browser.mjs";
import {
  expectFocusRingContrastOnFocused,
  expectTextContrast,
} from "#support/color.mjs";
import {
  layouts,
  links,
  viewports,
  walkLinks,
} from "#components/usa-link/links.mjs";
import {
  expectExternalIconsPainted,
  expectFocusPaintedOnEveryLink,
  expectUnderlinedInEachState,
} from "#components/usa-link/assertions.mjs";

/**
 * Scenario: at 1280px and at 320px, where no shipped link wraps, Tab through
 * every link, sampling the pixels just inside and just outside each focus
 * ring.
 * Expected: the ring contrasts at least 3:1 with both, on the light
 * background and on the dark one.
 */
async function expectFocusRingContrastOnEveryLink(page, variant) {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await walkLinks(page, variant, () =>
      expectFocusRingContrastOnFocused(page),
    );
  }
}

/**
 * Scenario: every link idle, then each hovered and pressed with the mouse in
 * turn, the press released off the link.
 * Expected: its text is at least 4.5:1 against its background in each
 * state.
 */
async function expectLinkTextContrast(page, variant) {
  const all = await page.locator(links).all();
  expect(all.length, "Links").toBe(layouts[variant].length);
  for (const link of all) await expectTextContrast(link);
  for (const link of all) {
    await link.hover();
    await expectTextContrast(link, { state: "hovered" });
    await page.mouse.down();
    await expectTextContrast(link, { state: "pressed" });
    await page.mouse.move(0, 0);
    await page.mouse.up();
  }
}

describe("default variant", () => {
  test("[LK-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await expectFocusPaintedOnEveryLink(page, "default");
  });

  test("[LK-V02] Focus rings have at least 3:1 contrast with their surroundings", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await expectFocusRingContrastOnEveryLink(page, "default");
  });

  test("[LK-V03] Link text has at least 4.5:1 contrast idle, hovered and pressed", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await expectLinkTextContrast(page, "default");
  });

  test("[LK-V04] Every link is underlined idle, hovered, pressed and focused", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await expectUnderlinedInEachState(page, "default");
  });

  test("[LK-V05] The external link icon has at least 3:1 contrast at 1280px and 320px", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await expectExternalIconsPainted(page, "default");
  });
});

describe("consumer long-labels example", () => {
  test("[LK-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await expectFocusPaintedOnEveryLink(page, "long-labels");
  });

  test("[LK-V05] The external link icon has at least 3:1 contrast at 1280px and 320px", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await expectExternalIconsPainted(page, "long-labels");
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: remove the focus ring from external links, then run the focus
   * paint check.
   * Expected: the check rejects the first external link's missing ring.
   */
  test("[LK-V01] An external link without a focus ring fails the focus paint check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page.addStyleTag({
      content: ".usa-link--external:focus { outline: none !important; }",
    });
    await expect(
      expectFocusPaintedOnEveryLink(page, "default"),
    ).rejects.toThrow('Outline style on a "external website"');
  });

  /**
   * Scenario: make the focus ring transparent on the dark background, then
   * run the focus paint check.
   * Expected: the check rejects the link because focus paints no visible
   * pixels.
   */
  test("[LK-V01] A transparent focus ring fails the focus paint check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page.addStyleTag({
      content:
        ".usa-dark-background a:focus { outline-color: transparent !important; }",
    });
    await expect(
      expectFocusPaintedOnEveryLink(page, "default"),
    ).rejects.toThrow(/Keyboard focus must paint visible pixels/);
  });

  /**
   * Scenario: at 1280px, lay a patch of the page background over the right
   * end of the first long label's first line and the ring there, then run
   * the focus paint check.
   * Expected: the check rejects that line's right end.
   */
  test("[LK-V01] A focus ring broken at the line ends of a wrapped link fails the focus paint check", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await page.setViewportSize(viewports[0]);
    await page
      .locator(links)
      .first()
      .evaluate((link) => {
        const line = link.getClientRects()[0];
        let surface = link.parentElement;
        while (
          surface &&
          getComputedStyle(surface).backgroundColor === "rgba(0, 0, 0, 0)"
        )
          surface = surface.parentElement;
        const patch = document.createElement("div");
        patch.style.cssText = `position: absolute; z-index: 1; pointer-events: none; left: ${window.scrollX + line.right - 2}px; top: ${window.scrollY + line.top - 6}px; width: 12px; height: ${line.height + 12}px; background: ${surface ? getComputedStyle(surface).backgroundColor : "white"};`;
        document.body.append(patch);
      });
    await expect(
      expectFocusPaintedOnEveryLink(page, "long-labels", [viewports[0]]),
    ).rejects.toThrow(
      'Line 1 of "eligibility requirements for the small business disaster recovery loan program" must show the focus ring at its right end',
    );
  });

  /**
   * Scenario: color the dark background's focus ring a dark gray close to
   * that background, then run the ring contrast check.
   * Expected: the check rejects the ring's contrast with the color around it.
   */
  test("[LK-V02] A dark focus ring on the dark background fails the ring contrast check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page.addStyleTag({
      content:
        ".usa-dark-background a:focus { outline-color: rgb(80, 90, 100) !important; }",
    });
    await expect(
      expectFocusRingContrastOnEveryLink(page, "default"),
    ).rejects.toThrow(/Focus ring contrast with the color/);
  });

  /**
   * Scenario: color the links on the light background light gray, then run
   * the text contrast check.
   * Expected: the check rejects the first link's text below 4.5:1.
   */
  test("[LK-V03] Pale link text fails the text contrast check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page.addStyleTag({
      content: ".usa-link { color: rgb(169, 174, 177) !important; }",
    });
    await expect(expectLinkTextContrast(page, "default")).rejects.toThrow(
      /"a text link" must contrast at least 4\.5:1 with its background/,
    );
  });

  /**
   * Scenario: color the links on the dark background mid gray when hovered,
   * then run the text contrast check.
   * Expected: the check rejects the hovered link's text below 4.5:1.
   */
  test("[LK-V03] Pale hovered text on the dark background fails the text contrast check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page.addStyleTag({
      content:
        ".usa-dark-background a:hover { color: rgb(113, 118, 122) !important; }",
    });
    await expect(expectLinkTextContrast(page, "default")).rejects.toThrow(
      /"a text link on a dark background" \(hovered\) must contrast/,
    );
  });

  /**
   * Scenario: color the links light gray while pressed, then run the text
   * contrast check.
   * Expected: the check rejects the pressed link's text below 4.5:1.
   */
  test("[LK-V03] Pale pressed text fails the text contrast check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page.addStyleTag({
      content: ".usa-link:active { color: rgb(169, 174, 177) !important; }",
    });
    await expect(expectLinkTextContrast(page, "default")).rejects.toThrow(
      /"a text link" \(pressed\) must contrast/,
    );
  });

  /**
   * Scenario: remove the underline from links on the dark background, then
   * run the underline check.
   * Expected: the check rejects the first of them while idle.
   */
  test("[LK-V04] A link without an underline fails the underline check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page.addStyleTag({
      content: ".usa-dark-background a { text-decoration: none !important; }",
    });
    await expect(expectUnderlinedInEachState(page, "default")).rejects.toThrow(
      '"a text link on a dark background" idle must paint an underline',
    );
  });

  /**
   * Scenario: remove the underline from hovered links, then run the
   * underline check.
   * Expected: the check rejects the first link while hovered.
   */
  test("[LK-V04] A link that drops its underline on hover fails the underline check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page.addStyleTag({
      content: ".usa-link:hover { text-decoration: none !important; }",
    });
    await expect(expectUnderlinedInEachState(page, "default")).rejects.toThrow(
      '"a text link" hovered must paint an underline',
    );
  });

  /**
   * Scenario: remove the underline from links only while they are pressed,
   * then run the underline check.
   * Expected: the check rejects the first link while pressed.
   */
  test("[LK-V04] A link that drops its underline when pressed fails the underline check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page.addStyleTag({
      content: ".usa-link:active { text-decoration: none !important; }",
    });
    await expect(expectUnderlinedInEachState(page, "default")).rejects.toThrow(
      '"a text link" pressed must paint an underline',
    );
  });

  /**
   * Scenario: remove the underline from links focused with the keyboard,
   * then run the underline check.
   * Expected: the check rejects the first link while focused.
   */
  test("[LK-V04] A link that drops its underline on focus fails the underline check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page.addStyleTag({
      content: ".usa-link:focus-visible { text-decoration: none !important; }",
    });
    await expect(expectUnderlinedInEachState(page, "default")).rejects.toThrow(
      '"a text link" focused must paint an underline',
    );
  });

  /**
   * Scenario: color the external icon light gray, then run the icon check.
   * Expected: the check rejects the first external link's icon below 3:1.
   */
  test("[LK-V05] A pale external icon fails the icon check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page.addStyleTag({
      content:
        ".usa-link--external::after { background-color: rgb(230, 230, 230) !important; }",
    });
    await expect(expectExternalIconsPainted(page, "default")).rejects.toThrow(
      "External icon on link 3 at 1280px contrast",
    );
  });

  /**
   * Scenario: remove the icon from the long-label external links, then run
   * the icon check.
   * Expected: the check rejects the first external link's missing icon.
   */
  test("[LK-V05] An external link without its icon fails the icon check", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await page.addStyleTag({
      content: ".usa-link--external::after { display: none !important; }",
    });
    await expect(
      expectExternalIconsPainted(page, "long-labels"),
    ).rejects.toThrow("External icon on link 2 at 1280px must be painted");
  });
});
