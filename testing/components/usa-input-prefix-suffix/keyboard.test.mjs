import { describe } from "vitest";
import { test, expect } from "#components/usa-input-prefix-suffix/browser.mjs";
import {
  expectNoContextChange,
  expectNoLoggedChange,
  expectTabChangesOnlyFocus,
  observeWindowRequests,
  watchContext,
} from "#support/context.mjs";
import { expectFocusSequence } from "#support/focus.mjs";
import {
  after,
  before,
  card,
  errorCard,
  input,
  tabToField,
  typeValue,
  weight,
} from "#components/usa-input-prefix-suffix/fields.mjs";

/**
 * Tab from the sentinel visits each of `ids` and the next control; Shift+Tab
 * walks back out the same way.
 */
async function expectTabThrough(page, ids) {
  await page.locator(`#${before}`).focus();
  await expectFocusSequence(page, "Tab", [...ids, after]);
  await expectFocusSequence(page, "Shift+Tab", [...ids.toReversed(), before]);
}

/** Tab and Shift+Tab pass over every field, from one sentinel to the other. */
async function expectFieldsSkipped(page) {
  await page.locator(`#${before}`).focus();
  await expectFocusSequence(page, "Tab", [after]);
  await expectFocusSequence(page, "Shift+Tab", [before]);
}

/**
 * Typing the field's value enters it unchanged, and nothing submits,
 * navigates or moves focus.
 */
async function expectTypingChangesNothing(page, field) {
  await tabToField(page, field);
  await watchContext(page);
  await expectNoContextChange(page, async () => {
    await page.keyboard.type(field.value);
  });
  expect(await input(page, field).inputValue()).toBe(field.value);
  await expectNoLoggedChange(page, field);
}

describe("prefix variant", () => {
  test("[PS-K01] Tab and Shift+Tab move into and out of each field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix");
    await expectTabThrough(page, [card.id, errorCard.id]);
  });

  test("[PS-K02] Typing a card number enters it in each field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix");
    await typeValue(page, card);
    await typeValue(page, errorCard);
  });

  test("[PS-K03] Focusing the field with Tab does not submit, navigate or move focus", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await observeWindowRequests(page);
    await openInputPrefixSuffix("prefix");
    await expectTabChangesOnlyFocus(page, card, { previous: before });
  });

  test("[PS-K04] Typing in the field does not submit, navigate or move focus", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await observeWindowRequests(page);
    await openInputPrefixSuffix("prefix");
    await expectTypingChangesNothing(page, card);
  });
});

describe("disabled prefix variant", () => {
  test("[PS-K05] Tab and Shift+Tab skip the disabled field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix-disabled");
    await expectFieldsSkipped(page);
  });
});

describe("aria-disabled prefix variant", () => {
  test("[PS-K06] Tab and Shift+Tab still reach the aria-disabled field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix-aria-disabled");
    await expectTabThrough(page, [card.id]);
  });
});

describe("suffix variant", () => {
  test("[PS-K01] Tab and Shift+Tab move into and out of the field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix");
    await expectTabThrough(page, [weight.id]);
  });

  test("[PS-K02] Typing a weight enters it in the field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix");
    await typeValue(page, weight);
  });

  test("[PS-K03] Focusing the field with Tab does not submit, navigate or move focus", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await observeWindowRequests(page);
    await openInputPrefixSuffix("suffix");
    await expectTabChangesOnlyFocus(page, weight, { previous: before });
  });

  test("[PS-K04] Typing in the field does not submit, navigate or move focus", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await observeWindowRequests(page);
    await openInputPrefixSuffix("suffix");
    await expectTypingChangesNothing(page, weight);
  });
});

describe("disabled suffix variant", () => {
  test("[PS-K05] Tab and Shift+Tab skip the disabled field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix-disabled");
    await expectFieldsSkipped(page);
  });
});

describe("aria-disabled suffix variant", () => {
  test("[PS-K06] Tab and Shift+Tab still reach the aria-disabled field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix-aria-disabled");
    await expectTabThrough(page, [weight.id]);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the weight field gets tabindex="-1", which takes it out of the
   * tab order.
   * Expected: the tab sequence check rejects the Tab that skips the field.
   */
  test(
    "[PS-K01] A field taken out of the tab order fails the tab sequence check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("suffix");
      await input(page, weight).evaluate((field) =>
        field.setAttribute("tabindex", "-1"),
      );
      await expect(expectTabThrough(page, [weight.id])).rejects.toThrow(
        `expected '${after}' to be '${weight.id}'`,
      );
    },
  );

  /**
   * Scenario: the disabled weight field loses its disabled attribute.
   * Expected: the skip check rejects the Tab that stops on the field.
   */
  test(
    "[PS-K05] A field without its disabled attribute fails the skip check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("suffix-disabled");
      await input(page, weight).evaluate((field) =>
        field.removeAttribute("disabled"),
      );
      await expect(expectFieldsSkipped(page)).rejects.toThrow(
        `expected '${weight.id}' to be '${after}'`,
      );
    },
  );

  /**
   * Scenario: the weight field submits its form whenever it receives focus.
   * Expected: the check logs the submission after the focus change and
   * rejects the Tab.
   */
  test(
    "[PS-K03] A field that submits on focus fails the context change check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await observeWindowRequests(page);
      await openInputPrefixSuffix("suffix");
      await input(page, weight).evaluate((field) =>
        field.addEventListener("focus", () => field.form.requestSubmit()),
      );
      await expect(
        expectTabChangesOnlyFocus(page, weight, { previous: before }),
      ).rejects.toThrow("'submit usa-form'");
    },
  );

  /**
   * Scenario: the weight field submits its form on the keyup of every typed
   * character.
   * Expected: the check logs the submission and rejects the typing.
   */
  test(
    "[PS-K04] A field that submits on keyup fails the context change check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await observeWindowRequests(page);
      await openInputPrefixSuffix("suffix");
      await input(page, weight).evaluate((field) =>
        field.addEventListener("keyup", (event) => {
          if (event.key.length === 1) field.form.requestSubmit();
        }),
      );
      await expect(expectTypingChangesNothing(page, weight)).rejects.toThrow(
        "Context changes: expected 'submit usa-form",
      );
    },
  );

  /**
   * Scenario: the card field moves focus to the next field once it holds 16
   * digits.
   * Expected: the check logs the focus change and rejects the typing.
   */
  test(
    "[PS-K04] A field that moves focus once full fails the context change check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await observeWindowRequests(page);
      await openInputPrefixSuffix("prefix");
      await input(page, card).evaluate((field, next) => {
        field.addEventListener("input", () => {
          if (field.value.length === 16) document.getElementById(next).focus();
        });
      }, errorCard.id);
      await expect(expectTypingChangesNothing(page, card)).rejects.toThrow(
        `Context changes: expected 'focus ${errorCard.id}'`,
      );
    },
  );
});
