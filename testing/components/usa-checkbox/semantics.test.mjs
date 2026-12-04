import { describe } from "vitest";
import { test, expect } from "#components/usa-checkbox/browser.mjs";
import { expectFocus, pressTimes } from "#support/focus.mjs";
import {
  description,
  instruction,
  names,
} from "#components/usa-checkbox/example.mjs";

/**
 * Each label is visible and is the checkbox's exact accessible name within
 * its group.
 */
async function expectEachCheckboxNamedByItsLabel(page) {
  const inputs = page.locator('input[type="checkbox"]');
  for (const input of await inputs.all()) {
    const label = await input.evaluate((element) =>
      [...element.labels]
        .map((item) => item.textContent)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim(),
    );
    expect(label.length).toBeGreaterThan(0);
    const id = await input.getAttribute("id");
    expect(await page.locator(`label[for="${id}"]`).isVisible()).toBe(true);
    const group = input.locator("xpath=ancestor::fieldset");
    expect(
      await group
        .getByRole("checkbox", { name: label, exact: true })
        .getAttribute("id"),
    ).toBe(id);
  }
}

/** The legend names the group role, and each group holds four choices. */
async function expectGroupsNamedByLegend(page, { groups }) {
  expect(
    await page.getByRole("group", { name: instruction, exact: true }).count(),
  ).toBe(groups);
  for (const fieldset of await page.locator("fieldset").all()) {
    expect(await fieldset.locator("legend").isVisible()).toBe(true);
    expect(await fieldset.getByRole("checkbox").count()).toBe(4);
  }
}

/** Every ID on the page is unique, and each label targets exactly one input. */
async function expectUniqueIdsAndSingleLabelTargets(page) {
  const ids = await page
    .locator("[id]")
    .evaluateAll((elements) => elements.map((element) => element.id));
  expect(ids.length).toBeGreaterThan(0);
  expect(new Set(ids).size).toBe(ids.length);
  const labels = await page.locator(".usa-checkbox__label").all();
  expect(labels.length).toBeGreaterThan(0);
  for (const label of labels) {
    const id = await label.getAttribute("for");
    expect(await page.locator(`input[id="${id}"]`).count()).toBe(1);
  }
}

/**
 * In every group the first choice is checked, the third is neither checked
 * nor mixed, and the fourth is disabled.
 */
async function expectInitialStatesExposed(page) {
  for (const fieldset of await page.locator("fieldset").all()) {
    const inputs = fieldset.getByRole("checkbox");
    expect(await inputs.nth(0).ariaSnapshot()).toContain("[checked]");
    expect(await inputs.nth(2).ariaSnapshot()).not.toMatch(
      /\[checked(?:=mixed)?\]/,
    );
    expect(await inputs.nth(3).ariaSnapshot()).toContain("[disabled]");
  }
}

async function expectEveryCheckboxDisabled(page) {
  const inputs = page.locator("fieldset").getByRole("checkbox");
  for (const input of await inputs.all())
    expect(await input.ariaSnapshot()).toContain("[disabled]");
}

/**
 * The shipped data-indeterminate attribute paints a bar but never sets the
 * input's indeterminate DOM state. The known-issue tag comes off when both
 * standard and tile expose mixed, then clear it on activation.
 */
const mixedCheckbox = (page) =>
  page.locator('input[value="frederick-douglass"]');

const checkboxImage = (label) =>
  label.evaluate(
    (element) => getComputedStyle(element, "::before").backgroundImage,
  );

async function expectMixedStateExposed(page) {
  const input = mixedCheckbox(page);
  expect(await input.evaluate((element) => element.indeterminate)).toBe(true);
  expect(await input.ariaSnapshot()).toContain("[checked=mixed]");
}

async function expectSpaceClearsMixedState(page) {
  const input = mixedCheckbox(page);
  const id = await input.getAttribute("id");
  const label = page.locator(`label[for="${id}"]`);
  const mixedImage = await checkboxImage(label);
  expect(mixedImage).toContain("checkbox-indeterminate");
  expect(await input.evaluate((element) => element.indeterminate)).toBe(true);
  await pressTimes(page, "Tab", 3);
  await expectFocus(page, id);
  await page.keyboard.press("Space");
  expect(await input.isChecked()).toBe(true);
  expect(await input.evaluate((element) => element.indeterminate)).toBe(false);
  const snapshot = await input.ariaSnapshot();
  expect(snapshot).toContain("[checked]");
  expect(snapshot).not.toContain("[checked=mixed]");
  expect(await checkboxImage(label)).not.toBe(mixedImage);
}

/**
 * Every ID on the page is unique, and in each group every label target and
 * aria-describedby reference resolves to exactly one element inside that same
 * group. Returns the measurements so a control can inspect a broken
 * composition.
 */
function groupReferences(page) {
  return page.evaluate(() => {
    const ids = [...document.querySelectorAll("[id]")].map(({ id }) => id);
    const duplicates = [
      ...new Set(ids.filter((id, index) => ids.indexOf(id) !== index)),
    ];
    const problems = [];
    let references = 0;
    const fieldsets = [...document.querySelectorAll("fieldset")];
    for (const [group, fieldset] of fieldsets.entries()) {
      const pairs = [
        ...[...fieldset.querySelectorAll("label[for]")].map((label) => ({
          id: label.htmlFor,
          source: "label for",
          control: label.control,
        })),
        ...[fieldset, ...fieldset.querySelectorAll("[aria-describedby]")]
          .flatMap((element) =>
            (element.getAttribute("aria-describedby") || "").split(/\s+/),
          )
          .filter(Boolean)
          .map((id) => ({ id, source: "aria-describedby" })),
      ];
      references += pairs.length;
      for (const { id, source, control } of pairs) {
        const targets = document.querySelectorAll("[id]");
        const matches = [...targets].filter((element) => element.id === id);
        if (matches.length !== 1 || !fieldset.contains(matches[0]))
          problems.push(
            `Group ${group + 1} ${source} "${id}" resolves to ${matches.length} element(s), not one in its own group`,
          );
        if (source === "label for" && control !== matches[0])
          problems.push(
            `Group ${group + 1} label "${id}" controls another element`,
          );
      }
    }
    return { groups: fieldsets.length, references, duplicates, problems };
  });
}

/**
 * Clicking the third label of each group checks only that group's third
 * checkbox.
 */
async function expectLabelsActivateTheirOwnGroup(page) {
  const fieldsets = page.locator("fieldset");
  const count = await fieldsets.count();
  expect(count).toBeGreaterThan(1);
  for (let group = 0; group < count; group += 1) {
    const before = await page
      .locator("fieldset input")
      .evaluateAll((inputs) => inputs.map((input) => input.checked));
    const fieldset = fieldsets.nth(group);
    await fieldset.locator(".usa-checkbox__label").nth(2).click();
    const after = await page
      .locator("fieldset input")
      .evaluateAll((inputs) => inputs.map((input) => input.checked));
    const target = await fieldset
      .locator("input")
      .nth(2)
      .evaluate((input) =>
        [...document.querySelectorAll("fieldset input")].indexOf(input),
      );
    expect(
      after.flatMap((checked, index) =>
        checked !== before[index] ? [index] : [],
      ),
      `Group ${group + 1} label misrouted: changed inputs are not its own`,
    ).toEqual([target]);
  }
}

async function expectGroupsResolveOwnReferences(page, { groups }) {
  const result = await groupReferences(page);
  expect(result.groups).toBe(groups);
  expect(result.references).toBeGreaterThanOrEqual(groups * 4);
  expect(result.duplicates).toEqual([]);
  expect(result.problems, result.problems.join("\n")).toEqual([]);
  expect(
    await page.getByRole("checkbox", { name: names[2], exact: true }).count(),
  ).toBe(groups);
  await expectLabelsActivateTheirOwnGroup(page);
}

describe("default variant", () => {
  test("[CB-S01] Each checkbox has its visible label as its accessible name", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("default");
    await expectEachCheckboxNamedByItsLabel(page);
  });
  test("[CB-S02] The visible legend names each checkbox group", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("default");
    await expectGroupsNamedByLegend(page, { groups: 1 });
  });
  test("[CB-S03] Input IDs are unique and labels refer to exactly one input", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("default");
    await expectUniqueIdsAndSingleLabelTargets(page);
  });
  test("[CB-S04] Initial checked and disabled states are exposed in the accessibility tree", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("default");
    await expectInitialStatesExposed(page);
  });

  /**
   * Scenario: render the default fieldset a second time without consumer IDs.
   * Expected: every ID repeats, the reference check reports each broken
   * target, and the second group's labels operate the first group's inputs.
   */
  test(
    "[CB-S08] An example rendered twice fails the unique ID and label check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("default");
      await page
        .locator("fieldset")
        .evaluate((fieldset) => fieldset.after(fieldset.cloneNode(true)));
      const result = await groupReferences(page);
      expect(result.groups).toBe(2);
      expect(result.duplicates).toEqual([
        "check-historical-truth",
        "check-historical-douglass",
        "check-historical-washington",
        "check-historical-carver",
      ]);
      expect(result.problems.length).toBeGreaterThanOrEqual(4);
      await expect(expectLabelsActivateTheirOwnGroup(page)).rejects.toThrow(
        /Group 2 label misrouted/,
      );
    },
  );
});

describe("tile variant", () => {
  test("[CB-S01] Each checkbox has its visible label as its accessible name", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("tile");
    await expectEachCheckboxNamedByItsLabel(page);
  });
  test("[CB-S02] The visible legend names each checkbox group", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("tile");
    await expectGroupsNamedByLegend(page, { groups: 1 });
  });
  test("[CB-S03] Input IDs are unique and labels refer to exactly one input", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("tile");
    await expectUniqueIdsAndSingleLabelTargets(page);
  });
  test("[CB-S04] Initial checked and disabled states are exposed in the accessibility tree", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("tile");
    await expectInitialStatesExposed(page);
  });
  test("[CB-S07] The tile accessible name includes its visible label and description", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("tile");
    const name = `${names[0]} ${description}`;
    expect(
      await page.getByRole("checkbox", { name, exact: true }).count(),
    ).toBe(1);
  });
});

describe("disabled variant", () => {
  test("[CB-S01] Each checkbox has its visible label as its accessible name", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("disabled");
    await expectEachCheckboxNamedByItsLabel(page);
  });
  test("[CB-S02] The visible legend names each checkbox group", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("disabled");
    await expectGroupsNamedByLegend(page, { groups: 1 });
  });
  test("[CB-S03] Input IDs are unique and labels refer to exactly one input", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("disabled");
    await expectUniqueIdsAndSingleLabelTargets(page);
  });
  test("[CB-S04] Initial checked and disabled states are exposed in the accessibility tree", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("disabled");
    await expectInitialStatesExposed(page);
    await expectEveryCheckboxDisabled(page);
  });
});

describe("disabled tile variant", () => {
  test("[CB-S01] Each checkbox has its visible label as its accessible name", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("disabled-tile");
    await expectEachCheckboxNamedByItsLabel(page);
  });
  test("[CB-S02] The visible legend names each checkbox group", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("disabled-tile");
    await expectGroupsNamedByLegend(page, { groups: 1 });
  });
  test("[CB-S03] Input IDs are unique and labels refer to exactly one input", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("disabled-tile");
    await expectUniqueIdsAndSingleLabelTargets(page);
  });
  test("[CB-S04] Initial checked and disabled states are exposed in the accessibility tree", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("disabled-tile");
    await expectInitialStatesExposed(page);
    await expectEveryCheckboxDisabled(page);
  });
});

describe("aria-disabled variant", () => {
  test("[CB-S01] Each checkbox has its visible label as its accessible name", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("aria-disabled");
    await expectEachCheckboxNamedByItsLabel(page);
  });
  test("[CB-S02] The visible legend names each checkbox group", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("aria-disabled");
    await expectGroupsNamedByLegend(page, { groups: 1 });
  });
  test("[CB-S03] Input IDs are unique and labels refer to exactly one input", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("aria-disabled");
    await expectUniqueIdsAndSingleLabelTargets(page);
  });
  test("[CB-S04] Initial checked and disabled states are exposed in the accessibility tree", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("aria-disabled");
    await expectInitialStatesExposed(page);
    await expectEveryCheckboxDisabled(page);
  });
});

describe("aria-disabled tile variant", () => {
  test("[CB-S01] Each checkbox has its visible label as its accessible name", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("aria-disabled-tile");
    await expectEachCheckboxNamedByItsLabel(page);
  });
  test("[CB-S02] The visible legend names each checkbox group", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("aria-disabled-tile");
    await expectGroupsNamedByLegend(page, { groups: 1 });
  });
  test("[CB-S03] Input IDs are unique and labels refer to exactly one input", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("aria-disabled-tile");
    await expectUniqueIdsAndSingleLabelTargets(page);
  });
  test("[CB-S04] Initial checked and disabled states are exposed in the accessibility tree", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("aria-disabled-tile");
    await expectInitialStatesExposed(page);
    await expectEveryCheckboxDisabled(page);
  });
});

describe("indeterminate variant", () => {
  test("[CB-S01] Each checkbox has its visible label as its accessible name", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate");
    await expectEachCheckboxNamedByItsLabel(page);
  });
  test("[CB-S02] The visible legend names each checkbox group", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate");
    await expectGroupsNamedByLegend(page, { groups: 1 });
  });
  test("[CB-S03] Input IDs are unique and labels refer to exactly one input", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate");
    await expectUniqueIdsAndSingleLabelTargets(page);
  });
  test("[CB-S04] Initial checked and disabled states are exposed in the accessibility tree", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate");
    await expectInitialStatesExposed(page);
  });
  /**
   * Scenario: open the default indeterminate fixture and inspect the checkbox
   * painted with the mixed bar.
   * Expected: its indeterminate property is true and the accessibility tree
   * reports checked=mixed.
   */
  test(
    "[CB-S05] A checkbox displayed as mixed exposes its mixed state programmatically",
    { tags: ["CB-MIXED-STATE-MISSING"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("indeterminate");
      await expectMixedStateExposed(page);
    },
  );
  /**
   * Scenario: in the default indeterminate fixture, Tab to the mixed checkbox
   * and press Space.
   * Expected: it becomes checked, indeterminate turns false, the tree reports
   * checked rather than mixed, and the mixed bar image changes.
   */
  test(
    "[CB-S06] Selecting a mixed checkbox clears its mixed presentation and semantics",
    { tags: ["CB-MIXED-STATE-MISSING"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("indeterminate");
      await expectSpaceClearsMixedState(page);
    },
  );
});

describe("indeterminate tile variant", () => {
  test("[CB-S01] Each checkbox has its visible label as its accessible name", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate-tile");
    await expectEachCheckboxNamedByItsLabel(page);
  });
  test("[CB-S02] The visible legend names each checkbox group", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate-tile");
    await expectGroupsNamedByLegend(page, { groups: 1 });
  });
  test("[CB-S03] Input IDs are unique and labels refer to exactly one input", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate-tile");
    await expectUniqueIdsAndSingleLabelTargets(page);
  });
  test("[CB-S04] Initial checked and disabled states are exposed in the accessibility tree", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate-tile");
    await expectInitialStatesExposed(page);
  });
  /**
   * Scenario: open the tile indeterminate fixture and inspect the checkbox
   * painted with the mixed bar.
   * Expected: its indeterminate property is true and the accessibility tree
   * reports checked=mixed.
   */
  test(
    "[CB-S05] A checkbox displayed as mixed exposes its mixed state programmatically",
    { tags: ["CB-MIXED-STATE-MISSING"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("indeterminate-tile");
      await expectMixedStateExposed(page);
    },
  );
  /**
   * Scenario: in the tile indeterminate fixture, Tab to the mixed checkbox and
   * press Space.
   * Expected: it becomes checked, indeterminate turns false, the tree reports
   * checked rather than mixed, and the mixed bar image changes.
   */
  test(
    "[CB-S06] Selecting a mixed checkbox clears its mixed presentation and semantics",
    { tags: ["CB-MIXED-STATE-MISSING"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("indeterminate-tile");
      await expectSpaceClearsMixedState(page);
    },
  );
});

describe("test pattern", () => {
  test("[CB-S01] Each checkbox has its visible label as its accessible name", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("test");
    await expectEachCheckboxNamedByItsLabel(page);
  });
  test("[CB-S02] The visible legend names each checkbox group", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("test");
    await expectGroupsNamedByLegend(page, { groups: 2 });
  });
  test("[CB-S03] Input IDs are unique and labels refer to exactly one input", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("test");
    await expectUniqueIdsAndSingleLabelTargets(page);
  });
  test("[CB-S04] Initial checked and disabled states are exposed in the accessibility tree", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("test");
    await expectInitialStatesExposed(page);
  });
});

describe("default and tile examples on one page", () => {
  test("[CB-S08] Each group's IDs, label targets and descriptions resolve only within that group", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("pair");
    await expectGroupsResolveOwnReferences(page, { groups: 2 });
  });
});

describe("consumer repeated group example", () => {
  test("[CB-S08] Each group's IDs, label targets and descriptions resolve only within that group", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("repeated");
    await expectGroupsResolveOwnReferences(page, { groups: 2 });
  });
});
