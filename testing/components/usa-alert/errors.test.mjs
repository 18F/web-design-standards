import { describe } from "vitest";
import { test, expect } from "#components/usa-alert/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { formAlerts } from "#components/usa-alert/fixture.mjs";
import {
  formAlert,
  submissions,
  submitForm,
} from "#components/usa-alert/alerts.mjs";

/**
 * Scenario: select Submit with the Full name field empty.
 * Expected: the error alert appears with the error modifier, its heading
 * says the information needs checking, and its text names the field by its
 * label, says it is missing and says how to fix it; no success alert is
 * shown.
 */
async function expectEmptySubmitDescribed(page) {
  const alert = await submitForm(page);
  expect(await alert.isVisible(), "The error alert must be visible").toBe(true);
  expect(
    await alert.evaluate((element) =>
      element.classList.contains("usa-alert--error"),
    ),
    "The error alert must have the error modifier",
  ).toBe(true);
  expect(
    normalizeSpace(await alert.locator(".usa-alert__heading").textContent()),
    "The error heading",
  ).toBe(formAlerts.error.title);
  const label = normalizeSpace(
    await page.locator('label[for="full-name"]').textContent(),
  );
  const text = normalizeSpace(
    await alert.locator(".usa-alert__text").textContent(),
  );
  expect(text, `The error text must name the field "${label}"`).toContain(
    `${label} is missing.`,
  );
  expect(text, "The error text must say how to fix the error").toContain(
    "Enter your full name, then select Submit again.",
  );
  expect(
    await page.locator(formAlert.success).count(),
    "Success alerts after the failed submit",
  ).toBe(0);
  expect(await submissions(page), "Submissions").toEqual(["error"]);
}

/**
 * Scenario: select Submit with the field empty, type a name and select
 * Submit again, then clear the field and select Submit a third time.
 * Expected: the second submit removes the error alert and shows the success
 * alert, and the third removes the success alert and shows the error alert
 * again, so no message outlasts the submit it describes.
 */
async function expectMessagesReplaced(page) {
  await submitForm(page);
  const success = await submitForm(page, "Ada Lovelace");
  expect(
    await page.locator(formAlert.error).count(),
    "Error alerts after the successful submit",
  ).toBe(0);
  expect(
    normalizeSpace(await success.textContent()),
    "The success alert text",
  ).toBe(`${formAlerts.success.title} ${formAlerts.success.text}`);
  await submitForm(page);
  expect(
    await page.locator(formAlert.success).count(),
    "Success alerts after the failed submit",
  ).toBe(0);
  expect(await submissions(page), "Submissions").toEqual([
    "error",
    "success",
    "error",
  ]);
}

describe("consumer form example", () => {
  test("[AL-E01] An empty submit shows an error alert that names the field and how to fix it", async ({
    page,
    openAlert,
  }) => {
    await openAlert("form");
    await expectEmptySubmitDescribed(page);
  });

  test("[AL-E02] Each submit replaces the previous alert with the one for its outcome", async ({
    page,
    openAlert,
  }) => {
    await openAlert("form");
    await expectMessagesReplaced(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the consumer's error alert says only "Something went wrong."
   * Expected: the error description check rejects the text for not naming
   * the field.
   */
  test(
    "[AL-E01] An error alert that does not name the field fails the error description check",
    { tags: ["control"] },
    async ({ page, openAlert }) => {
      await openAlert("form");
      await page.locator("#alert-form-error-template").evaluate((template) => {
        template.content.querySelector(".usa-alert__text").textContent =
          "Something went wrong.";
      });
      await expect(expectEmptySubmitDescribed(page)).rejects.toThrow(
        'The error text must name the field "Full name"',
      );
    },
  );

  /**
   * Scenario: after each submit the consumer puts the error alert back when
   * its container is empty, so it stays after a successful submit.
   * Expected: the replacement check rejects the error alert left beside the
   * success alert.
   */
  test(
    "[AL-E02] An error alert left after a successful submit fails the replacement check",
    { tags: ["control"] },
    async ({ page, openAlert }) => {
      await openAlert("form");
      await page.locator("#alert-form").evaluate((form) =>
        form.addEventListener("submit", () => {
          const container = form.querySelector("#alert-form-error");
          if (container.childElementCount === 0)
            container.append(
              document
                .querySelector("#alert-form-error-template")
                .content.cloneNode(true),
            );
        }),
      );
      await expect(expectMessagesReplaced(page)).rejects.toThrow(
        "Error alerts after the successful submit",
      );
    },
  );
});
