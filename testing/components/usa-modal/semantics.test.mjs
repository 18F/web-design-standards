import { describe } from "vitest";
import { test, expect } from "#components/usa-modal/browser.mjs";
import { activeMatches } from "#support/focus.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  expectClosedAt,
  openByClick,
  opener,
  shipped,
  wrapper,
} from "#components/usa-modal/dialog.mjs";

const headingCount = (page, name) =>
  page.getByRole("heading", { name, exact: true }).count();

/**
 * The closed wrapper is hidden from the accessibility tree. Once open it is a
 * modal dialog named by its heading and described by its prose. After closing
 * it is hidden again.
 */
async function expectDialogStateTracksOpening(page, openModal, variant) {
  const { id, heading, description, actions } = shipped[variant];
  await openModal(variant);
  const box = page.locator(`${wrapper}#example-modal-${id}`);
  expect(await box.getAttribute("role")).toBe("dialog");
  expect(await box.getAttribute("aria-hidden")).toBe("true");
  expect(await page.getByRole("dialog").count()).toBe(0);
  const dialog = await openByClick(page, openModal, variant);
  expect(await dialog.getAttribute("aria-modal")).toBe("true");
  expect(await dialog.getAttribute("aria-hidden")).toBeNull();
  expect(await dialog.getAttribute("aria-labelledby")).toBe(
    `modal-${id}-heading`,
  );
  expect(
    normalizeSpace(await page.locator(`h2#modal-${id}-heading`).innerText()),
  ).toBe(heading);
  expect(await dialog.getAttribute("aria-describedby")).toBe(
    `modal-${id}-description`,
  );
  expect(await page.locator(`p#modal-${id}-description`).innerText()).toBe(
    description,
  );
  await dialog.getByRole("button", { name: actions[1], exact: true }).click();
  expect(await box.getAttribute("aria-hidden")).toBe("true");
  expect(await box.getAttribute("aria-modal")).toBeNull();
  expect(await page.getByRole("dialog").count()).toBe(0);
}

/**
 * Before opening and after closing, none of the dialog's controls is in the
 * accessibility tree or the Tab order: Tab moves from the opener straight to
 * the next page control.
 */
async function expectClosedControlsLeaveTree(page, openModal, variant) {
  const expectNoDialogControls = async () => {
    const box = page.locator(wrapper);
    for (const role of ["dialog", "button", "textbox", "combobox"])
      expect(
        await box.getByRole(role).count(),
        `Closed dialog ${role} count`,
      ).toBe(0);
  };
  await openModal(variant);
  await expectNoDialogControls();
  const dialog = await openByClick(page, openModal, variant);
  await dialog
    .getByRole("button", { name: shipped[variant].actions[1], exact: true })
    .click();
  await expectNoDialogControls();
  await expectClosedAt(page);
  await page.keyboard.press("Tab");
  expect(await activeMatches(page, "#after-modal")).toBe(true);
  await page.keyboard.press("Shift+Tab");
  expect(await activeMatches(page, opener)).toBe(true);
}

describe("default variant", () => {
  test("[MD-S01] The dialog is named by its heading, described by its prose and hidden when closed", async ({
    page,
    openModal,
  }) => {
    await expectDialogStateTracksOpening(page, openModal, "default");
  });
  test("[MD-S02] Closed dialog controls are absent from the accessibility tree and Tab order", async ({
    page,
    openModal,
  }) => {
    await expectClosedControlsLeaveTree(page, openModal, "default");
  });
});

describe("large variant", () => {
  test("[MD-S01] The dialog is named by its heading, described by its prose and hidden when closed", async ({
    page,
    openModal,
  }) => {
    await expectDialogStateTracksOpening(page, openModal, "large");
  });
  test("[MD-S02] Closed dialog controls are absent from the accessibility tree and Tab order", async ({
    page,
    openModal,
  }) => {
    await expectClosedControlsLeaveTree(page, openModal, "large");
  });
});

describe("forced-action variant", () => {
  test("[MD-S01] The dialog is named by its heading, described by its prose and hidden when closed", async ({
    page,
    openModal,
  }) => {
    await expectDialogStateTracksOpening(page, openModal, "forced-action");
  });
  test("[MD-S02] Closed dialog controls are absent from the accessibility tree and Tab order", async ({
    page,
    openModal,
  }) => {
    await expectClosedControlsLeaveTree(page, openModal, "forced-action");
  });
});

describe("nested-form variant", () => {
  test("[MD-S01] The dialog is named by its heading, described by its prose and hidden when closed", async ({
    page,
    openModal,
  }) => {
    await expectDialogStateTracksOpening(page, openModal, "nested-form");
  });
  test("[MD-S02] Closed dialog controls and form fields are absent from the accessibility tree and Tab order", async ({
    page,
    openModal,
  }) => {
    await expectClosedControlsLeaveTree(page, openModal, "nested-form");
  });

  /**
   * Scenario: open the dialog and inspect the enhanced date and combo fields.
   * Expected: each keeps its visible label as its accessible name, the date
   * field keeps its format hint as its description, and the hidden source
   * controls the widgets replaced are out of the accessibility tree.
   */
  test("[MD-S04] The date and combo box fields keep their labels and the date format hint", async ({
    page,
    openModal,
  }) => {
    const dialog = await openByClick(page, openModal, "nested-form");
    const date = dialog.getByRole("textbox", {
      name: "Appointment date",
      exact: true,
    });
    expect(await date.count()).toBe(1);
    expect(await date.getAttribute("id")).toBe("appointment-date-modal");
    expect(await date.getAttribute("aria-describedby")).toBe(
      "appointment-date-hint",
    );
    expect(await dialog.locator("#appointment-date-hint").innerText()).toBe(
      "mm/dd/yyyy",
    );
    expect(
      await dialog
        .getByRole("combobox", { name: "Combobox", exact: true })
        .count(),
    ).toBe(1);
    expect(
      await dialog.locator(".usa-combo-box__input").getAttribute("id"),
    ).toBe("CB-modal");
    for (const hidden of [
      ".usa-date-picker__internal-input",
      "select.usa-combo-box__select",
    ])
      expect(
        await dialog.locator(hidden).getAttribute("aria-hidden"),
        `${hidden} aria-hidden`,
      ).toBe("true");
  });
});

describe("consumer background state example", () => {
  const exposed = [
    "Background without hidden attribute",
    "Explicitly exposed background",
  ];

  /**
   * Scenario: body children with no aria-hidden, aria-hidden="true" and
   * aria-hidden="false" sit beside <main>. Open the dialog.
   * Expected: every background region leaves the accessibility tree while the
   * dialog is open (APG dialog pattern). USWDS hides the background with
   * aria-hidden because aria-modal alone is not honored by every reader.
   */
  test(
    "[MD-S03] An open dialog hides every background region, including one marked aria-hidden false",
    { tags: ["MD-BACKGROUND-EXPOSED"] },
    async ({ page, openModal }) => {
      await openModal("background-state");
      for (const name of exposed)
        expect(await headingCount(page, name)).toBe(1);
      await openByClick(page, openModal, "background-state");
      for (const name of [...exposed, "Previously hidden background"])
        expect(await headingCount(page, name), `"${name}" heading count`).toBe(
          0,
        );
    },
  );

  /**
   * Scenario: open the same page and close the dialog with Go back.
   * Expected: each background region gets back exactly the aria-hidden value
   * it had before, focus returns to the opener and Tab continues to the page.
   */
  test("[MD-S05] Closing restores each background region's original aria-hidden state", async ({
    page,
    openModal,
  }) => {
    await openModal("background-state");
    const regions = page.locator(
      "main, #background-absent, #background-true, #background-false",
    );
    const states = () =>
      regions.evaluateAll((elements) =>
        elements.map((element) => [
          element.getAttribute("aria-hidden"),
          element.hasAttribute("data-modal-hidden"),
        ]),
      );
    const before = await states();
    expect(before).toEqual([
      [null, false],
      [null, false],
      ["true", false],
      ["false", false],
    ]);
    const dialog = await openByClick(page, openModal, "background-state");
    await dialog.getByRole("button", { name: "Go back", exact: true }).click();
    expect(await states()).toEqual(before);
    for (const name of exposed) expect(await headingCount(page, name)).toBe(1);
    expect(await headingCount(page, "Previously hidden background")).toBe(0);
    await expectClosedAt(page);
  });
});
