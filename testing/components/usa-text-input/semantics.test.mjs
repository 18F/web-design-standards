import { describe } from "vitest";
import { test, expect } from "#components/usa-text-input/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  errorInput,
  errorTextarea,
  fillFields,
  input,
  shippedError,
  showcase,
  tabToField,
  textarea,
} from "#components/usa-text-input/fields.mjs";

/**
 * Each of `fields` is the one textbox whose accessible name is exactly its
 * visible label, and that label is painted.
 */
async function expectNamedByLabels(page, fields) {
  for (const field of fields) {
    const named = page.getByRole("textbox", { name: field.label, exact: true });
    expect(await named.count(), `Textboxes named "${field.label}"`).toBe(1);
    expect(
      await named.getAttribute("id"),
      `Textbox named "${field.label}" id`,
    ).toBe(field.id);
    const label = page.locator(`label[for="${field.id}"]`);
    expect(await label.isVisible(), `${field.id} label must be visible`).toBe(
      true,
    );
    expect(
      normalizeSpace(await label.innerText()),
      `${field.id} label text`,
    ).toBe(field.label);
  }
}

/**
 * The field's aria-describedby resolves to its one visible error message,
 * which reads `text` and is exposed as an alert.
 */
async function expectErrorDescribesField(page, field, text) {
  const description = await page.locator(`#${field.id}`).evaluate((element) =>
    (element.getAttribute("aria-describedby") ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => {
        const matches = document.querySelectorAll(`[id="${id}"]`);
        return { id, count: matches.length, text: matches[0]?.textContent };
      }),
  );
  expect(
    description.map((part) => ({ ...part, text: normalizeSpace(part.text) })),
    `${field.id} description`,
  ).toEqual([{ id: field.errorId, count: 1, text }]);
  const message = page.locator(`#${field.errorId}`);
  expect(await message.isVisible(), `${field.errorId} must be visible`).toBe(
    true,
  );
  expect(
    await message.ariaSnapshot(),
    `${field.errorId} in the accessibility tree`,
  ).toBe(`- alert: ${text}`);
}

/** Both fields are textboxes whose values are the text typed into them. */
async function expectTextboxesHoldTypedText(page) {
  await fillFields(page);
  for (const field of [input, textarea])
    expect(
      await page
        .getByRole("textbox", { name: field.label, exact: true })
        .ariaSnapshot(),
      `${field.label} in the accessibility tree`,
    ).toBe(`- textbox "${field.label}": ${normalizeSpace(field.text)}`);
}

/** Both fields report unavailable in the accessibility tree. */
async function expectFieldsDisabled(page) {
  for (const field of [input, textarea])
    expect(
      await page
        .getByRole("textbox", { name: field.label, exact: true })
        .ariaSnapshot(),
      `${field.label} in the accessibility tree`,
    ).toBe(`- textbox "${field.label}" [disabled]`);
}

/**
 * What a screen reader is told on `field`: its textbox in the accessibility
 * tree, with its name, value and states, and the description its
 * aria-describedby or aria-description gives.
 */
async function fieldReadout(page, field) {
  const element = page.locator(`#${field.id}`);
  return {
    textbox: await element.ariaSnapshot(),
    description: normalizeSpace(
      await element.evaluate((node) =>
        [
          ...(node.getAttribute("aria-describedby") ?? "")
            .split(/\s+/)
            .filter(Boolean)
            .map((id) => document.getElementById(id)?.textContent ?? ""),
          node.getAttribute("aria-description") ?? "",
        ].join(" "),
      ),
    ),
  };
}

/**
 * Each field marked successful tells a screen reader something the same
 * field in the default story does not: its textbox or its description
 * differs. `open` loads a variant in `page`.
 */
async function expectSuccessStateExposed(page, open) {
  await open("default");
  const plain = [
    await fieldReadout(page, input),
    await fieldReadout(page, textarea),
  ];
  await open("success");
  for (const [index, field] of [input, textarea].entries())
    expect(
      await fieldReadout(page, field),
      `The success state of ${field.id} must reach the accessibility tree`,
    ).not.toEqual(plain[index]);
}

/** Tab into each field and type: both values stay empty. */
async function expectTypingLeavesFieldsEmpty(page) {
  for (const field of [input, textarea]) {
    await tabToField(page, field);
    await page.keyboard.type("Z9 y8");
  }
  for (const field of [input, textarea])
    expect(
      await page.locator(`#${field.id}`).inputValue(),
      `${field.id} value after typing`,
    ).toBe("");
}

describe("default variant", () => {
  test("[TI-S01] Each field is named by its visible label", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("default");
    await expectNamedByLabels(page, [input, textarea]);
  });

  test("[TI-S03] Both fields are exposed as textboxes holding the typed text", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("default");
    await expectTextboxesHoldTypedText(page);
  });
});

describe("disabled variant", () => {
  test("[TI-S01] Each field is named by its visible label", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("disabled");
    await expectNamedByLabels(page, [input, textarea]);
  });

  test("[TI-S04] Both fields are exposed as disabled", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("disabled");
    await expectFieldsDisabled(page);
  });
});

describe("aria-disabled variant", () => {
  test("[TI-S01] Each field is named by its visible label", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("aria-disabled");
    await expectNamedByLabels(page, [input, textarea]);
  });

  test("[TI-S04] Both fields are exposed as disabled", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("aria-disabled");
    await expectFieldsDisabled(page);
  });

  /**
   * Scenario: Tab into the aria-disabled input and type "Z9 y8", then do the
   * same in the aria-disabled textarea.
   * Expected: both values stay empty, as they would in a field that is
   * really unavailable.
   */
  test(
    "[TI-S05] Typing into fields exposed as disabled leaves them empty",
    { tags: ["TI-ARIA-DISABLED"] },
    async ({ page, openTextInput }) => {
      await openTextInput("aria-disabled");
      await expectTypingLeavesFieldsEmpty(page);
    },
  );
});

describe("error variant", () => {
  test("[TI-S01] Each field is named by its visible label", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("error");
    await expectNamedByLabels(page, [input, textarea]);
  });

  test("[TI-S02] Each error message is an alert that describes its field", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("error");
    await expectErrorDescribesField(page, errorInput, shippedError);
    await expectErrorDescribesField(page, errorTextarea, shippedError);
  });
});

describe("success configuration", () => {
  /**
   * Scenario: read what a screen reader gets on each field, its textbox with
   * name, value and states and its description, in the default story and
   * then in the success state.
   * Expected: each field marked successful exposes something more, such as
   * a state or a description, so a screen reader user learns what the green
   * border shows.
   */
  test(
    "[TI-S08] Each field marked successful exposes its success state",
    { tags: ["TI-SUCCESS-STATE-MISSING"] },
    async ({ page, openTextInput }) => {
      await expectSuccessStateExposed(page, openTextInput);
    },
  );
});

describe("showcase variant", () => {
  test("[TI-S01] Each field is named by its visible label", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("showcase");
    await expectNamedByLabels(page, showcase);
  });

  test("[TI-S02] Each error message is an alert that describes its field", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("showcase");
    await expectErrorDescribesField(
      page,
      showcase.find((field) => field.errorId),
      shippedError,
    );
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the input's label loses its for attribute.
   * Expected: the naming check finds no textbox named with the label.
   */
  test(
    "[TI-S01] A label not tied to its input fails the naming check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await openTextInput("default");
      await page
        .locator(`label[for="${input.id}"]`)
        .evaluate((label) => label.removeAttribute("for"));
      await expect(
        expectNamedByLabels(page, [input, textarea]),
      ).rejects.toThrow(`Textboxes named "${input.label}"`);
    },
  );

  /**
   * Scenario: the error story's input loses aria-describedby.
   * Expected: the description check rejects the input with no description.
   */
  test(
    "[TI-S02] An error message not linked to its field fails the description check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await openTextInput("error");
      await page
        .locator(`#${errorInput.id}`)
        .evaluate((field) => field.removeAttribute("aria-describedby"));
      await expect(
        expectErrorDescribesField(page, errorInput, shippedError),
      ).rejects.toThrow(`${errorInput.id} description`);
    },
  );

  /**
   * Scenario: the error story's input message loses role="alert".
   * Expected: the description check rejects a message that is not an alert.
   */
  test(
    "[TI-S02] An error message without the alert role fails the description check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await openTextInput("error");
      await page
        .locator(`#${errorInput.errorId}`)
        .evaluate((message) => message.removeAttribute("role"));
      await expect(
        expectErrorDescribesField(page, errorInput, shippedError),
      ).rejects.toThrow(`${errorInput.errorId} in the accessibility tree`);
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: once the success state loads, each field gets a visible
   * "Looks good." note linked to it with aria-describedby.
   * Expected: the success state check accepts both fields, so its rejection
   * of the shipped state is not a measuring fault.
   */
  test(
    "[TI-S08] Each field marked successful with a linked note passes the success state check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await expectSuccessStateExposed(page, async (variant) => {
        await openTextInput(variant);
        await page.locator(".usa-input--success").evaluateAll((fields) => {
          for (const field of fields) {
            const note = document.createElement("span");
            note.id = `${field.id}-success`;
            note.className = "usa-hint";
            note.textContent = "Looks good.";
            field.after(note);
            field.setAttribute("aria-describedby", note.id);
          }
        });
      });
    },
  );

  /**
   * Scenario: the aria-disabled input and textarea are also made readonly,
   * so the browser refuses typing.
   * Expected: the typing check accepts both empty fields, so its rejection of
   * the shipped story is not a measuring fault.
   */
  test(
    "[TI-S05] Each aria-disabled field made read-only passes the typing check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await openTextInput("aria-disabled");
      await page.locator(".usa-input, .usa-textarea").evaluateAll((fields) => {
        for (const field of fields) field.readOnly = true;
      });
      await expectTypingLeavesFieldsEmpty(page);
    },
  );
});
