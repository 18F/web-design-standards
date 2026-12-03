import { describe } from "vitest";
import { test, expect } from "#components/usa-character-count/browser.mjs";
import {
  countState,
  input,
  tabToField,
  textarea,
  typeCount,
} from "#components/usa-character-count/count.mjs";

const fields = [input, textarea];

const snapshot = (page) =>
  page.locator("#character-count-example").ariaSnapshot();

/**
 * Each field's accessible name is exactly its visible label, and its
 * aria-describedby resolves, in order, to the limit message and then the
 * visible hint. The label and hint are painted; the limit message is kept for
 * screen readers only because the live count replaces it on screen.
 */
async function expectNamedAndDescribed(page) {
  for (const field of fields) {
    expect(
      await page
        .getByRole("textbox", { name: field.label, exact: true })
        .evaluate((element) => element.id),
    ).toBe(field.id);
    const label = page.locator(`label[for="${field.id}"]`);
    expect(await label.isVisible()).toBe(true);
    expect((await label.innerText()).trim()).toBe(field.label);
    const description = await page.locator(`#${field.id}`).evaluate((element) =>
      element
        .getAttribute("aria-describedby")
        .split(/\s+/)
        .map((id) => {
          const matches = document.querySelectorAll(`[id="${id}"]`);
          return {
            count: matches.length,
            text: matches[0]?.textContent.trim(),
            srOnly: matches[0]?.classList.contains("usa-sr-only"),
          };
        }),
    );
    expect(description).toEqual([
      { count: 1, text: field.limitMessage, srOnly: true },
      { count: 1, text: field.hint, srOnly: false },
    ]);
    expect(await page.getByText(field.hint, { exact: true }).isVisible()).toBe(
      true,
    );
  }
}

/**
 * The painted count is aria-hidden and a separate screen-reader-only status
 * carries the same text in a polite live region, so the accessibility tree
 * reads the count once. After typing settles both copies agree.
 */
async function expectOneExposedCountCopy(page) {
  for (const field of fields) {
    const parts = await page.locator(`#${field.id}`).evaluate((element) => {
      const root = element.closest(".usa-character-count");
      const visible = root.querySelector(".usa-character-count__status");
      const status = root.querySelector(".usa-character-count__sr-status");
      return {
        visibleHidden: visible.getAttribute("aria-hidden"),
        statusHidden: status.closest("[aria-hidden]") !== null,
        statusSrOnly: status.classList.contains("usa-sr-only"),
        statusCount: root.querySelectorAll(".usa-character-count__sr-status")
          .length,
      };
    });
    expect(parts).toEqual({
      visibleHidden: "true",
      statusHidden: false,
      statusSrOnly: true,
      statusCount: 1,
    });
  }
  await expect
    .poll(async () => (await countState(page, input)).live, { timeout: 1000 })
    .toBe("polite");
  await typeCount(page, input, 3);
  expect(await countState(page, input)).toMatchObject({
    visible: "22 characters left",
    screenReader: "22 characters left",
    live: "polite",
  });
  const tree = await snapshot(page);
  for (const count of ["22 characters left", "50 characters allowed"])
    expect(tree.split(count).length - 1, `${count} read once\n${tree}`).toBe(1);
}

/** Each field is a textbox whose value is what was typed. */
async function expectTextboxRoleAndValue(page) {
  for (const field of fields) {
    await tabToField(page, field);
    await page.keyboard.type("Draft 1");
    expect(
      await page
        .getByRole("textbox", { name: field.label, exact: true })
        .ariaSnapshot(),
    ).toBe(`- textbox "${field.label}": Draft 1`);
  }
}

/** Both fields report unavailable in the accessibility tree. */
async function expectBothFieldsDisabled(page) {
  for (const field of fields)
    expect(
      await page
        .getByRole("textbox", { name: field.label, exact: true })
        .ariaSnapshot(),
    ).toBe(`- textbox "${field.label}" [disabled]`);
}

/**
 * A field exposed as disabled must not accept typing: its value stays empty
 * and its count keeps the untouched limit.
 */
async function expectAriaDisabledRejectsTyping(page) {
  for (const field of fields) {
    await tabToField(page, field);
    await page.keyboard.type("abc");
    expect(await page.locator(`#${field.id}`).inputValue()).toBe("");
    expect((await countState(page, field)).visible).toBe(
      `${field.limit} characters allowed`,
    );
  }
}

describe("default variant", () => {
  test("[CC-S01] Each field is named by its visible label and described by the limit message and hint", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await expectNamedAndDescribed(page);
  });

  test("[CC-S02] The painted count is hidden from the accessibility tree and a polite status reads it once", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await expectOneExposedCountCopy(page);
  });

  /**
   * Scenario: the painted counts lose aria-hidden, so the accessibility tree
   * holds two copies of each count.
   * Expected: the read-once check rejects the exposed painted count.
   */
  test(
    "[CC-S02] A painted count left in the accessibility tree fails the read-once check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await openCharacterCount();
      await page
        .locator(".usa-character-count__status")
        .evaluateAll((elements) =>
          elements.forEach((element) => element.removeAttribute("aria-hidden")),
        );
      await expect(expectOneExposedCountCopy(page)).rejects.toThrow(
        /to deeply equal/,
      );
    },
  );

  test("[CC-S03] Each field is exposed as a textbox whose value is the typed text", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await expectTextboxRoleAndValue(page);
  });
});

describe("disabled variant", () => {
  test("[CC-S04] Both fields are exposed as disabled", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount("disabled");
    await expectBothFieldsDisabled(page);
  });

  test("[CC-S01] Each field is named by its visible label and described by the limit message and hint", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount("disabled");
    await expectNamedAndDescribed(page);
  });
});

describe("aria-disabled variant", () => {
  test("[CC-S04] Both fields are exposed as disabled", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount("aria-disabled");
    await expectBothFieldsDisabled(page);
  });

  /**
   * Scenario: Tab into the aria-disabled input and textarea and type "abc".
   * Expected: each value stays empty and its count still shows the untouched
   * "characters allowed" limit.
   */
  test(
    "[CC-S05] Typing into a field exposed as disabled changes neither its value nor its count",
    { tags: ["CC-ARIA-DISABLED"] },
    async ({ page, openCharacterCount }) => {
      await openCharacterCount("aria-disabled");
      await expectAriaDisabledRejectsTyping(page);
    },
  );

  test("[CC-S01] Each field is named by its visible label and described by the limit message and hint", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount("aria-disabled");
    await expectNamedAndDescribed(page);
  });
});
