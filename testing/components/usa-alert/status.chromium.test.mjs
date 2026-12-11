import { describe } from "vitest";
import { axProperties, axText } from "#support/accessibility-tree.mjs";
import { test, expect } from "#components/usa-alert/browser.mjs";
import { formAlerts } from "#components/usa-alert/fixture.mjs";
import { formAlert, submitForm } from "#components/usa-alert/alerts.mjs";

/**
 * Screen readers hear the form's messages through the accessibility tree,
 * not the DOM: after an empty submit the error alert is exposed as an
 * assertive alert carrying its heading and text. axText joins the heading's
 * and the paragraph's text without a separator.
 */
async function expectErrorExposed(page) {
  await submitForm(page);
  expect(
    await axProperties(page, formAlert.error),
    "The error alert in the accessibility tree",
  ).toMatchObject({ ignored: false, role: "alert", live: "assertive" });
  expect(await axText(page, formAlert.error), "The error alert's text").toBe(
    `${formAlerts.error.title}${formAlerts.error.text}`,
  );
}

/**
 * After a successful submit the status region is exposed as a polite status
 * carrying the success alert's heading and text.
 */
async function expectSuccessExposed(page) {
  await submitForm(page, "Ada Lovelace");
  expect(
    await axProperties(page, "#alert-form-status"),
    "The status region in the accessibility tree",
  ).toMatchObject({ ignored: false, role: "status", live: "polite" });
  expect(
    await axText(page, "#alert-form-status"),
    "The status region's text",
  ).toBe(`${formAlerts.success.title}${formAlerts.success.text}`);
}

describe("consumer form example", () => {
  test("[AL-L03] The accessibility tree exposes the error alert as assertive with its text", async ({
    page,
    openAlert,
  }) => {
    await openAlert("form");
    await expectErrorExposed(page);
  });

  test("[AL-L03] The accessibility tree exposes the success message in a polite status region", async ({
    page,
    openAlert,
  }) => {
    await openAlert("form");
    await expectSuccessExposed(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the consumer renders the error alert hidden from the
   * accessibility tree with aria-hidden.
   * Expected: the error exposure check rejects the ignored alert.
   */
  test(
    "[AL-L03] An error alert hidden from the accessibility tree fails the error exposure check",
    { tags: ["control"] },
    async ({ page, openAlert }) => {
      await openAlert("form");
      await page
        .locator("#alert-form-error-template")
        .evaluate((template) =>
          template.content
            .querySelector(".usa-alert")
            .setAttribute("aria-hidden", "true"),
        );
      await expect(expectErrorExposed(page)).rejects.toThrow(
        "The error alert in the accessibility tree",
      );
    },
  );

  /**
   * Scenario: the status region loses its role before the submit.
   * Expected: the success exposure check rejects the region's role and
   * politeness.
   */
  test(
    "[AL-L03] A status region without its role fails the success exposure check",
    { tags: ["control"] },
    async ({ page, openAlert }) => {
      await openAlert("form");
      await page
        .locator("#alert-form-status")
        .evaluate((region) => region.removeAttribute("role"));
      await expect(expectSuccessExposed(page)).rejects.toThrow(
        "The status region in the accessibility tree",
      );
    },
  );
});
