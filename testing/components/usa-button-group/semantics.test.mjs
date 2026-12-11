import { describe } from "vitest";
import { test, expect } from "#components/usa-button-group/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  groupButtons,
  nameOf,
} from "#components/usa-button-group/assertions.mjs";

/**
 * The role and name Playwright's accessibility snapshot gives `locator`,
 * read from its first line.
 */
async function snapshotNode(locator) {
  const [first] = (await locator.ariaSnapshot()).split("\n");
  const match = first.match(/^- ([a-z]+)(?: "((?:[^"\\]|\\.)*)")?/);
  return match
    ? { role: match[1], name: (match[2] ?? "").replace(/\\(.)/g, "$1") }
    : { role: "", name: "" };
}

/**
 * Scenario: read the role of every group, of each of its children and of
 * what each child holds.
 * Expected: every group, nested ones included, is exposed as a list whose
 * children are all list items, each holding exactly one button, one link or
 * one nested group, so a screen reader announces how many controls a group
 * has.
 */
async function expectGroupsAreLists(page, { groups, items }) {
  const all = await page.locator(".usa-button-group").all();
  expect(all, "Groups").toHaveLength(groups);
  let counted = 0;
  for (const [index, group] of all.entries()) {
    const label = `Group ${index + 1}`;
    expect((await snapshotNode(group)).role, `${label} role`).toBe("list");
    const children = await group.locator(":scope > *").all();
    expect(children.length, `${label} items`).toBeGreaterThan(0);
    for (const [position, child] of children.entries()) {
      const item = `${label} item ${position + 1}`;
      expect((await snapshotNode(child)).role, `${item} role`).toBe("listitem");
      expect(
        await child.evaluate((element) =>
          [...element.children].map((inner) =>
            inner.matches(".usa-button-group") ? "group" : inner.className,
          ),
        ),
        `${item} must hold one control or one nested group`,
      ).toEqual([expect.stringMatching(/^group$|(?:^| )usa-button(?: |$)/)]);
      counted += 1;
    }
  }
  expect(counted, "List items").toBe(items);
}

/**
 * Scenario: read each control's element, type, role and accessible name.
 * Expected: every `<button>` is a native button of type "button" exposed with
 * the button role, every `<a>` has an href and is exposed as a link, and each
 * is named exactly by its visible text, wrapped labels included.
 */
async function expectControlsNamedByText(page, count) {
  const controls = await groupButtons(page).all();
  expect(controls, "Controls").toHaveLength(count);
  for (const control of controls) {
    const name = await nameOf(control);
    const { tag, type, href, text } = await control.evaluate((element) => ({
      tag: element.tagName,
      type: element.getAttribute("type"),
      href: element.getAttribute("href"),
      text: element.innerText,
    }));
    const label = normalizeSpace(text);
    expect(label, `${name} visible label`).not.toBe("");
    if (tag === "BUTTON") expect(type, `${name} type`).toBe("button");
    else {
      expect(tag, `${name} element`).toBe("A");
      expect(href, `${name} href`).not.toBeNull();
    }
    expect(await snapshotNode(control), `${name} role and name`).toEqual({
      role: tag === "BUTTON" ? "button" : "link",
      name: label,
    });
  }
}

/**
 * Scenario: read whether each control is exposed as disabled, and how.
 * Expected: every control with the disabled attribute or aria-disabled="true"
 * is exposed as disabled, and no other control is.
 */
async function expectDisabledStatesExposed(page, unavailable) {
  const controls = await groupButtons(page).all();
  let found = 0;
  for (const control of controls) {
    const name = await nameOf(control);
    const marked = await control.evaluate(
      (element) =>
        element.disabled || element.getAttribute("aria-disabled") === "true",
    );
    found += marked ? 1 : 0;
    const exposed = (await control.ariaSnapshot())
      .split("\n")[0]
      .includes("[disabled]");
    expect(
      exposed,
      `${name} must ${marked ? "" : "not "}be exposed as disabled`,
    ).toBe(marked);
  }
  expect(found, "Unavailable controls").toBe(unavailable);
}

/**
 * Whether a button exposes a selected state: pressed through aria-pressed,
 * or current through any aria-current value but "false".
 */
const exposesCurrent = (element) =>
  element.getAttribute("aria-pressed") === "true" ||
  !["false", null].includes(element.getAttribute("aria-current"));

/**
 * Scenario: in the first segmented group, where Map is filled and the other
 * segments are outlined, read each segment's pressed and current states.
 * Expected: Map is exposed as pressed or current and the outlined segments
 * are not, so the selection sighted users see from the fill is also exposed
 * to assistive technology.
 */
async function expectCurrentSegmentExposed(page) {
  const segments = await page
    .locator(".usa-button-group--segmented")
    .first()
    .locator(":scope > li > .usa-button")
    .all();
  expect(segments.length, "Segments in the first group").toBeGreaterThan(1);
  for (const segment of segments) {
    const name = await nameOf(segment);
    const filled = await segment.evaluate(
      (element) => !element.classList.contains("usa-button--outline"),
    );
    const snapshot = (await segment.ariaSnapshot()).split("\n")[0];
    const current =
      snapshot.includes("[pressed]") ||
      (await segment.evaluate(exposesCurrent));
    expect(
      current,
      `${name} must ${filled ? "" : "not "}be exposed as pressed or current`,
    ).toBe(filled);
  }
}

describe("default variant", () => {
  test("[BG-S01] Each group is a list with one control in each item", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await expectGroupsAreLists(page, { groups: 1, items: 2 });
  });

  test("[BG-S02] Every control is a typed button or a link named by its visible text", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await expectControlsNamedByText(page, 2);
  });

  test("[BG-S03] Only disabled and aria-disabled buttons are exposed as disabled", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await expectDisabledStatesExposed(page, 0);
  });
});

describe("segmented variant", () => {
  test("[BG-S01] Each group is a list with one control in each item", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await expectGroupsAreLists(page, { groups: 9, items: 27 });
  });

  test("[BG-S02] Every control is a typed button or a link named by its visible text", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await expectControlsNamedByText(page, 27);
  });

  test("[BG-S03] Only disabled and aria-disabled buttons are exposed as disabled", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await expectDisabledStatesExposed(page, 0);
  });

  /**
   * Scenario: read the pressed and current states of the first group's
   * segments, where Map is filled and Hybrid and Satellite are outlined.
   * Expected: Map is exposed as pressed or current and the outlined segments
   * are not.
   */
  test(
    "[BG-S04] The filled segment is exposed as the current choice",
    { tags: ["BG-CURRENT-STATE-MISSING"] },
    async ({ page, openButtonGroup }) => {
      await openButtonGroup("segmented");
      await expectCurrentSegmentExposed(page);
    },
  );
});

describe("text-wrapping variant", () => {
  test("[BG-S01] Each group is a list with one control in each item", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("text-wrapping");
    await expectGroupsAreLists(page, { groups: 2, items: 5 });
  });

  test("[BG-S02] Every control is a typed button or a link named by its visible text", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("text-wrapping");
    await expectControlsNamedByText(page, 5);
  });
});

describe("nested variant", () => {
  test("[BG-S01] Each group is a list with one control in each item", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("nested");
    await expectGroupsAreLists(page, { groups: 4, items: 10 });
  });

  test("[BG-S02] Every control is a typed button or a link named by its visible text", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("nested");
    await expectControlsNamedByText(page, 8);
  });
});

describe("disabled configuration", () => {
  test("[BG-S03] Only disabled and aria-disabled buttons are exposed as disabled", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("disabled");
    await expectDisabledStatesExposed(page, 1);
  });
});

describe("aria-disabled configuration", () => {
  test("[BG-S03] Only disabled and aria-disabled buttons are exposed as disabled", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("aria-disabled");
    await expectDisabledStatesExposed(page, 1);
  });
});

describe("segmented-disabled configuration", () => {
  test("[BG-S03] Only disabled and aria-disabled buttons are exposed as disabled", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented-disabled");
    await expectDisabledStatesExposed(page, 27);
  });
});

describe("segmented-aria-disabled configuration", () => {
  test("[BG-S03] Only disabled and aria-disabled buttons are exposed as disabled", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented-aria-disabled");
    await expectDisabledStatesExposed(page, 27);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: move the default group's Continue button into the item that
   * holds Back, leaving its own item empty.
   * Expected: the list check rejects the item with two controls.
   */
  test("[BG-S01] An item holding two controls fails the list check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page.evaluate(() => {
      const [first, second] = document.querySelectorAll(
        ".usa-button-group__item",
      );
      first.append(second.querySelector(".usa-button"));
    });
    await expect(
      expectGroupsAreLists(page, { groups: 1, items: 2 }),
    ).rejects.toThrow(/Group 1 item 1 must hold one control/);
  });

  /**
   * Scenario: give the default group role="group", hiding its list.
   * Expected: the list check rejects the group's role.
   */
  test("[BG-S01] A group without list semantics fails the list check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page
      .locator(".usa-button-group")
      .evaluate((group) => group.setAttribute("role", "group"));
    await expect(
      expectGroupsAreLists(page, { groups: 1, items: 2 }),
    ).rejects.toThrow(/Group 1 role/);
  });

  /**
   * Scenario: give the Continue button an aria-label of "Next", which
   * replaces its visible label in the accessible name.
   * Expected: the name check rejects the Continue button.
   */
  test("[BG-S02] A button named apart from its visible text fails the name check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page
      .getByRole("button", { name: "Continue" })
      .evaluate((button) => button.setAttribute("aria-label", "Next"));
    await expect(expectControlsNamedByText(page, 2)).rejects.toThrow(
      /Continue in group 1 role and name/,
    );
  });

  /**
   * Scenario: remove the Continue button's type attribute, which makes it a
   * submit button inside any form.
   * Expected: the name check rejects the Continue button's type.
   */
  test("[BG-S02] A button without a type fails the name check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page
      .getByRole("button", { name: "Continue" })
      .evaluate((button) => button.removeAttribute("type"));
    await expect(expectControlsNamedByText(page, 2)).rejects.toThrow(
      /Continue in group 1 type/,
    );
  });

  /**
   * Scenario: in the aria-disabled configuration, hide the Continue button's
   * state by moving aria-disabled to a data attribute.
   * Expected: the disabled state check reports the wrong count of unavailable
   * controls.
   */
  test("[BG-S03] An aria-disabled button without its state fails the disabled state check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("aria-disabled");
    await page
      .locator('.usa-button[aria-disabled="true"]')
      .evaluate((button) => {
        button.removeAttribute("aria-disabled");
        button.dataset.disabled = "true";
      });
    await expect(expectDisabledStatesExposed(page, 1)).rejects.toThrow(
      /Unavailable controls/,
    );
  });

  /**
   * Scenario: in the aria-disabled configuration, give the aria-disabled
   * Continue button role="heading", a role that takes no disabled state.
   * Expected: the disabled state check rejects Continue, marked unavailable
   * but not exposed as disabled.
   */
  test("[BG-S03] An aria-disabled button given the heading role fails the disabled state check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("aria-disabled");
    await page
      .locator('.usa-button[aria-disabled="true"]')
      .evaluate((button) => button.setAttribute("role", "heading"));
    await expect(expectDisabledStatesExposed(page, 1)).rejects.toThrow(
      /Continue in group 1 must be exposed as disabled/,
    );
  });

  /**
   * Scenario: set aria-disabled="true" on the default group's list, which
   * Back and Continue inherit without being marked themselves.
   * Expected: the disabled state check rejects Back, exposed as disabled.
   */
  test("[BG-S03] A control that inherits a disabled state fails the disabled state check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page
      .locator(".usa-button-group")
      .evaluate((group) => group.setAttribute("aria-disabled", "true"));
    await expect(expectDisabledStatesExposed(page, 0)).rejects.toThrow(
      /Back in group 1 must not be exposed as disabled/,
    );
  });

  /**
   * Scenario: in the first segmented group, set aria-pressed="true" on Map
   * and "false" on the outlined segments, then move the pressed state to
   * Hybrid.
   * Expected: the check accepts Map pressed and rejects Hybrid pressed.
   */
  test("[BG-S04] The current state check accepts the filled segment pressed and rejects another one pressed", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    const segments = page
      .locator(".usa-button-group--segmented")
      .first()
      .locator(":scope > li > .usa-button");
    const press = (pressed) =>
      segments.evaluateAll((elements, label) => {
        for (const element of elements)
          element.setAttribute(
            "aria-pressed",
            String(element.textContent.trim() === label),
          );
      }, pressed);
    await press("Map");
    await expectCurrentSegmentExposed(page);
    await press("Hybrid");
    await expect(expectCurrentSegmentExposed(page)).rejects.toThrow(
      /Map in group 1 must be exposed as pressed or current/,
    );
  });
});
