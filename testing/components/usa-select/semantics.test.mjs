import { describe } from "vitest";
import { test, expect } from "#components/usa-select/browser.mjs";
import {
  chosen,
  clickOption,
  label,
  multipleOptions,
  selectId,
  selectState,
  singleOptions,
  tabToSelect,
} from "#components/usa-select/select.mjs";

/**
 * The accessibility tree of a `role` named by the label, with one option line
 * per text in `options`, marked selected when its index is in `selected`.
 * `disabled` marks the select and, with "options", each option too.
 */
function tree(role, options, { selected = [], disabled } = {}) {
  const optionFlag = disabled === "options" ? " [disabled]" : "";
  return [
    `- ${role} "${label}"${disabled ? " [disabled]" : ""}:`,
    ...options.map(
      (text, index) =>
        `  - option "${text}"${optionFlag}${selected.includes(index) ? " [selected]" : ""}`,
    ),
  ].join("\n");
}

const snapshot = (page, role) =>
  page.getByRole(role, { name: label, exact: true }).ariaSnapshot();

/** The select's accessible name is exactly its visible label. */
async function expectNamedByLabel(page, role) {
  expect(
    await page
      .getByRole(role, { name: label, exact: true })
      .evaluate((element) => element.id),
  ).toBe(selectId);
  const labelElement = page.locator(`label[for="${selectId}"]`);
  expect(await labelElement.isVisible()).toBe(true);
  expect((await labelElement.innerText()).trim()).toBe(label);
}

describe("default variant", () => {
  test("[SL-S01] The select is named by its visible label", async ({
    page,
    openSelect,
  }) => {
    await openSelect();
    await expectNamedByLabel(page, "combobox");
  });

  test("[SL-S02] The select is exposed as a combo box with its options and the first one selected", async ({
    page,
    openSelect,
  }) => {
    await openSelect();
    expect(await snapshot(page, "combobox")).toBe(
      tree("combobox", singleOptions, { selected: [0] }),
    );
  });

  test("[SL-S03] A typed letter moves the selected state to the option it chooses", async ({
    page,
    openSelect,
  }) => {
    await openSelect();
    await tabToSelect(page);
    await page.keyboard.press("o");
    expect(await snapshot(page, "combobox")).toBe(
      tree("combobox", singleOptions, { selected: [1] }),
    );
  });
});

describe("multiple variant", () => {
  test("[SL-S01] The select is named by its visible label", async ({
    page,
    openSelect,
  }) => {
    await openSelect("multiple");
    await expectNamedByLabel(page, "listbox");
  });

  test("[SL-S02-multiple] The select is exposed as a list box with its options and none selected", async ({
    page,
    openSelect,
  }) => {
    await openSelect("multiple");
    expect(await snapshot(page, "listbox")).toBe(
      tree("listbox", multipleOptions),
    );
  });

  test("[SL-S07] Each option added to the choice is exposed as selected", async ({
    page,
    openSelect,
  }) => {
    await openSelect("multiple");
    await clickOption(page, 1);
    await clickOption(page, 3, ["ControlOrMeta"]);
    expect(await snapshot(page, "listbox")).toBe(
      tree("listbox", multipleOptions, { selected: [1, 3] }),
    );
  });
});

describe("disabled variant", () => {
  test("[SL-S01] The select is named by its visible label", async ({
    page,
    openSelect,
  }) => {
    await openSelect("disabled");
    await expectNamedByLabel(page, "combobox");
  });

  test("[SL-S04] The select is exposed as disabled", async ({
    page,
    openSelect,
  }) => {
    await openSelect("disabled");
    expect(await snapshot(page, "combobox")).toBe(
      tree("combobox", singleOptions, { selected: [0], disabled: true }),
    );
  });
});

describe("aria-disabled variant", () => {
  test("[SL-S01] The select is named by its visible label", async ({
    page,
    openSelect,
  }) => {
    await openSelect("aria-disabled");
    await expectNamedByLabel(page, "combobox");
  });

  test("[SL-S05] The select and its options are exposed as disabled", async ({
    page,
    openSelect,
  }) => {
    await openSelect("aria-disabled");
    expect(await snapshot(page, "combobox")).toBe(
      tree("combobox", singleOptions, { selected: [0], disabled: "options" }),
    );
  });

  /**
   * Scenario: Tab into the aria-disabled select and type "o".
   * Expected: the first option stays chosen.
   */
  test(
    "[SL-S06] Typing leaves the choice of a select exposed as disabled unchanged",
    { tags: ["SL-ARIA-DISABLED"] },
    async ({ page, openSelect }) => {
      await openSelect("aria-disabled");
      await tabToSelect(page);
      await page.keyboard.press("o");
      expect(await selectState(page)).toEqual(await chosen(page, 0));
    },
  );
});
