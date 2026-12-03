import { describe } from "vitest";
import { test, expect } from "#components/usa-form/browser.mjs";
import {
  expectNoContextChange,
  expectNoLoggedChange,
  observeWindowRequests,
  watchContext,
} from "#support/context.mjs";
import { expectFocusSequence, tabTo } from "#support/focus.mjs";
import {
  after,
  before,
  expectStopSequence,
  fieldsOf,
  focusedStop,
  forms,
  multipleLinks,
  stop,
  stopsOf,
  toggleButton,
  toggleState,
} from "#components/usa-form/form.mjs";

/**
 * Tab from the sentinel visits `stops` in order, then the next control;
 * Shift+Tab walks back out the same way.
 */
async function expectTabThroughStops(page, stops) {
  await page.locator(`#${before}`).focus();
  await expectStopSequence(page, "Tab", [...stops, after]);
  await expectStopSequence(
    page,
    "Shift+Tab",
    [...stops].reverse().concat(before),
  );
}

/** Tab and Shift+Tab each cross the example within `limit` presses. */
async function expectNoTrap(page, limit) {
  await tabTo(page, `#${after}`, { from: `#${before}`, limit });
  await tabTo(page, `#${before}`, { key: "Shift+Tab", limit });
}

/**
 * Space and then Enter on the show password button each flip every
 * controlled field between masked and shown and the button's text between
 * its show and hide wording, with focus left on the button and nothing
 * submitted.
 */
async function expectKeysToggleInPlace(page, variant) {
  const { toggle } = forms[variant];
  await tabTo(page, toggleButton(page), { from: `#${before}` });
  await watchContext(page);
  for (const [key, shown] of [
    ["Space", true],
    ["Enter", false],
  ]) {
    await page.keyboard.press(key);
    const { text, types } = await toggleState(page);
    expect({ text, types }, `Button and fields after ${key}`).toEqual({
      text: shown ? toggle.hide : toggle.show,
      types: toggle.controls.map(() => (shown ? "text" : "password")),
    });
    expect(await focusedStop(page), `Focus after ${key}`).toBe(
      stop.button(text),
    );
  }
  expect(
    (await page.evaluate(() => window.contextChanges)).join("; "),
    "Context changes",
  ).toBe("");
}

/**
 * Tab from the sentinel through `stops` focuses each once and changes
 * nothing else: no submit, navigation, window or extra focus move.
 */
async function expectFocusChangesNothing(page, stops) {
  await page.locator(`#${before}`).focus();
  await watchContext(page);
  await expectNoContextChange(page, () =>
    expectStopSequence(page, "Tab", stops),
  );
  const changes = await page.evaluate(() => window.contextChanges);
  expect(
    changes.filter((change) => !change.startsWith("focus ")).join("; "),
    "Changes other than focus",
  ).toBe("");
  expect(changes, "Focus moves").toHaveLength(stops.length);
}

/**
 * Typing each field's sample entry, or choosing a State option by typing,
 * changes only that field: nothing submits, navigates or moves focus.
 */
async function expectEntryChangesNothing(page, variant) {
  for (const field of fieldsOf(variant)) {
    await tabTo(page, `#${field.id}`, { from: `#${before}` });
    await watchContext(page);
    await expectNoContextChange(page, () => page.keyboard.type(field.keys));
    expect(
      await page.locator(`#${field.id}`).inputValue(),
      `Value of ${field.id} after typing "${field.keys}"`,
    ).toBe(field.keys);
    await expectNoLoggedChange(page, field);
  }
}

describe("mailing address variant", () => {
  test("[FM-K01] Tab and Shift+Tab move through the fields in order and out", async ({
    page,
    openForm,
  }) => {
    await openForm("mailing-address");
    await expectTabThroughStops(page, stopsOf("mailing-address"));
  });

  test("[FM-K05] Focusing each field with Tab does not submit, navigate or move focus", async ({
    page,
    openForm,
  }) => {
    await observeWindowRequests(page);
    await openForm("mailing-address");
    await expectFocusChangesNothing(page, stopsOf("mailing-address"));
  });

  test("[FM-K06] Typing an address and choosing a state do not submit, navigate or move focus", async ({
    page,
    openForm,
  }) => {
    await observeWindowRequests(page);
    await openForm("mailing-address");
    await expectEntryChangesNothing(page, "mailing-address");
  });
});

describe("name variant", () => {
  test("[FM-K01] Tab and Shift+Tab move through the fields in order and out", async ({
    page,
    openForm,
  }) => {
    await openForm("name");
    await expectTabThroughStops(page, stopsOf("name"));
  });

  test("[FM-K06] Typing each name does not submit, navigate or move focus", async ({
    page,
    openForm,
  }) => {
    await observeWindowRequests(page);
    await openForm("name");
    await expectEntryChangesNothing(page, "name");
  });
});

describe("reset password variant", () => {
  test("[FM-K01] Tab and Shift+Tab move through the fields and buttons in order and out", async ({
    page,
    openForm,
  }) => {
    await openForm("reset-password");
    await expectTabThroughStops(page, stopsOf("reset-password"));
  });

  test("[FM-K04] Space and Enter show and hide both passwords with focus left on the button", async ({
    page,
    openForm,
  }) => {
    await openForm("reset-password");
    await expectKeysToggleInPlace(page, "reset-password");
  });

  test("[FM-K06] Typing the new passwords does not submit, navigate or move focus", async ({
    page,
    openForm,
  }) => {
    await observeWindowRequests(page);
    await openForm("reset-password");
    await expectEntryChangesNothing(page, "reset-password");
  });
});

describe("sign in variant", () => {
  test("[FM-K01] Tab and Shift+Tab move through the fields, buttons and link in order and out", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in");
    await expectTabThroughStops(page, stopsOf("sign-in"));
  });

  test("[FM-K04] Space and Enter show and hide the password with focus left on the button", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in");
    await expectKeysToggleInPlace(page, "sign-in");
  });

  test("[FM-K05] Focusing each field, button and link with Tab does not submit, navigate or move focus", async ({
    page,
    openForm,
  }) => {
    await observeWindowRequests(page);
    await openForm("sign-in");
    await expectFocusChangesNothing(page, stopsOf("sign-in"));
  });

  test("[FM-K06] Typing an email and password does not submit, navigate or move focus", async ({
    page,
    openForm,
  }) => {
    await observeWindowRequests(page);
    await openForm("sign-in");
    await expectEntryChangesNothing(page, "sign-in");
  });
});

describe("spanish sign in variant", () => {
  test("[FM-K01] Tab and Shift+Tab move through the fields, buttons and link in order and out", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-spanish");
    await expectTabThroughStops(page, stopsOf("sign-in-spanish"));
  });

  test("[FM-K04] Space and Enter show and hide the password with focus left on the button", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-spanish");
    await expectKeysToggleInPlace(page, "sign-in-spanish");
  });
});

describe("multiple sign in variant", () => {
  test("[FM-K01] Tab and Shift+Tab move through the sign-in options and calls to action in order", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-multiple");
    await expectTabThroughStops(
      page,
      multipleLinks("sign-in-multiple").map(stop.link),
    );
  });
});

describe("spanish multiple sign in variant", () => {
  test("[FM-K01] Tab and Shift+Tab move through the sign-in options and calls to action in order", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-multiple-spanish");
    await expectTabThroughStops(
      page,
      multipleLinks("sign-in-multiple-spanish").map(stop.link),
    );
  });
});

describe("error variant", () => {
  test("[FM-K02] Tab and Shift+Tab cross the error collection without a trap", async ({
    page,
    openForm,
  }) => {
    await openForm("error");
    await expectNoTrap(page, 40);
  });
});

describe("disabled variant", () => {
  test("[FM-K03] Tab and Shift+Tab skip every disabled control", async ({
    page,
    openForm,
  }) => {
    await openForm("disabled");
    await page.locator(`#${before}`).focus();
    await expectFocusSequence(page, "Tab", [after]);
    await expectFocusSequence(page, "Shift+Tab", [before]);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the sign-in show password button gets tabindex="-1".
   * Expected: the third Tab press lands on the submit button, not the show
   * password button.
   */
  test(
    "[FM-K01] A show password button out of the Tab order fails the Tab order check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("sign-in");
      await toggleButton(page).evaluate((button) =>
        button.setAttribute("tabindex", "-1"),
      );
      await expect(
        expectTabThroughStops(page, stopsOf("sign-in")),
      ).rejects.toThrow("Tab press 3");
    },
  );

  /**
   * Scenario: the error collection's text input swallows Tab.
   * Expected: the trap check stops at the text input.
   */
  test(
    "[FM-K02] A field that swallows Tab fails the trap check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("error");
      await page.locator("#input-type-text").evaluate((input) =>
        input.addEventListener("keydown", (event) => {
          if (event.key === "Tab") event.preventDefault();
        }),
      );
      await expect(expectNoTrap(page, 40)).rejects.toThrow(
        "focus is on input#input-type-text",
      );
    },
  );

  /**
   * Scenario: the disabled collection's text input is enabled again.
   * Expected: the first Tab press lands on the text input, not after the
   * collection.
   */
  test(
    "[FM-K03] An enabled field in the disabled collection fails the disabled skip check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("disabled");
      await page
        .locator("#input-type-text")
        .evaluate((input) => input.removeAttribute("disabled"));
      await page.locator(`#${before}`).focus();
      await expect(expectFocusSequence(page, "Tab", [after])).rejects.toThrow(
        "input-type-text",
      );
    },
  );

  /**
   * Scenario: the sign-in show password button moves focus to the password
   * field after it toggles.
   * Expected: the in-place check rejects focus on the password field.
   */
  test(
    "[FM-K04] A show password button that moves focus fails the in-place toggle check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("sign-in");
      await toggleButton(page).evaluate((button) =>
        button.addEventListener("click", () =>
          document.getElementById("password-sign-in").focus(),
        ),
      );
      await expect(expectKeysToggleInPlace(page, "sign-in")).rejects.toThrow(
        "Focus after Space",
      );
    },
  );

  /**
   * Scenario: the sign-in email field sends focus on to the password field
   * when it is focused.
   * Expected: the focus check rejects the extra focus move.
   */
  test(
    "[FM-K05] A field that moves focus on focus fails the focus change check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await observeWindowRequests(page);
      await openForm("sign-in");
      await page
        .locator("#email")
        .evaluate((input) =>
          input.addEventListener("focus", () =>
            document.getElementById("password-sign-in").focus(),
          ),
        );
      await expect(
        expectFocusChangesNothing(page, stopsOf("sign-in")),
      ).rejects.toThrow("Tab press 1");
    },
  );

  /**
   * Scenario: the City field submits the address form once it holds ten
   * characters.
   * Expected: the entry check logs the submit and rejects the typing.
   */
  test(
    "[FM-K06] A field that submits while typing fails the context change check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await observeWindowRequests(page);
      await openForm("mailing-address");
      await page.locator("#city").evaluate((input) =>
        input.addEventListener("input", () => {
          if (input.value.length === 10) input.form.requestSubmit();
        }),
      );
      await expect(
        expectEntryChangesNothing(page, "mailing-address"),
      ).rejects.toThrow("Context changes: expected 'submit usa-form");
    },
  );
});
