import { describe } from "vitest";
import { test, expect } from "#components/usa-search/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
} from "#support/context.mjs";
import { expectFocus, isFocused } from "#support/focus.mjs";
import { nextFrames } from "#support/isolation.mjs";
import {
  after,
  before,
  expectSubmissions,
  field,
  submit,
  typeQuery,
} from "#components/usa-search/assertions.mjs";

/**
 * Scenario: Tab from the control before the form to the one after it, then
 * Shift+Tab back.
 * Expected: focus visits the field, then the button, and leaves the form in
 * both directions.
 */
async function expectTabOrder(page) {
  const id = await field(page).getAttribute("id");
  await page.locator(before).focus();
  await page.keyboard.press("Tab");
  await expectFocus(page, id);
  await page.keyboard.press("Tab");
  expect(
    await isFocused(submit(page)),
    "The button must have focus after Tab from the field",
  ).toBe(true);
  await page.keyboard.press("Tab");
  await expectFocus(page, after.slice(1));
  await page.keyboard.press("Shift+Tab");
  expect(
    await isFocused(submit(page)),
    "The button must have focus after Shift+Tab from the next control",
  ).toBe(true);
  await page.keyboard.press("Shift+Tab");
  await expectFocus(page, id);
  await page.keyboard.press("Shift+Tab");
  await expectFocus(page, before.slice(1));
}

/**
 * Scenario: type a query into the field and press Enter.
 * Expected: the form submits once with the query, and focus stays in the
 * field.
 */
async function expectEnterSubmitsOnce(page) {
  const id = await field(page).getAttribute("id");
  await page.locator(before).focus();
  await page.keyboard.press("Tab");
  const entries = await typeQuery(page);
  await page.keyboard.press("Enter");
  await nextFrames(page);
  await expectSubmissions(page, [entries], "Submissions after Enter");
  await expectFocus(page, id);
}

/**
 * Scenario: type a query, Tab to the button and press Enter; then hold Space
 * on it and release.
 * Expected: Enter submits once; Space submits nothing while held and once on
 * release, each with the query.
 */
async function expectButtonKeysSubmit(page) {
  const entries = await typeQuery(page);
  await page.locator(before).focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  expect(
    await isFocused(submit(page)),
    "The button must have focus after two Tabs",
  ).toBe(true);
  await page.keyboard.press("Enter");
  await nextFrames(page);
  await expectSubmissions(page, [entries], "Submissions after Enter");
  await page.keyboard.down(" ");
  await nextFrames(page);
  await expectSubmissions(page, [entries], "Submissions while Space is held");
  await page.keyboard.up(" ");
  await nextFrames(page);
  await expectSubmissions(
    page,
    [entries, entries],
    "Submissions after Space is released",
  );
}

/**
 * Scenario: Tab onto the field, then onto the button. Call
 * observeWindowRequests before the fixture loads.
 * Expected: receiving focus submits and navigates nothing, opens no window
 * and keeps focus where Tab put it.
 */
async function expectFocusChangesNothing(page) {
  const id = await field(page).getAttribute("id");
  await page.locator(before).focus();
  await expectNoContextChange(page, async () => {
    await page.keyboard.press("Tab");
    await nextFrames(page);
    await expectFocus(page, id);
    await expectSubmissions(page, [], "Submissions after focus on the field");
    await page.keyboard.press("Tab");
    await nextFrames(page);
    expect(
      await isFocused(submit(page)),
      "The button must keep focus after Tab",
    ).toBe(true);
    await expectSubmissions(page, [], "Submissions after focus on the button");
  });
}

/**
 * Scenario: Tab onto the field and type a query. Call observeWindowRequests
 * before the fixture loads.
 * Expected: the field holds the query, and typing submits and navigates
 * nothing, opens no window and keeps focus in the field.
 */
async function expectTypingChangesNothing(page) {
  const id = await field(page).getAttribute("id");
  await page.locator(before).focus();
  await page.keyboard.press("Tab");
  await expectNoContextChange(page, async () => {
    await page.keyboard.type("tax forms");
    await nextFrames(page);
  });
  expect(await field(page).inputValue(), "Field value").toBe("tax forms");
  await expectSubmissions(page, [], "Submissions after typing");
  await expectFocus(page, id);
}

describe("default variant", () => {
  test("[SR-K01] Tab and Shift+Tab move from the field to the button and out of the form", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectTabOrder(page);
  });

  test("[SR-K02] Enter in the field submits the query once", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectEnterSubmitsOnce(page);
  });

  test("[SR-K03] Enter and Space on the button each submit the query once", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectButtonKeysSubmit(page);
  });

  test("[SR-K04] Focusing the field or the button does not submit, navigate or move focus", async ({
    page,
    openSearch,
  }) => {
    await observeWindowRequests(page);
    await openSearch("default");
    await expectFocusChangesNothing(page);
  });

  test("[SR-K05] Typing in the field does not submit, navigate or move focus", async ({
    page,
    openSearch,
  }) => {
    await observeWindowRequests(page);
    await openSearch("default");
    await expectTypingChangesNothing(page);
  });
});

describe("big variant", () => {
  test("[SR-K01] Tab and Shift+Tab move from the field to the button and out of the form", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectTabOrder(page);
  });

  test("[SR-K02] Enter in the field submits the query once", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectEnterSubmitsOnce(page);
  });

  test("[SR-K03] Enter and Space on the button each submit the query once", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectButtonKeysSubmit(page);
  });

  test("[SR-K04] Focusing the field or the button does not submit, navigate or move focus", async ({
    page,
    openSearch,
  }) => {
    await observeWindowRequests(page);
    await openSearch("big");
    await expectFocusChangesNothing(page);
  });

  test("[SR-K05] Typing in the field does not submit, navigate or move focus", async ({
    page,
    openSearch,
  }) => {
    await observeWindowRequests(page);
    await openSearch("big");
    await expectTypingChangesNothing(page);
  });
});

describe("small variant", () => {
  test("[SR-K01] Tab and Shift+Tab move from the field to the button and out of the form", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small");
    await expectTabOrder(page);
  });

  test("[SR-K02] Enter in the field submits the query once", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small");
    await expectEnterSubmitsOnce(page);
  });

  test("[SR-K03] Enter and Space on the button each submit the query once", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small");
    await expectButtonKeysSubmit(page);
  });

  test("[SR-K04] Focusing the field or the button does not submit, navigate or move focus", async ({
    page,
    openSearch,
  }) => {
    await observeWindowRequests(page);
    await openSearch("small");
    await expectFocusChangesNothing(page);
  });

  test("[SR-K05] Typing in the field does not submit, navigate or move focus", async ({
    page,
    openSearch,
  }) => {
    await observeWindowRequests(page);
    await openSearch("small");
    await expectTypingChangesNothing(page);
  });
});

describe("lang-es variant", () => {
  test("[SR-K01] Tab and Shift+Tab move from the field to the button and out of the form", async ({
    page,
    openSearch,
  }) => {
    await openSearch("lang-es");
    await expectTabOrder(page);
  });

  test("[SR-K02] Enter in the field submits the query once", async ({
    page,
    openSearch,
  }) => {
    await openSearch("lang-es");
    await expectEnterSubmitsOnce(page);
  });

  test("[SR-K03] Enter and Space on the button each submit the query once", async ({
    page,
    openSearch,
  }) => {
    await openSearch("lang-es");
    await expectButtonKeysSubmit(page);
  });

  test("[SR-K04] Focusing the field or the button does not submit, navigate or move focus", async ({
    page,
    openSearch,
  }) => {
    await observeWindowRequests(page);
    await openSearch("lang-es");
    await expectFocusChangesNothing(page);
  });

  test("[SR-K05] Typing in the field does not submit, navigate or move focus", async ({
    page,
    openSearch,
  }) => {
    await observeWindowRequests(page);
    await openSearch("lang-es");
    await expectTypingChangesNothing(page);
  });
});

describe("big-lang-es variant", () => {
  test("[SR-K01] Tab and Shift+Tab move from the field to the button and out of the form", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big-lang-es");
    await expectTabOrder(page);
  });

  test("[SR-K02] Enter in the field submits the query once", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big-lang-es");
    await expectEnterSubmitsOnce(page);
  });

  test("[SR-K03] Enter and Space on the button each submit the query once", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big-lang-es");
    await expectButtonKeysSubmit(page);
  });

  test("[SR-K04] Focusing the field or the button does not submit, navigate or move focus", async ({
    page,
    openSearch,
  }) => {
    await observeWindowRequests(page);
    await openSearch("big-lang-es");
    await expectFocusChangesNothing(page);
  });

  test("[SR-K05] Typing in the field does not submit, navigate or move focus", async ({
    page,
    openSearch,
  }) => {
    await observeWindowRequests(page);
    await openSearch("big-lang-es");
    await expectTypingChangesNothing(page);
  });
});

describe("small-lang-es variant", () => {
  test("[SR-K01] Tab and Shift+Tab move from the field to the button and out of the form", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small-lang-es");
    await expectTabOrder(page);
  });

  test("[SR-K02] Enter in the field submits the query once", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small-lang-es");
    await expectEnterSubmitsOnce(page);
  });

  test("[SR-K03] Enter and Space on the button each submit the query once", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small-lang-es");
    await expectButtonKeysSubmit(page);
  });

  test("[SR-K04] Focusing the field or the button does not submit, navigate or move focus", async ({
    page,
    openSearch,
  }) => {
    await observeWindowRequests(page);
    await openSearch("small-lang-es");
    await expectFocusChangesNothing(page);
  });

  test("[SR-K05] Typing in the field does not submit, navigate or move focus", async ({
    page,
    openSearch,
  }) => {
    await observeWindowRequests(page);
    await openSearch("small-lang-es");
    await expectTypingChangesNothing(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: a keydown handler on the default field submits the form on
   * Enter, before the browser's own submission.
   * Expected: the submission check counts two submissions.
   */
  test(
    "[SR-K02] A field that submits twice on Enter fails the submission check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openSearch("default");
      await field(page).evaluate((input) =>
        input.addEventListener("keydown", (event) => {
          if (event.key === "Enter") input.form.requestSubmit();
        }),
      );
      await expect(expectEnterSubmitsOnce(page)).rejects.toThrow(
        /Submissions after Enter/,
      );
    },
  );

  /**
   * Scenario: a focus handler on the default field submits the form.
   * Expected: the context check counts the submission on focus.
   */
  test(
    "[SR-K04] A submission on focus fails the context check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await observeWindowRequests(page);
      await openSearch("default");
      await field(page).evaluate((input) =>
        input.addEventListener("focus", () => input.form.requestSubmit(), {
          once: true,
        }),
      );
      await expect(expectFocusChangesNothing(page)).rejects.toThrow(
        /Submissions after focus on the field/,
      );
    },
  );

  /**
   * Scenario: an input handler on the default field submits the form.
   * Expected: the context check counts the submission while typing.
   */
  test(
    "[SR-K05] A submission while typing fails the context check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await observeWindowRequests(page);
      await openSearch("default");
      await field(page).evaluate((input) =>
        input.addEventListener("input", () => input.form.requestSubmit(), {
          once: true,
        }),
      );
      await expect(expectTypingChangesNothing(page)).rejects.toThrow(
        /Submissions after typing/,
      );
    },
  );
});
