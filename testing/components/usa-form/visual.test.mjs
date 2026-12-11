import { describe } from "vitest";
import { PNG } from "pngjs";
import { test, expect } from "#components/usa-form/browser.mjs";
import {
  composite,
  contrast,
  expectBorderContrast,
  expectEachTextContrast,
  expectEdgeContrast,
  expectTabPaintsFieldRing,
  expectTextContrast,
  nonTextContrastMinimum,
  paintedBorder,
  rgb,
  solidColors,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { expectFocus } from "#support/focus.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import { expectClearOfStickyHeader, stickyViewport } from "#support/layout.mjs";
import {
  borderCrop,
  borderThickness,
  capture,
  expectPaintedBorder,
  pixelAt,
} from "#support/pixels.mjs";
import {
  addressFields,
  before,
  city,
  fieldsOf,
  fillFields,
  forms,
  submitButton,
  submitWithErrors,
} from "#components/usa-form/form.mjs";
import { validationErrors } from "#components/usa-form/fixture.mjs";
import {
  controlMoves,
  expectControlRings,
  expectFieldBoundaries,
  expectForcedSignIn,
  link,
  previousStop,
  submit,
  toggle,
} from "#components/usa-form/paint.mjs";

/** Tab from the stop before each field paints a complete ring around it. */
async function expectFieldRings(page, variant) {
  for (const field of fieldsOf(variant))
    await expectTabPaintsFieldRing(page, field, {
      previous: previousStop(variant, field),
    });
}

/**
 * The links of a multiple sign-in page in DOM order: three sign-in options,
 * the create account link and the SSO link.
 */
const pageLinks = [
  "#form-example .bg-white > p:nth-of-type(1) > a",
  "#form-example .bg-white > p:nth-of-type(2) > a",
  "#form-example .bg-white > p:nth-of-type(3) > a",
  "#form-example .bg-white .border-top a",
  "#form-example .grid-row > div:nth-child(2) a",
];

/** Tab from the sentinel and from each link paints a ring on the next. */
const linkMoves = pageLinks.map((to, index) => ({
  from: index === 0 ? `#${before}` : pageLinks[index - 1],
  key: "Tab",
  to,
}));

/** The moves onto the sign-in options and create account link. */
const optionMoves = linkMoves.slice(0, 4);
/** The move onto the SSO link, the last on the page. */
const ssoMoves = linkMoves.slice(4);
/** The light gray page background the SSO link sits on. */
const ssoSurface = "#form-example .bg-base-lightest";

/**
 * The visible text of a single form story: legends, labels, the asterisks
 * and hints, instruction and alert text, the show password button's words,
 * the submit button's words and the link.
 */
const formText = (page) =>
  page
    .locator(
      `#form-example :is(legend, label, .usa-hint, p, .usa-alert__heading, ${toggle}, ${submit}, a)`,
    )
    .filter({ hasText: /\S/ })
    .or(submitButton(page));

/**
 * With each field's sample entry typed, the story's text and each typed text
 * value have at least 4.5:1 contrast, or 3:1 for large text.
 */
async function expectFormTextContrast(page, variant, minimumCount) {
  await fillFields(page, fieldsOf(variant));
  await fontsSettled(page);
  await expectEachTextContrast(formText(page), {
    state: "idle",
    largeText: true,
    minimumCount,
  });
  for (const field of fieldsOf(variant).filter(
    ({ role }) => role === "textbox",
  ))
    await expectTextContrast(page.locator(`#${field.id}`), {
      state: "filled in",
    });
}

/**
 * The visible text of a multiple sign-in page: headings, paragraphs and the
 * sign-in, create account and SSO links.
 */
const pageText = (page) =>
  page.locator("#form-example :is(h1, h2, p, a)").filter({ hasText: /\S/ });

/**
 * The submit button's edge contrasts at least 3:1 with the page, and the
 * focus rings of the show password button, the submit button and any link
 * contrast at least 3:1 with what they border.
 */
async function expectButtonBoundaries(page, variant) {
  await expectEdgeContrast(page, submitButton(page), forms[variant].submit, {
    neighbors: ".usa-button",
  });
  await expectControlRings(page, controlMoves(Boolean(forms[variant].link)), {
    contrast: true,
  });
}

/**
 * Each sign-in option, the create account link and the SSO link paints an
 * edge that contrasts at least 3:1 with the surface around it.
 */
async function expectLinkButtonBoundaries(page) {
  for (const button of await page.locator("#form-example a.usa-button").all())
    await expectEdgeContrast(page, button, await button.innerText(), {
      neighbors: ".usa-button",
    });
}

/**
 * Tab onto each link of `moves` paints a ring that contrasts at least 3:1
 * with the gap inside it and the surface beyond it.
 */
const expectLinkRingContrast = (page, moves) =>
  expectControlRings(page, moves, { contrast: true });

/**
 * What marks the consumer field `id` as in error beyond its red color: the
 * shown message text, its weight, and the painted width of the field border.
 */
async function errorCues(page, id) {
  const message = page.locator(`#${id}-error`);
  return {
    message: (await message.isVisible()) ? await message.innerText() : "",
    weight: await message.evaluate((element) =>
      Number(getComputedStyle(element).fontWeight),
    ),
    border: (await paintedBorder(page, page.locator(`#${id}`))).width,
  };
}

/**
 * In the consumer validation example, a failed submit marks City and ZIP
 * code with more than color: each shows its bold message text and its
 * painted border grows from 1px to 4px.
 */
async function expectErrorsNotColorAlone(page) {
  const ids = [city.id, "zip"];
  const idle = {};
  for (const id of ids) idle[id] = await errorCues(page, id);
  await submitWithErrors(page);
  for (const id of ids) {
    const shown = await errorCues(page, id);
    expect(
      [idle[id].message, shown.message],
      `Message of ${id} before and after the failed submit`,
    ).toEqual(["", validationErrors[id]]);
    expect(shown.weight, `Weight of the ${id} message`).toBe(700);
    expect(
      [idle[id].border, shown.border],
      `The ${id} border must thicken when in error`,
    ).toEqual([1, 4]);
  }
}

/**
 * After a failed submit in the consumer validation example, each field in
 * error paints its top border in a color that contrasts at least 3:1 with
 * the form around it. The State select's arrow is a background image, so
 * the form's background is the one compared.
 */
async function expectErrorBorders(page) {
  await submitWithErrors(page);
  await page.evaluate(() => document.activeElement.blur());
  const { background } = await solidColors(page.locator("#address-form"));
  for (const id of Object.keys(validationErrors))
    await expectBorderContrast(page.locator(`#${id}`), { against: background });
}

/**
 * The left bar a group in error paints, read from a screenshot of its left
 * edge that starts 1px outside it: the width at mid-height of the run of its
 * computed border color, composited over the page, and whether that color
 * contrasts at least 3:1 with the page beside it.
 */
async function paintedBar(page, group) {
  await group.scrollIntoViewIfNeeded();
  const box = await group.boundingBox();
  const bytes = await capture(page, {
    x: Math.floor(box.x) - 1,
    y: Math.floor(box.y),
    width: 24,
    height: Math.floor(box.height),
  });
  const png = PNG.sync.read(bytes);
  const surface = pixelAt(png, 0, Math.floor(png.height / 2));
  const color = composite(
    rgb(
      await group.evaluate(
        (element) => getComputedStyle(element).borderLeftColor,
      ),
    ),
    surface,
  );
  return {
    width: borderThickness(bytes, color).left,
    contrasting: contrast(color, surface) >= nonTextContrastMinimum,
  };
}

/**
 * In the error collection, each group in error paints a 4px left bar that
 * contrasts at least 3:1 with the page beside its fields, and shows a message
 * in words.
 */
async function expectErrorGroupsNotColorAlone(page) {
  const groups = await page
    .locator("#form-example .usa-form-group--error")
    .all();
  expect(groups.length, "Groups in error").toBeGreaterThan(10);
  for (const [index, group] of groups.entries())
    expect(
      {
        bar: await paintedBar(page, group),
        message: await group.locator(".usa-error-message").first().innerText(),
      },
      `Group in error ${index + 1}`,
    ).toEqual({
      bar: { width: 4, contrasting: true },
      message: expect.stringMatching(/\S/),
    });
}

/**
 * In the consumer sticky header example, Tab brings each address field into
 * view below the header, and the header covers none of it.
 */
async function expectFieldsClearOfStickyHeader(page) {
  await page.locator(`#${before}`).focus();
  for (const field of addressFields) {
    await page.keyboard.press("Tab");
    await expectFocus(page, field.id);
    await expectClearOfStickyHeader(page.locator(`#${field.id}`));
  }
}

/**
 * A focus ring in the page background color leaves no visible pixels.
 * `forced-color-adjust` keeps that color under forced colors.
 */
const invisibleRing = (selector) => `
  ${selector} { forced-color-adjust: none !important; }
  ${selector}:focus { outline-color: rgb(255, 255, 255) !important; }
`;

/** A light gray focus ring that paints but contrasts 1.67:1 with white. */
const lightGrayRing = (selector) => `
  ${selector} { forced-color-adjust: none !important; }
  ${selector}:focus { outline-color: rgb(200, 200, 200) !important; }
`;

describe("mailing address variant", () => {
  test("[FM-V01] Keyboard focus paints a ring around each field", async ({
    page,
    openForm,
  }) => {
    await openForm("mailing-address");
    await expectFieldRings(page, "mailing-address");
  });

  test("[FM-V03] The legend, instruction, labels and entered text have at least 4.5:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("mailing-address");
    await expectFormTextContrast(page, "mailing-address", 10);
  });

  test("[FM-V04] Each field border and focus ring has at least 3:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("mailing-address");
    await expectFieldBoundaries(page, "mailing-address");
  });
});

describe("name variant", () => {
  /**
   * Scenario: in a 1280 by 900 window, Tab from the stop before each name
   * field to the field; the last sits at the window's bottom edge.
   * Expected: each field is scrolled into view and a complete ring in its
   * outline color is painted around it.
   */
  test(
    "[FM-V01] Keyboard focus paints a ring around each field",
    { tags: ["FM-WEBKIT-CARET-REVEAL"] },
    async ({ page, openForm }) => {
      await openForm("name");
      await expectFieldRings(page, "name");
    },
  );

  test("[FM-V03] The legends, labels, hints and entered text have at least 4.5:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("name");
    await expectFormTextContrast(page, "name", 12);
  });

  test("[FM-V04] Each field border and focus ring has at least 3:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("name");
    await expectFieldBoundaries(page, "name");
  });
});

describe("reset password variant", () => {
  test("[FM-V01] Keyboard focus paints a ring around each field", async ({
    page,
    openForm,
  }) => {
    await openForm("reset-password");
    await expectFieldRings(page, "reset-password");
  });

  test("[FM-V02] Keyboard focus paints a ring around the show password and submit buttons", async ({
    page,
    openForm,
  }) => {
    await openForm("reset-password");
    await expectControlRings(page, controlMoves(false));
  });

  test("[FM-V03] The legends, alert, labels, buttons and entered text have at least 4.5:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("reset-password");
    await expectFormTextContrast(page, "reset-password", 8);
  });

  test("[FM-V04] Each field border and focus ring has at least 3:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("reset-password");
    await expectFieldBoundaries(page, "reset-password");
  });

  test("[FM-V04] The submit button edge and both button focus rings have at least 3:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("reset-password");
    await expectButtonBoundaries(page, "reset-password");
  });
});

describe("sign in variant", () => {
  test("[FM-V01] Keyboard focus paints a ring around each field", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in");
    await expectFieldRings(page, "sign-in");
  });

  test("[FM-V02] Keyboard focus paints a ring around the show password button, submit button and link", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in");
    await expectControlRings(page, controlMoves(true));
  });

  test("[FM-V03] The legend, labels, buttons, link and entered text have at least 4.5:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in");
    await expectFormTextContrast(page, "sign-in", 7);
  });

  test("[FM-V04] Each field border and focus ring has at least 3:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in");
    await expectFieldBoundaries(page, "sign-in");
  });

  test("[FM-V04] The submit button edge and the button and link focus rings have at least 3:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in");
    await expectButtonBoundaries(page, "sign-in");
  });

  /**
   * Scenario: emulate forced colors, read the sign-in fields' painted
   * borders, the submit button's edge, and Tab through both fields, the show
   * password button, the submit button and the link.
   * Expected: every border, edge and focus ring contrasts at least 3:1 with
   * the page, and each control paints a ring.
   */
  test(
    "[FM-V06] Forced colors keep field borders, the submit edge and every focus ring visible",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openForm }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openForm("sign-in");
      await expectForcedColorsApplied(page);
      await expectForcedSignIn(page);
    },
  );
});

describe("spanish sign in variant", () => {
  test("[FM-V01] Keyboard focus paints a ring around each field", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-spanish");
    await expectFieldRings(page, "sign-in-spanish");
  });

  test("[FM-V02] Keyboard focus paints a ring around the show password button, submit button and link", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-spanish");
    await expectControlRings(page, controlMoves(true));
  });

  test("[FM-V03] The legend, labels, buttons, link and entered text have at least 4.5:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-spanish");
    await expectFormTextContrast(page, "sign-in-spanish", 7);
  });

  test("[FM-V04] Each field border and focus ring has at least 3:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-spanish");
    await expectFieldBoundaries(page, "sign-in-spanish");
  });

  test("[FM-V04] The submit button edge and the button and link focus rings have at least 3:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-spanish");
    await expectButtonBoundaries(page, "sign-in-spanish");
  });
});

describe("multiple sign in variant", () => {
  test("[FM-V02] Keyboard focus paints a ring around each sign-in link", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-multiple");
    await expectControlRings(page, linkMoves);
  });

  test("[FM-V03] Headings, descriptions and link text have at least 4.5:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-multiple");
    await expectEachTextContrast(pageText(page), {
      state: "idle",
      largeText: true,
      minimumCount: 15,
    });
  });

  test("[FM-V04] Each sign-in link edge has at least 3:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-multiple");
    await expectLinkButtonBoundaries(page);
  });

  test("[FM-V04] Each sign-in option and create account focus ring has at least 3:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-multiple");
    await expectLinkRingContrast(page, optionMoves);
  });

  /**
   * The outline SSO link sits on the page's base-lightest background, and
   * its blue-40v focus ring measures 2.81:1 against that #f0f0f0 surface.
   * Scenario: Tab from the create account link to the SSO link on the
   * multiple sign-in page.
   * Expected: the ring contrasts at least 3:1 with the gap inside it and the
   * surface beyond it.
   * Sources:
   * https://github.com/uswds/uswds/blob/develop/packages/templates/usa-sign-in/includes/_max.twig
   * https://github.com/uswds/uswds/blob/develop/packages/templates/usa-sign-in/includes/_usa-sign-in-multiple-inner.twig
   */
  test(
    "[FM-V04] The SSO link focus ring has at least 3:1 contrast",
    { tags: ["FM-SSO-FOCUS-CONTRAST"] },
    async ({ page, openForm }) => {
      await openForm("sign-in-multiple");
      await expectLinkRingContrast(page, ssoMoves);
    },
  );
});

describe("spanish multiple sign in variant", () => {
  test("[FM-V02] Keyboard focus paints a ring around each sign-in link", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-multiple-spanish");
    await expectControlRings(page, linkMoves);
  });

  test("[FM-V03] Headings, descriptions and link text have at least 4.5:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-multiple-spanish");
    await expectEachTextContrast(pageText(page), {
      state: "idle",
      largeText: true,
      minimumCount: 15,
    });
  });

  test("[FM-V04] Each sign-in link edge has at least 3:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-multiple-spanish");
    await expectLinkButtonBoundaries(page);
  });

  test("[FM-V04] Each sign-in option and create account focus ring has at least 3:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-multiple-spanish");
    await expectLinkRingContrast(page, optionMoves);
  });

  /**
   * The outline SSO link sits on the page's base-lightest background, and
   * its blue-40v focus ring measures 2.81:1 against that #f0f0f0 surface.
   * Scenario: Tab from the create account link to the SSO link on the
   * Spanish multiple sign-in page.
   * Expected: the ring contrasts at least 3:1 with the gap inside it and the
   * surface beyond it.
   * Sources:
   * https://github.com/uswds/uswds/blob/develop/packages/templates/usa-sign-in/includes/_max.twig
   * https://github.com/uswds/uswds/blob/develop/packages/templates/usa-sign-in/includes/_usa-sign-in-multiple-inner.twig
   */
  test(
    "[FM-V04] The SSO link focus ring has at least 3:1 contrast",
    { tags: ["FM-SSO-FOCUS-CONTRAST"] },
    async ({ page, openForm }) => {
      await openForm("sign-in-multiple-spanish");
      await expectLinkRingContrast(page, ssoMoves);
    },
  );
});

describe("error variant", () => {
  test("[FM-V03] Labels, hints and error messages have at least 4.5:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("error");
    await expectEachTextContrast(
      page
        .locator(
          "#form-example :is(legend, label, .usa-hint, .usa-error-message)",
        )
        .filter({ hasText: /\S/ }),
      { state: "in error", largeText: true, minimumCount: 30 },
    );
  });

  /**
   * Scenario: screenshot the left edge of each of the error collection's
   * groups in error.
   * Expected: each paints a 4px bar that contrasts at least 3:1 with the page
   * beside it, and shows its error message in words.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-form-group/src/styles/_usa-form-group.scss
   */
  test("[FM-V05] Each group in error shows a bar and a message, not color alone", async ({
    page,
    openForm,
  }) => {
    await openForm("error");
    await expectErrorGroupsNotColorAlone(page);
  });
});

describe("consumer validation example", () => {
  test("[FM-V03] Error messages have at least 4.5:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("validation");
    await submitWithErrors(page);
    await expectEachTextContrast(page.locator(".usa-error-message:visible"), {
      state: "in error",
      minimumCount: 3,
    });
  });

  test("[FM-V04] Each field border in error has at least 3:1 contrast", async ({
    page,
    openForm,
  }) => {
    await openForm("validation");
    await expectErrorBorders(page);
  });

  test("[FM-V05] A field in error shows a message and a thicker border, not color alone", async ({
    page,
    openForm,
  }) => {
    await openForm("validation");
    await expectErrorsNotColorAlone(page);
  });
});

describe("consumer sticky header example", () => {
  /**
   * Scenario: in a 390 by 650 window under a sticky header, Tab from the
   * sentinel through the six address fields; City starts below the edge.
   * Expected: each focused field is scrolled wholly into view below the
   * pinned header, and a hit test at its center lands on it.
   */
  test(
    "[FM-V07] Each focused address field stays visible below the sticky header",
    { tags: ["FM-WEBKIT-CARET-REVEAL"] },
    async ({ page, openForm }) => {
      await page.setViewportSize(stickyViewport);
      await openForm("mailing-address", { layout: "sticky" });
      await expectFieldsClearOfStickyHeader(page);
    },
  );
});

describe("negative controls", () => {
  /**
   * Scenario: the focused City field's outline is made transparent.
   * Expected: the focus paint check rejects a ring with no visible pixels.
   */
  test(
    "[FM-V01] A page with a transparent field ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("mailing-address");
      await page.addStyleTag({
        content: `#${city.id}:focus { outline-color: transparent !important; }`,
      });
      await expect(expectFieldRings(page, "mailing-address")).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );

  /**
   * Scenario: the focused show password button's outline is made
   * transparent.
   * Expected: the focus paint check rejects a ring with no visible pixels.
   */
  test(
    "[FM-V02] A page with a transparent show password ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("sign-in");
      await page.addStyleTag({
        content: `${toggle}:focus { outline-color: transparent !important; }`,
      });
      await expect(
        expectControlRings(page, controlMoves(true)),
      ).rejects.toThrow("Keyboard focus must paint visible pixels");
    },
  );

  /**
   * Scenario: the field labels are colored rgb(170, 170, 170).
   * Expected: the text contrast check rejects the Street address label.
   */
  test(
    "[FM-V03] A page with light gray labels fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("mailing-address");
      await page.addStyleTag({
        content: ".usa-label { color: rgb(170, 170, 170) !important; }",
      });
      await expect(
        expectFormTextContrast(page, "mailing-address", 10),
      ).rejects.toThrow(
        /"Street address" \(idle, [\d.]+px\/400\) must contrast/,
      );
    },
  );

  /**
   * Scenario: the City field's border is made transparent.
   * Expected: no side of the border paints its color, and the boundary paint
   * check rejects the border.
   */
  test(
    "[FM-V04] A page with an unpainted field border fails the boundary paint check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("mailing-address");
      const element = page.locator(`#${city.id}`);
      const { color } = await paintedBorder(page, element);
      await page.addStyleTag({
        content: `#${city.id} { border-color: transparent !important; }`,
      });
      const screenshot = await capture(page, await borderCrop(element));
      expect(borderThickness(screenshot, color)).toEqual({
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
      });
      expect(() => expectPaintedBorder(screenshot, color, 1)).toThrow(
        /Each side of the field border must paint 1px/,
      );
    },
  );

  /**
   * Scenario: the submit button's fill is made white, so its edge matches
   * the page.
   * Expected: the button boundary check rejects the edge.
   */
  test(
    "[FM-V04] A page with a white submit button fails the button boundary check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("sign-in");
      await page.addStyleTag({
        content: `${submit} { background-color: rgb(255, 255, 255) !important; color: rgb(27, 27, 27) !important; }`,
      });
      await expect(expectButtonBoundaries(page, "sign-in")).rejects.toThrow(
        "Sign in top boundary",
      );
    },
  );

  /**
   * Scenario: the sign-in link's focus ring is colored rgb(200, 200, 200),
   * which still paints but contrasts 1.67:1 with the white page.
   * Expected: the button boundary check rejects the link ring.
   */
  test(
    "[FM-V04] A page with a light gray link ring fails the button boundary check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("sign-in");
      await page.addStyleTag({
        content: `${link}:focus { outline-color: rgb(200, 200, 200) !important; }`,
      });
      await expect(expectButtonBoundaries(page, "sign-in")).rejects.toThrow(
        /Forgot password\? \w+ focus ring rgb\(200, 200, 200\)/,
      );
    },
  );

  /**
   * Scenario: the first sign-in option's focus ring is colored rgb(200, 200,
   * 200), which still paints but contrasts 1.67:1 with the white card.
   * Expected: the link ring check rejects the option's ring.
   */
  test(
    "[FM-V04] A page with a light gray option ring fails the link ring check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("sign-in-multiple");
      await page.addStyleTag({
        content: `${pageLinks[0]}:focus { outline-color: rgb(200, 200, 200) !important; }`,
      });
      await expect(expectLinkRingContrast(page, optionMoves)).rejects.toThrow(
        /Sign in with Login\.gov \w+ focus ring rgb\(200, 200, 200\)/,
      );
    },
  );

  /**
   * Scenario: fields in error keep the 1px border.
   * Expected: the error cue check rejects a field in error marked only by
   * its color and message.
   */
  test(
    "[FM-V05] A page with error borders kept at 1px fails the error cue check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("validation");
      await page.addStyleTag({
        content: ".usa-input--error { border-width: 1px !important; }",
      });
      await expect(expectErrorsNotColorAlone(page)).rejects.toThrow(
        "The city border must thicken when in error",
      );
    },
  );

  /**
   * Scenario: the error collection's groups in error lose their left bar.
   * Expected: the error cue check rejects the first group.
   */
  test(
    "[FM-V05] A page with error groups missing their bar fails the error cue check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("error");
      await page.addStyleTag({
        content: ".usa-form-group--error { border-left-width: 0 !important; }",
      });
      await expect(expectErrorGroupsNotColorAlone(page)).rejects.toThrow(
        "Group in error 1",
      );
    },
  );

  /**
   * Scenario: fields in error on the validation page paint their border in
   * light gray, rgb(200, 200, 200), against white.
   * Expected: the error border check rejects City, the first field in error.
   */
  test(
    "[FM-V04] A field in error with a light gray border fails the error border check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("validation");
      await page.addStyleTag({
        content:
          ".usa-input--error { border-color: rgb(200, 200, 200) !important; }",
      });
      await expect(expectErrorBorders(page)).rejects.toThrow(
        '"city" border rgb(200, 200, 200)',
      );
    },
  );

  /**
   * Scenario: the error collection's groups in error keep their 4px left
   * border but paint it transparent.
   * Expected: the error cue check rejects the first group, whose bar no
   * longer shows.
   */
  test(
    "[FM-V05] A page with transparent error bars fails the error cue check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("error");
      await page.addStyleTag({
        content:
          ".usa-form-group--error { border-left-color: transparent !important; }",
      });
      await expect(expectErrorGroupsNotColorAlone(page)).rejects.toThrow(
        "Group in error 1",
      );
    },
  );

  /**
   * Scenario: emulate forced colors and keep the show password button's
   * focus ring in the page background color with `forced-color-adjust:
   * none`.
   * Expected: the forced colors check rejects the invisible ring.
   */
  test(
    "[FM-V06] A page with a background-colored ring in forced colors fails the forced colors check",
    { tags: ["WEBKIT-FORCED-COLORS", "control"] },
    async ({ page, openForm }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openForm("sign-in");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({ content: invisibleRing(toggle) });
      await expect(expectForcedSignIn(page)).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );

  /**
   * Scenario: emulate forced colors and keep the show password button's
   * focus ring rgb(200, 200, 200) with `forced-color-adjust: none`, so it
   * still paints but contrasts 1.67:1 with the white page.
   * Expected: the forced colors check rejects the ring's contrast.
   */
  test(
    "[FM-V06] A page with a light gray ring in forced colors fails the forced colors check",
    { tags: ["WEBKIT-FORCED-COLORS", "control"] },
    async ({ page, openForm }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openForm("sign-in");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({ content: lightGrayRing(toggle) });
      await expect(expectForcedSignIn(page)).rejects.toThrow(
        /Show password \w+ focus ring rgb\(200, 200, 200\)/,
      );
    },
  );

  /**
   * Scenario: the sticky header gets a bottom padding of 100vh, so it covers
   * the fields below it.
   * Expected: the sticky header check rejects the covered Street address.
   */
  test(
    "[FM-V07] A page with a header tall enough to cover the fields fails the sticky header check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await page.setViewportSize(stickyViewport);
      await openForm("mailing-address", { layout: "sticky" });
      await page.addStyleTag({
        content: "#sticky-heading { padding-bottom: 100vh !important; }",
      });
      await expect(expectFieldsClearOfStickyHeader(page)).rejects.toThrow(
        "mailing-address-1 must be visible and not covered by the sticky header",
      );
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: the light gray page background behind the SSO link is made
   * white, like the sign-in card.
   * Expected: the link ring check accepts the SSO ring, so its rejection of
   * the shipped page comes from the light gray surface alone.
   */
  test(
    "[FM-V04] An SSO link on a white surface passes the link ring check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("sign-in-multiple");
      await page.addStyleTag({
        content: `${ssoSurface} { background-color: rgb(255, 255, 255) !important; }`,
      });
      await expectLinkRingContrast(page, ssoMoves);
    },
  );
});
