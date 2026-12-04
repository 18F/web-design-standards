import { describe } from "vitest";
import { test, expect } from "#components/usa-modal/browser.mjs";
import { activeMatches } from "#support/focus.mjs";
import {
  closeButton,
  expectClosedAt,
  openWithKey,
  tabWithinDialog,
} from "#components/usa-modal/dialog.mjs";

/** The consumer page, not USWDS, stores the request and validates the form. */
const stored = (page) =>
  page.evaluate(() => sessionStorage.getItem("modal-consumer-request-1042"));

const description = (page, selector) =>
  page.locator(selector).evaluate((element) =>
    element
      .getAttribute("aria-describedby")
      .split(" ")
      .map((id) => document.getElementById(id).textContent.trim())
      .join(" "),
  );

async function openDeleteConfirmation(page, openModal) {
  await openModal("delete-request");
  expect(await stored(page)).toBe("saved");
  await openWithKey(page);
  expect(
    await page
      .getByRole("dialog", { name: "Delete saved request?", exact: true })
      .count(),
  ).toBe(1);
  expect(await stored(page), "Opening must not delete the record").toBe(
    "saved",
  );
  expect(await activeMatches(page, "#cancel-delete")).toBe(true);
}

async function expectRecord(page, value, status) {
  expect(await stored(page)).toBe(value);
  expect(await page.locator("#saved-record").count()).toBe(
    value === "saved" ? 1 : 0,
  );
  expect(await page.locator("#delete-status").innerText()).toBe(status);
}

async function submitEmptyContact(page, openModal) {
  await openModal("contact-form");
  await openWithKey(page);
  expect(await activeMatches(page, "#contact-name:required")).toBe(true);
  expect(await description(page, "#contact-name")).toBe(
    "Use the name that should appear on the request.",
  );
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => window.contactSubmissions)).toEqual([
    { trusted: true, value: "" },
  ]);
  expect(
    await page
      .getByRole("dialog", { name: "Update request contact", exact: true })
      .count(),
  ).toBe(1);
}

describe("consumer delete request example", () => {
  /**
   * Scenario: open the confirmation for stored request 1042 and leave it
   * with Cancel, Escape, then the close button.
   * Expected: each way out closes the dialog at the opener and the request
   * stays saved, including after a reload.
   */
  test("[MD-E01] Cancel, Escape and the close button each leave the stored request in place", async ({
    page,
    openModal,
  }) => {
    for (const leave of ["Cancel", "Escape", "close button"]) {
      await openDeleteConfirmation(page, openModal);
      if (leave === "Cancel") await page.keyboard.press("Enter");
      if (leave === "Escape") await page.keyboard.press("Escape");
      if (leave === "close button") {
        await tabWithinDialog(page, closeButton);
        await page.keyboard.press("Space");
      }
      await expectClosedAt(page);
      await expectRecord(page, "saved", "Request 1042 is saved.");
      await page.reload();
      await expectRecord(page, "saved", "Request 1042 is saved.");
    }
  });

  /**
   * Scenario: open the confirmation and choose Delete request.
   * Expected: only this explicit choice deletes the record. The status
   * message reports it and the deletion survives a reload.
   */
  test("[MD-E01] Only choosing Delete request deletes the stored request", async ({
    page,
    openModal,
  }) => {
    await openDeleteConfirmation(page, openModal);
    await page.keyboard.press("Shift+Tab");
    expect(await activeMatches(page, "#confirm-delete")).toBe(true);
    await page.keyboard.press("Enter");
    await expectClosedAt(page);
    await expectRecord(page, "deleted", "Request 1042 deleted.");
    await page.reload();
    await expectRecord(page, "deleted", "Request 1042 deleted.");
  });
});

describe("consumer contact form example", () => {
  /**
   * Scenario: submit the consumer's contact form with the required name
   * empty.
   * Expected: the dialog stays open, the field is marked invalid and its
   * description gains an error that names the field and says how to fix it.
   */
  test("[MD-E02] Submitting without the required name shows an error that names the field and the fix", async ({
    page,
    openModal,
  }) => {
    await submitEmptyContact(page, openModal);
    expect(
      await page.locator("#contact-name").getAttribute("aria-invalid"),
    ).toBe("true");
    expect(await page.locator("#contact-error").isVisible()).toBe(true);
    expect(await description(page, "#contact-name")).toBe(
      "Use the name that should appear on the request. Contact name is required. Enter a contact name.",
    );
  });

  /**
   * Scenario: after the error, enter a name and submit again.
   * Expected: the error and invalid state are removed, the status message
   * confirms the save, and Escape still closes the dialog at the opener.
   */
  test("[MD-E03] Correcting the name removes the error and confirms the save", async ({
    page,
    openModal,
  }) => {
    await submitEmptyContact(page, openModal);
    await page.keyboard.press("Shift+Tab");
    expect(await activeMatches(page, "#contact-name")).toBe(true);
    await page.keyboard.type("Ada Lovelace");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    expect(await page.evaluate(() => window.contactSubmissions.at(-1))).toEqual(
      { trusted: true, value: "Ada Lovelace" },
    );
    expect(
      await page.locator("#contact-name").getAttribute("aria-invalid"),
    ).toBeNull();
    expect(await page.locator("#contact-error").count()).toBe(0);
    expect(await description(page, "#contact-name")).toBe(
      "Use the name that should appear on the request.",
    );
    expect(await page.getByRole("status").innerText()).toBe(
      "Contact saved: Ada Lovelace",
    );
    await page.keyboard.press("Escape");
    await expectClosedAt(page);
  });
});
