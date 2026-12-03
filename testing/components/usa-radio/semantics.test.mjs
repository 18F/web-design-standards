import { describe } from "vitest";
import { test, expect } from "#components/usa-radio/browser.mjs";
import { expectFocus, pressTimes } from "#support/focus.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  description,
  labels,
  legend,
  tileLabels,
} from "#components/usa-radio/example.mjs";

/**
 * Every radio has a visible label whose text is its accessible name.
 */
async function expectEachRadioNamedByItsLabel(page, expected) {
  const inputs = page.locator('input[type="radio"]');
  expect(await inputs.count()).toBe(4);
  for (const [index, input] of (await inputs.all()).entries()) {
    const id = await input.getAttribute("id");
    const label = page.locator(`label[for="${id}"]`);
    expect(await label.isVisible()).toBe(true);
    expect(normalizeSpace(await label.innerText())).toBe(expected[index]);
    expect(
      await page
        .getByRole("radio", { name: expected[index], exact: true })
        .getAttribute("id"),
    ).toBe(id);
  }
}

/**
 * The one fieldset's visible legend names a group of four radios, and every
 * label targets exactly one radio.
 */
async function expectGroupLegendAndLabels(page) {
  const fieldset = page.locator("fieldset");
  expect(await fieldset.count()).toBe(1);
  expect(await fieldset.locator("legend").isVisible()).toBe(true);
  expect((await fieldset.locator("legend").innerText()).trim()).toBe(legend);
  const group = page.getByRole("group", { name: legend, exact: true });
  expect(await group.count()).toBe(1);
  expect(await group.getByRole("radio").count()).toBe(4);
  for (const label of await page.locator(".usa-radio__label").all()) {
    const id = await label.getAttribute("for");
    expect(await page.locator(`input[type="radio"][id="${id}"]`).count()).toBe(
      1,
    );
  }
}

/**
 * The accessibility tree exposes each radio's checked and disabled state as the
 * native input has it, with no mixed state.
 *
 * Options are numbered from 1. `checked` is the one selected option, or null
 * when the variant starts unselected.
 */
async function expectInitialStates(page, { checked, disabled }) {
  const inputs = page.getByRole("radio");
  expect(await inputs.count()).toBe(4);
  for (const [index, input] of (await inputs.all()).entries()) {
    const option = index + 1;
    const snapshot = await input.ariaSnapshot();
    expect(snapshot).toContain("radio");
    expect(snapshot.includes("[checked]"), `option ${option}`).toBe(
      option === checked,
    );
    expect(snapshot).not.toContain("[checked=mixed]");
    expect(snapshot.includes("[disabled]"), `option ${option}`).toBe(
      disabled.includes(option),
    );
  }
  expect(await page.locator('input[type="radio"]:checked').count()).toBe(
    checked === null ? 0 : 1,
  );
}

/**
 * Lists how any fieldset fails to hold exactly one complete radio button group
 * (one shared name, one form owner, no member outside the fieldset) exposed as
 * a group named by its legend.
 */
async function setMembershipProblems(page) {
  const { fieldsets, problems } = await page
    .locator("fieldset")
    .evaluateAll((elements) => {
      const found = [];
      const radios = [...document.querySelectorAll('input[type="radio"]')];
      for (const [index, fieldset] of elements.entries()) {
        const where = `Fieldset ${index + 1}`;
        const caption = fieldset.querySelector(":scope > legend");
        if (!caption?.textContent.trim()) found.push(`${where} has no legend`);
        const members = [...fieldset.querySelectorAll('input[type="radio"]')];
        if (!members.length) found.push(`${where} has no radios`);
        const names = new Set(members.map((input) => input.name));
        if (names.size !== 1 || names.has(""))
          found.push(`${where} mixes names: ${[...names].join(", ")}`);
        const owners = new Set(members.map((input) => input.form));
        if (owners.size !== 1) found.push(`${where} mixes form owners`);
        const [name] = names;
        const [owner] = owners;
        for (const outsider of radios.filter(
          (input) =>
            !members.includes(input) &&
            input.name === name &&
            input.form === owner &&
            input.getRootNode() === fieldset.getRootNode(),
        )) {
          found.push(`${where} shares its group with #${outsider.id}`);
        }
      }
      return { fieldsets: elements.length, problems: found };
    });
  expect(fieldsets).toBeGreaterThan(0);
  const legends = await page.locator("fieldset > legend").allInnerTexts();
  for (const legendText of new Set(legends.map(normalizeSpace))) {
    const groups = page.getByRole("group", { name: legendText, exact: true });
    const expected = legends.filter(
      (text) => normalizeSpace(text) === legendText,
    );
    if ((await groups.count()) !== expected.length)
      problems.push(`Group "${legendText}" is not exposed once per fieldset`);
    for (const group of await groups.all()) {
      const exposed = await group.getByRole("radio").count();
      const native = await group.locator('input[type="radio"]').count();
      if (exposed !== native)
        problems.push(`Group "${legendText}" exposes ${exposed} of ${native}`);
    }
  }
  return problems;
}

/**
 * Lists duplicate IDs, group names shared across fieldsets, and label[for] or
 * aria-describedby references that do not resolve to exactly one element in the
 * same fieldset.
 */
function groupRelationshipProblems(page) {
  return page.locator("#radio-example").evaluate((root) => {
    const found = [];
    const counts = new Map();
    for (const element of document.querySelectorAll("[id]"))
      counts.set(element.id, (counts.get(element.id) || 0) + 1);
    for (const [id, count] of counts)
      if (count > 1) found.push(`Duplicate ID ${id} (${count})`);
    const fieldsets = [...root.querySelectorAll("fieldset")];
    if (fieldsets.length < 2) found.push("Fewer than two groups");
    const seen = [];
    for (const [index, fieldset] of fieldsets.entries()) {
      const where = `Group ${index + 1}`;
      for (const input of fieldset.querySelectorAll('input[type="radio"]')) {
        const other = seen.find(
          (entry) =>
            entry.index !== index &&
            entry.input.name === input.name &&
            entry.input.form === input.form,
        );
        if (other)
          found.push(
            `${where} shares name ${input.name} with group ${other.index + 1}`,
          );
        seen.push({ index, input });
      }
      const groupLabels = [...fieldset.querySelectorAll("label[for]")];
      if (!groupLabels.length) found.push(`${where} has no labels`);
      for (const label of groupLabels) {
        const targets = document.querySelectorAll(
          `[id="${window.CSS.escape(label.htmlFor)}"]`,
        );
        if (targets.length !== 1 || !fieldset.contains(targets[0]))
          found.push(`${where} label for ${label.htmlFor} is ambiguous`);
        if (label.control !== targets[0])
          found.push(`${where} label for ${label.htmlFor} controls another`);
      }
      const described = [...fieldset.querySelectorAll("[aria-describedby]")];
      if (!described.length) found.push(`${where} has no descriptions`);
      for (const element of described) {
        for (const id of element
          .getAttribute("aria-describedby")
          .split(/\s+/)) {
          const targets = document.querySelectorAll(
            `[id="${window.CSS.escape(id)}"]`,
          );
          if (targets.length !== 1 || !fieldset.contains(targets[0]))
            found.push(`${where} description ${id} is ambiguous`);
        }
      }
    }
    return [...new Set(found)];
  });
}

describe("default variant", () => {
  test("[RB-S01] Each radio has its visible label as its accessible name", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await expectEachRadioNamedByItsLabel(page, labels);
  });

  test("[RB-S02] The visible legend names the group and each label targets exactly one input", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await expectGroupLegendAndLabels(page);
  });

  test("[RB-S03] Initial selected and disabled states are exposed without a mixed state", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await expectInitialStates(page, { checked: 1, disabled: [4] });
  });

  test("[RB-S05] Every fieldset holds one complete radio group named by its legend", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    expect(await setMembershipProblems(page)).toEqual([]);
  });

  /**
   * Scenario: give the third radio a different name.
   * Expected: the membership check reports the fieldset mixing names.
   */
  test(
    "[RB-S05] A radio renamed out of its group fails the group membership check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio("default");
      await page.locator("#historical-washington").evaluate((input) => {
        input.name = "other-figures";
      });
      expect(await setMembershipProblems(page)).toEqual([
        "Fieldset 1 mixes names: historical-figures, other-figures",
      ]);
    },
  );

  /**
   * Scenario: assign the third radio to a form outside the fieldset.
   * Expected: the membership check reports mixed form owners.
   */
  test(
    "[RB-S05] A radio owned by another form fails the group membership check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio("default");
      await page.locator("#historical-washington").evaluate((input) => {
        const form = document.createElement("form");
        form.id = "other-form";
        document.body.append(form);
        input.setAttribute("form", form.id);
      });
      expect(await setMembershipProblems(page)).toEqual([
        "Fieldset 1 mixes form owners",
      ]);
    },
  );
});

describe("tile variant", () => {
  test("[RB-S01] Each radio has its visible label as its accessible name", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await expectEachRadioNamedByItsLabel(page, tileLabels);
  });

  test("[RB-S02] The visible legend names the group and each label targets exactly one input", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await expectGroupLegendAndLabels(page);
  });

  test("[RB-S03] Initial selected and disabled states are exposed without a mixed state", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await expectInitialStates(page, { checked: 1, disabled: [4] });
  });

  test("[RB-S04] The tile accessible name includes its visible label and description", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    expect(
      await page
        .getByRole("radio", {
          name: `Frederick Douglass ${description}`,
          exact: true,
        })
        .count(),
    ).toBe(1);
  });

  test("[RB-S05] Every fieldset holds one complete radio group named by its legend", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    expect(await setMembershipProblems(page)).toEqual([]);
  });
});

describe("disabled variant", () => {
  test("[RB-S01] Each radio has its visible label as its accessible name", async ({
    page,
    openRadio,
  }) => {
    await openRadio("disabled");
    await expectEachRadioNamedByItsLabel(page, labels);
  });

  test("[RB-S02] The visible legend names the group and each label targets exactly one input", async ({
    page,
    openRadio,
  }) => {
    await openRadio("disabled");
    await expectGroupLegendAndLabels(page);
  });

  test("[RB-S03] Initial selected and disabled states are exposed without a mixed state", async ({
    page,
    openRadio,
  }) => {
    await openRadio("disabled");
    await expectInitialStates(page, { checked: 1, disabled: [1, 2, 3, 4] });
  });

  test("[RB-S05] Every fieldset holds one complete radio group named by its legend", async ({
    page,
    openRadio,
  }) => {
    await openRadio("disabled");
    expect(await setMembershipProblems(page)).toEqual([]);
  });
});

describe("disabled tile variant", () => {
  test("[RB-S01] Each radio has its visible label as its accessible name", async ({
    page,
    openRadio,
  }) => {
    await openRadio("disabled-tile");
    await expectEachRadioNamedByItsLabel(page, tileLabels);
  });

  test("[RB-S02] The visible legend names the group and each label targets exactly one input", async ({
    page,
    openRadio,
  }) => {
    await openRadio("disabled-tile");
    await expectGroupLegendAndLabels(page);
  });

  test("[RB-S03] Initial selected and disabled states are exposed without a mixed state", async ({
    page,
    openRadio,
  }) => {
    await openRadio("disabled-tile");
    await expectInitialStates(page, { checked: 1, disabled: [1, 2, 3, 4] });
  });

  test("[RB-S05] Every fieldset holds one complete radio group named by its legend", async ({
    page,
    openRadio,
  }) => {
    await openRadio("disabled-tile");
    expect(await setMembershipProblems(page)).toEqual([]);
  });
});

describe("aria-disabled variant", () => {
  test("[RB-S01] Each radio has its visible label as its accessible name", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled");
    await expectEachRadioNamedByItsLabel(page, labels);
  });

  test("[RB-S02] The visible legend names the group and each label targets exactly one input", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled");
    await expectGroupLegendAndLabels(page);
  });

  test("[RB-S03] Initial selected and disabled states are exposed without a mixed state", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled");
    await expectInitialStates(page, { checked: 1, disabled: [1, 2, 3, 4] });
  });

  test("[RB-S05] Every fieldset holds one complete radio group named by its legend", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled");
    expect(await setMembershipProblems(page)).toEqual([]);
  });
});

describe("aria-disabled tile variant", () => {
  test("[RB-S01] Each radio has its visible label as its accessible name", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled-tile");
    await expectEachRadioNamedByItsLabel(page, tileLabels);
  });

  test("[RB-S02] The visible legend names the group and each label targets exactly one input", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled-tile");
    await expectGroupLegendAndLabels(page);
  });

  test("[RB-S03] Initial selected and disabled states are exposed without a mixed state", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled-tile");
    await expectInitialStates(page, { checked: 1, disabled: [1, 2, 3, 4] });
  });

  test("[RB-S05] Every fieldset holds one complete radio group named by its legend", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled-tile");
    expect(await setMembershipProblems(page)).toEqual([]);
  });
});

describe("unselected variant", () => {
  test("[RB-S01] Each radio has its visible label as its accessible name", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected");
    await expectEachRadioNamedByItsLabel(page, labels);
  });

  test("[RB-S02] The visible legend names the group and each label targets exactly one input", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected");
    await expectGroupLegendAndLabels(page);
  });

  test("[RB-S03] Initial selected and disabled states are exposed without a mixed state", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected");
    await expectInitialStates(page, { checked: null, disabled: [4] });
  });

  test("[RB-S05] Every fieldset holds one complete radio group named by its legend", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected");
    expect(await setMembershipProblems(page)).toEqual([]);
  });
});

describe("unselected tile variant", () => {
  test("[RB-S01] Each radio has its visible label as its accessible name", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected-tile");
    await expectEachRadioNamedByItsLabel(page, tileLabels);
  });

  test("[RB-S02] The visible legend names the group and each label targets exactly one input", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected-tile");
    await expectGroupLegendAndLabels(page);
  });

  test("[RB-S03] Initial selected and disabled states are exposed without a mixed state", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected-tile");
    await expectInitialStates(page, { checked: null, disabled: [4] });
  });

  test("[RB-S05] Every fieldset holds one complete radio group named by its legend", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected-tile");
    expect(await setMembershipProblems(page)).toEqual([]);
  });
});

describe("default and tile examples on one page", () => {
  test("[RB-S05] Every fieldset holds one complete radio group named by its legend", async ({
    page,
    openRadio,
  }) => {
    await openRadio("pair");
    expect(await page.locator("fieldset").count()).toBe(2);
    expect(await setMembershipProblems(page)).toEqual([]);
  });

  test("[RB-S06] Each group's IDs, names, label targets and descriptions resolve only within that group", async ({
    page,
    openRadio,
  }) => {
    await openRadio("pair");
    expect(await page.locator("fieldset").count()).toBe(2);
    expect(await groupRelationshipProblems(page)).toEqual([]);
  });

  test("[RB-S06] Selecting in one group leaves the other group unchanged", async ({
    page,
    openRadio,
  }) => {
    await openRadio("pair");
    expect(await page.locator("input:checked").count()).toBe(2);
    await pressTimes(page, "Tab", 2);
    await page.keyboard.press("ArrowRight");
    await expectFocus(page, "historical-douglass");
    expect(await page.locator("#historical-douglass").isChecked()).toBe(true);
    expect(await page.locator("#historical-truth-2").isChecked()).toBe(true);
    expect(await page.locator("input:checked").count()).toBe(2);
  });

  /**
   * Scenario: append a copy of the first fieldset to the page.
   * Expected: the relationship check reports the duplicate ID, the shared group
   * name and the ambiguous label target.
   */
  test(
    "[RB-S06] An example rendered twice fails the group relationship check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio("pair");
      await page.locator("#radio-example").evaluate((root) => {
        root.append(root.querySelector("fieldset").cloneNode(true));
      });
      const problems = await groupRelationshipProblems(page);
      expect(problems).toContain("Duplicate ID historical-truth (2)");
      expect(problems).toContain(
        "Group 3 shares name historical-figures with group 1",
      );
      expect(problems).toContain(
        "Group 3 label for historical-truth is ambiguous",
      );
    },
  );
});

describe("consumer validation example", () => {
  test("[RB-S05] Every fieldset holds one complete radio group named by its legend", async ({
    page,
    openRadio,
  }) => {
    await openRadio("validation");
    expect(await page.locator("#radio-form input").count()).toBe(4);
    expect(await setMembershipProblems(page)).toEqual([]);
  });
});
