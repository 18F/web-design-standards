import { describe } from "vitest";
import { test, expect } from "#components/usa-banner/browser.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import { expectAriaOrder, expectFlowOrder } from "#support/reading-order.mjs";
import {
  copy,
  example,
  expectGuidanceOpen,
  guidanceFor,
  isDesktopLayout,
  toggle,
} from "#components/usa-banner/assertions.mjs";

/**
 * Scenario: open the guidance with a click, then compare document order with
 * the rendered position of the button and each guidance block, and read the
 * accessibility tree of the example.
 * Expected: the guidance is shown below its button, its second block right
 * of the first from tablet width up and below it on narrow screens, and the
 * tree reads the region, the button, then each guidance heading in that
 * order.
 */
async function expectOpenBannerReadsInOrder(page, variant) {
  const button = toggle(page);
  await button.click();
  await expectGuidanceOpen(button, true);
  await fontsSettled(page);
  const blocks = guidanceFor(button).locator(".usa-banner__guidance");
  expect(await blocks.count(), "Guidance blocks").toBe(2);
  const boxes = [await button.boundingBox()];
  for (const block of await blocks.all()) boxes.push(await block.boundingBox());
  expectFlowOrder(boxes, {
    description: "Banner",
    stacked: !(await isDesktopLayout(page)),
  });
  const { label, action, headings } = copy[variant];
  await expectAriaOrder(example(page), [
    `region "${label}"`,
    `button "${action}"`,
    ...headings,
  ]);
}

/**
 * Scenario: read the accessibility tree of the example with the guidance
 * closed.
 * Expected: the tree holds the region and its one button and nothing else:
 * no guidance, and none of the header text the region label and the button
 * already read.
 */
async function expectClosedBannerReadsOnce(page, variant) {
  const { label, action } = copy[variant];
  expect(await example(page).ariaSnapshot(), "Closed banner tree").toBe(
    `- region "${label}":\n  - button "${action}"`,
  );
}

describe("default variant", () => {
  test("[BN-O01] The button and the guidance read in the order they are shown", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectOpenBannerReadsInOrder(page, "default");
  });

  test("[BN-O01-mobile] The mobile button and the guidance read in the order they are shown", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("default");
    await expectOpenBannerReadsInOrder(page, "default");
  });

  test("[BN-O02] The closed guidance and the header text stay out of the reading order", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectClosedBannerReadsOnce(page, "default");
  });

  test("[BN-O02-mobile] The closed mobile guidance and the header text stay out of the reading order", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("default");
    await expectClosedBannerReadsOnce(page, "default");
  });
});

describe("default-spanish variant", () => {
  test("[BN-O01] The button and the guidance read in the order they are shown", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectOpenBannerReadsInOrder(page, "default-spanish");
  });

  test("[BN-O02] The closed guidance and the header text stay out of the reading order", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectClosedBannerReadsOnce(page, "default-spanish");
  });
});

describe("mil variant", () => {
  test("[BN-O01] The button and the guidance read in the order they are shown", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectOpenBannerReadsInOrder(page, "mil");
  });

  test("[BN-O02] The closed guidance and the header text stay out of the reading order", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectClosedBannerReadsOnce(page, "mil");
  });
});

describe("mil-spanish variant", () => {
  test("[BN-O01] The button and the guidance read in the order they are shown", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectOpenBannerReadsInOrder(page, "mil-spanish");
  });

  test("[BN-O02] The closed guidance and the header text stay out of the reading order", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectClosedBannerReadsOnce(page, "mil-spanish");
  });
});

describe("consumer web component example", () => {
  test("[BN-O01] The button and the guidance read in the order they are shown", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectOpenBannerReadsInOrder(page, "web-component");
  });

  test("[BN-O02] The closed guidance and the header text stay out of the reading order", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectClosedBannerReadsOnce(page, "web-component");
  });

  test("[BN-O01-mobile] The mobile button and the guidance read in the order they are shown", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("web-component");
    await expectOpenBannerReadsInOrder(page, "web-component");
  });

  test("[BN-O02-mobile] The closed mobile guidance and the header text stay out of the reading order", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("web-component");
    await expectClosedBannerReadsOnce(page, "web-component");
  });
});

describe("consumer Spanish web component example", () => {
  test("[BN-O01] The button and the guidance read in the order they are shown", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-spanish");
    await expectOpenBannerReadsInOrder(page, "web-component-spanish");
  });

  test("[BN-O02] The closed guidance and the header text stay out of the reading order", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-spanish");
    await expectClosedBannerReadsOnce(page, "web-component-spanish");
  });
});

describe("consumer mil web component example", () => {
  test("[BN-O01] The button and the guidance read in the order they are shown", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-mil");
    await expectOpenBannerReadsInOrder(page, "web-component-mil");
  });

  test("[BN-O02] The closed guidance and the header text stay out of the reading order", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-mil");
    await expectClosedBannerReadsOnce(page, "web-component-mil");
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the default story's guidance is drawn above its header.
   * Expected: the reading order check rejects the first guidance block
   * shown before the button.
   */
  test(
    "[BN-O01] Guidance shown above its button fails the reading order check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await page.addStyleTag({
        content:
          ".usa-banner .usa-accordion { display: flex !important; flex-direction: column-reverse !important; }",
      });
      await expect(
        expectOpenBannerReadsInOrder(page, "default"),
      ).rejects.toThrow(/Banner: item 2 is neither right of nor below item 1/);
    },
  );

  /**
   * Scenario: the default story's closed guidance loses its hidden
   * attribute but is moved off screen, where assistive technology still
   * reads it.
   * Expected: the reading order check rejects the guidance in the tree.
   */
  test(
    "[BN-O02] Closed guidance left in the tree fails the reading order check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await guidanceFor(toggle(page)).evaluate((guidance) => {
        guidance.hidden = false;
        guidance.style.cssText =
          "display: block; position: absolute; left: -9999px";
      });
      await expect(
        expectClosedBannerReadsOnce(page, "default"),
      ).rejects.toThrow(/Closed banner tree/);
    },
  );

  /**
   * Scenario: the default story's header text loses its aria-hidden, so the
   * region label is read twice.
   * Expected: the reading order check rejects the repeated text in the
   * tree.
   */
  test(
    "[BN-O02] Header text left in the tree fails the reading order check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await example(page)
        .locator(".usa-banner__header-text")
        .evaluate((text) => text.parentElement.removeAttribute("aria-hidden"));
      await expect(
        expectClosedBannerReadsOnce(page, "default"),
      ).rejects.toThrow(/Closed banner tree/);
    },
  );
});
