import {
  expectInsideViewport,
  expectLabelsOnScreen,
  expectTightLabelsFit,
} from "#support/layout.mjs";
import { allSubmenuButtons, layouts } from "#components/usa-header/header.mjs";
import { openMobileNavWithKeyboard } from "#components/usa-header/assertions.mjs";

export const primaryItems = ".usa-nav__primary > li > :is(a, button)";

// With the panel open, USWDS sets overflow: hidden on <body>, which the
// browser applies to the viewport instead. The shared label check still
// treats the short test page's <body> box as a clipping edge, so give the
// page a realistic length, several screens, before measuring the fixed
// panel. An expanded megamenu runs below the viewport inside the panel,
// which scrolls it into view.
export const longPage = "main { min-height: 300vh; }";

async function expectSubmenuLabelsFit(page, variant, noun) {
  const counts = layouts[variant].submenuLinks;
  for (const [index, button] of (await allSubmenuButtons(page)).entries()) {
    await button.click();
    await expectLabelsOnScreen(page, {
      selector: `#${await button.getAttribute("aria-controls")} a`,
      noun,
      count: counts[index],
    });
    await button.click();
  }
}

export async function expectDesktopLabelsFit(page, variant) {
  const { primary, secondary } = layouts[variant];
  await expectLabelsOnScreen(page, {
    selector: `.usa-logo__text a, ${primaryItems}`,
    noun: "Header",
    count: 1 + primary.length,
  });
  const secondaryLabels = {
    selector: ".usa-nav__secondary-links a",
    count: secondary.length,
  };
  await expectTightLabelsFit(page, secondaryLabels);
  await expectInsideViewport(page, secondaryLabels);
  await expectSubmenuLabelsFit(page, variant, "Submenu");
}

export async function expectPanelLabelsFit(page, variant) {
  const { primary, secondary } = layouts[variant];
  await page.addStyleTag({ content: longPage });
  await openMobileNavWithKeyboard(page);
  await expectLabelsOnScreen(page, {
    selector: `${primaryItems}, .usa-nav__secondary-links a`,
    noun: "Navigation panel",
    count: primary.length + secondary.length,
  });
  await expectSubmenuLabelsFit(page, variant, "Navigation panel");
}
