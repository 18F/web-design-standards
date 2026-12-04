import {
  expectBlockTextFits,
  expectInsideViewport,
  expectLabelsFit,
  expectTightLabelsFit,
} from "#support/layout.mjs";

/**
 * The visible text of a single form story: legends, labels, hints, the
 * instruction and alert text, any shown error message, the show password
 * button and the link, but not the paragraph that only wraps the link or the
 * consumer example's status message, which is empty until an address saves.
 * The alert heading sets 1.15 lines, so it is measured line by line.
 */
const formText =
  '#form-example :is(legend, label, div.usa-hint, p:not(:has(a), #address-receipt), [id$="-error-region"]:not([hidden]) .usa-error-message, .usa-show-password, a)';
const alertHeading = "#form-example .usa-alert__heading";

/**
 * Each block set in 1.15 lines, one element per selector, is scrolled into
 * view, since the line-by-line check hit-tests its middle, then checked.
 */
async function expectEachTightBlockFits(page, selectors) {
  for (const selector of selectors) {
    await page.locator(selector).scrollIntoViewIfNeeded();
    await expectTightLabelsFit(page, { selector, count: 1 });
  }
}

/** The fields and buttons of a single form story. */
const formControls = "#form-example :is(input, select, button)";

/**
 * The visible text of the disabled or error collection: the error state's
 * alert text, legends, labels, shown hints, error messages, the character
 * count status, the file input instructions, the input mask's placeholder
 * and the two buttons. The checkbox and radio labels draw the boxes for their
 * inputs.
 */
const collectionText =
  "#form-example :is(.usa-alert__text, legend, label, .usa-hint:not(.usa-sr-only), .usa-error-message, .usa-file-input__instructions, .usa-input-mask--content, .usa-button)";

/**
 * The shown fields and buttons of a collection, with the input prefix icon,
 * the suffix text and the range value: the checkbox and radio inputs sit off
 * screen behind their labels, the combo box and time picker keep their
 * original select visually hidden, the date picker's internal input is never
 * shown and the clear buttons stay hidden until a value is chosen. The prefix
 * and suffix set a line height of 0 inside the field, and USWDS sizes the
 * range value's box at 5% of the row, which its text outgrows, so these three
 * are kept inside the viewport but not measured against their own boxes. The
 * input prefix and suffix and range slider suites check their paint.
 */
const collectionControls =
  "#form-example :is(:is(input, select, button):not(.usa-sr-only, .usa-checkbox__input, .usa-radio__input, .usa-date-picker__internal-input, .usa-combo-box__clear-input), .usa-input-prefix, .usa-input-suffix, .usa-range__value)";

const singleForm = { textSelector: formText, controls: formControls };
const collection = {
  textSelector: collectionText,
  controls: collectionControls,
};

/**
 * Each story's text and control selectors, and how many text blocks, alert
 * headings, and text blocks, fields and buttons together it shows. The
 * consumer validation example shows the mailing address story with three
 * error messages and a Continue button. The error collection adds an alert
 * and fourteen error messages to the disabled one.
 */
const formParts = {
  "mailing-address": { ...singleForm, text: 8, headings: 0, all: 14 },
  name: { ...singleForm, text: 12, headings: 0, all: 17 },
  "reset-password": { ...singleForm, text: 6, headings: 1, all: 10 },
  "sign-in": { ...singleForm, text: 5, headings: 0, all: 8 },
  "sign-in-spanish": { ...singleForm, text: 5, headings: 0, all: 8 },
  validation: { ...singleForm, text: 11, headings: 0, all: 18 },
  disabled: { ...collection, text: 31, headings: 0, all: 51 },
  error: { ...collection, text: 46, headings: 1, all: 67 },
};

/**
 * The legends, labels, hints and other text of a single form story or a
 * collection are visible, uncut, not overlapping and inside the viewport, its
 * fields and buttons sit inside the viewport width, and the page never
 * scrolls horizontally.
 */
export async function expectFormFits(page, variant) {
  const { textSelector, controls, text, headings, all } = formParts[variant];
  await expectInsideViewport(page, {
    selector: `${textSelector}, ${alertHeading}, ${controls}`,
    count: all,
  });
  await expectLabelsFit(page, {
    selector: textSelector,
    noun: "Form",
    count: text,
  });
  await expectEachTightBlockFits(page, headings ? [alertHeading] : []);
}

/**
 * The shown text of a multiple sign-in page. The headings and the create
 * account description set 1.15 lines, so they are measured line by line:
 * the tagline, which shows as an h2 from the 1024px desktop breakpoint and as
 * an h1 above the card below it, the title, the create account description
 * and the federal employee heading. The Spanish page's narrow tagline is
 * empty, so it is not measured. The rest are the description, the three
 * sign-in options, the create account link, the three value propositions and
 * the federal employee description and link.
 */
async function pageText(page, variant) {
  const wide = await page.evaluate(
    () => window.matchMedia("(min-width: 64em)").matches,
  );
  const tagline = wide
    ? ["h2.desktop\\:display-block"]
    : variant === "sign-in-multiple"
      ? ["h1.desktop\\:display-none"]
      : [];
  const within = (part) => `#form-example ${part}`;
  return {
    tight: [
      ...tagline,
      "h1.margin-bottom-1",
      ".bg-white .border-top > p:nth-of-type(2)",
      ".grid-row > div:nth-child(2) .border-top h2",
    ].map(within),
    text: {
      selector: [
        ".bg-white .usa-prose p",
        ".bg-white > p > a",
        ".bg-white .border-top > p > a",
        ".usa-media-block__body p",
        ".grid-row > div:nth-child(2) .border-top :is(p:not(:has(a)), a)",
      ]
        .map(within)
        .join(", "),
      count: 10,
    },
  };
}

/**
 * The text and the three value proposition images of a multiple sign-in page
 * sit inside the viewport width. Returns the page's text.
 */
async function expectPageInsideViewport(page, variant) {
  const { tight, text } = await pageText(page, variant);
  await expectInsideViewport(page, {
    selector: `${tight.join(", ")}, ${text.selector}, #form-example img`,
    count: tight.length + text.count + 3,
  });
  return { tight, text };
}

/**
 * The text of a multiple sign-in page is visible, uncut, not overlapping and
 * inside the viewport, the value proposition images sit inside the viewport
 * width, and the page never scrolls horizontally.
 */
export async function expectPageFits(page, variant) {
  const { tight, text } = await expectPageInsideViewport(page, variant);
  await expectLabelsFit(page, { ...text, noun: "Sign-in page" });
  await expectEachTightBlockFits(page, tight);
}

/**
 * At browser zoom the text of a multiple sign-in page is visible, uncut, not
 * overlapping and inside the viewport, the value proposition images sit
 * inside the viewport width, and the user cannot scroll the page
 * horizontally. Below 1024px the grid row's 4px overhang makes the document
 * wider than the viewport, but the body's `overflow-x: hidden` clips it in a
 * desktop browser, so the block text check, which tells clipped overflow
 * from scrolling, measures the text, and the viewport check rejects any text
 * the clip would cut.
 */
export async function expectPageFitsAtZoom(page, variant) {
  const { tight, text } = await expectPageInsideViewport(page, variant);
  await expectBlockTextFits(page, {
    selector: `${tight.join(", ")}, ${text.selector}`,
    count: tight.length + text.count,
    noun: "Sign-in",
  });
  await expectEachTightBlockFits(page, tight);
}
