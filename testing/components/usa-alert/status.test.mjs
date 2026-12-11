import { describe } from "vitest";
import { test, expect } from "#components/usa-alert/browser.mjs";
import { isFocused, tabTo } from "#support/focus.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { formAlerts } from "#components/usa-alert/fixture.mjs";
import { formAlert, submitButton } from "#components/usa-alert/alerts.mjs";

const field = (page) => page.getByLabel("Full name");

/** Tabs from the sentinel before the form to `target` and presses Enter. */
async function pressEnterOn(page, target) {
  await tabTo(page, target, { from: "#before-alert", limit: 4 });
  await page.keyboard.press("Enter");
}

/**
 * Scenario: with the field empty, press Enter on `target`, the field or the
 * Submit button, after reaching it with Tab.
 * Expected: the page holds no element with the alert role before the submit
 * and exactly one after it, the error alert with its heading and text, and
 * focus stays on `target`, so the alert is announced without moving the
 * person away from what they were doing.
 */
async function expectErrorAnnouncedInPlace(page, target, name) {
  const roles = page.locator('[role="alert"]');
  expect(await roles.count(), "Elements with the alert role before").toBe(0);
  await pressEnterOn(page, target);
  expect(
    await roles.count(),
    "Elements with the alert role after the empty submit",
  ).toBe(1);
  expect(
    await roles.evaluate(
      (element, selector) => element.matches(selector),
      [formAlert.error],
    ),
    "The alert role must be on the error alert",
  ).toBe(true);
  expect(normalizeSpace(await roles.textContent()), "The alert's text").toBe(
    `${formAlerts.error.title} ${formAlerts.error.text}`,
  );
  expect(await isFocused(target), `Focus must stay on ${name}`).toBe(true);
}

/**
 * Scenario: type a name, then press Enter on Submit after reaching it with
 * Tab.
 * Expected: the success alert is written into the status region that was
 * on the page, empty, before the submit, so it is announced politely; no
 * element takes the alert role, and focus stays on Submit.
 */
async function expectSuccessInExistingRegion(page) {
  const region = page.locator("#alert-form-status");
  expect(await region.getAttribute("role"), "The status region's role").toBe(
    "status",
  );
  expect(
    normalizeSpace(await region.textContent()),
    "The status region's text before the submit",
  ).toBe("");
  await region.evaluate((element) => {
    window.statusRegionBefore = element;
  });
  await field(page).fill("Ada Lovelace");
  await pressEnterOn(page, submitButton(page));
  expect(
    await page.locator(formAlert.success).count(),
    "Success alerts in the status region",
  ).toBe(1);
  expect(
    await region.evaluate((element) => element === window.statusRegionBefore),
    "The success alert must enter the status region that was on the page before the submit",
  ).toBe(true);
  expect(
    normalizeSpace(await region.textContent()),
    "The status region's text after the submit",
  ).toBe(`${formAlerts.success.title} ${formAlerts.success.text}`);
  expect(
    await page.locator('[role="alert"]').count(),
    "Elements with the alert role after the successful submit",
  ).toBe(0);
  expect(
    await isFocused(submitButton(page)),
    "Focus must stay on the Submit button",
  ).toBe(true);
}

describe("consumer form example", () => {
  test("[AL-L01] Enter in the empty field inserts the error alert with the alert role and focus stays", async ({
    page,
    openAlert,
  }) => {
    await openAlert("form");
    await expectErrorAnnouncedInPlace(page, field(page), "the field");
  });

  test("[AL-L01] Enter on Submit with the field empty inserts the error alert and focus stays", async ({
    page,
    openAlert,
  }) => {
    await openAlert("form");
    await expectErrorAnnouncedInPlace(
      page,
      submitButton(page),
      "the Submit button",
    );
  });

  test("[AL-L02] A successful submit writes the success alert into the status region already present", async ({
    page,
    openAlert,
  }) => {
    await openAlert("form");
    await expectSuccessInExistingRegion(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the consumer renders the error alert without the alert role.
   * Expected: the error announcement check rejects the submit for inserting
   * no element with the alert role.
   */
  test(
    "[AL-L01] An error alert without the alert role fails the error announcement check",
    { tags: ["control"] },
    async ({ page, openAlert }) => {
      await openAlert("form");
      await page
        .locator("#alert-form-error-template")
        .evaluate((template) =>
          template.content.querySelector(".usa-alert").removeAttribute("role"),
        );
      await expect(
        expectErrorAnnouncedInPlace(page, field(page), "the field"),
      ).rejects.toThrow("Elements with the alert role after the empty submit");
    },
  );

  /**
   * Scenario: after each submit the consumer swaps the status region for a
   * copy, so the success alert arrives in a region added with its text.
   * Expected: the status region check rejects the new region.
   */
  test(
    "[AL-L02] A status region added with the success alert fails the status region check",
    { tags: ["control"] },
    async ({ page, openAlert }) => {
      await openAlert("form");
      await page.locator("#alert-form").evaluate((form) =>
        form.addEventListener("submit", () => {
          const region = form.querySelector("#alert-form-status");
          region.replaceWith(region.cloneNode(true));
        }),
      );
      await expect(expectSuccessInExistingRegion(page)).rejects.toThrow(
        "The success alert must enter the status region that was on the page before the submit",
      );
    },
  );
});
