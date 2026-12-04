import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import {
  logoLinks,
  textLinks,
} from "#components/usa-identifier/identifier.mjs";

/**
 * The blocks that hold the identifier's text: the domain, the disclaimer
 * with its agency links, each required link, the USA.gov text and the
 * USA.gov link. The disclaimer's links wrap inside its sentence, so the
 * paragraph is measured whole rather than each link's box.
 */
const textParts = [
  ".usa-identifier__identity-domain",
  ".usa-identifier__identity-disclaimer",
  ".usa-identifier__required-link",
  ".usa-identifier__usagov-description",
  ".usa-identifier__section--usagov a",
].join(", ");

/**
 * Every story shows the same eleven text blocks: the domain, the disclaimer,
 * seven required links and the two USA.gov parts.
 */
const textPartCount = 11;

/**
 * Every logo and text block stays inside the viewport; each block's text is
 * painted, unclipped and inside its block, blocks do not overlap and nothing
 * scrolls horizontally. `logos` is the number of logos the story shows.
 */
export async function expectPartsFit(page, logos) {
  if (logos)
    await expectInsideViewport(page, { selector: logoLinks, count: logos });
  await expectInsideViewport(page, {
    selector: textParts,
    count: textPartCount,
  });
  await expectLabelsFit(page, {
    selector: textParts,
    noun: "Identifier",
    count: textPartCount,
  });
}

/**
 * Makes every text link label, the disclaimer's agency names included, long
 * enough to wrap onto several lines at 320px.
 */
export async function lengthenLinks(page) {
  await page.locator(textLinks).evaluateAll((elements) => {
    for (const link of elements)
      link.textContent = `${link.textContent.trim()} with a title long enough to wrap across several lines on a narrow screen`;
  });
  await fontsSettled(page);
}
