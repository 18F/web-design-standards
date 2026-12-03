import { describe } from "vitest";
import { test, expect } from "#components/usa-modal/browser.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import {
  expectTargetSizeMinimum,
  pointerControls,
} from "#support/target-size.mjs";
import {
  center,
  closeButton,
  comboInput,
  dateButton,
  dateInput,
  expectClosedAt,
  expectOpen,
  footerAction,
  openCount,
  opener,
  overlayPoint,
  waitForPaint,
  wrapper,
} from "#components/usa-modal/dialog.mjs";

const calendar = `${wrapper} .usa-date-picker__calendar`;
const comboToggle = `${wrapper} .usa-combo-box__toggle-list`;
const comboOptions = `${wrapper} .usa-combo-box__list [role="option"]`;
const comboClear = `${wrapper} .usa-combo-box__clear-input`;
const widths = [desktopContext.viewport.width, narrowViewport.width];

/**
 * Each target holds an uncovered 24px square or meets the spacing exception
 * against the other visible controls inside `scope`. The equivalent-control
 * exception is checked separately.
 */
async function expectTargets(
  page,
  selector,
  minimumCount = 1,
  scope = wrapper,
) {
  await expectTargetSizeMinimum(page.locator(selector), {
    others: page.locator(scope).locator(pointerControls),
    minimumCount,
  });
}

/** Opens `variant` at `width` with the pointer after measuring the opener. */
async function openAt(page, openModal, variant, width) {
  await page.setViewportSize({ width, height: 800 });
  // A fixed date keeps the calendar's days stable.
  await page.clock.setFixedTime(new Date("2026-06-15T12:00:00Z"));
  await openModal(variant);
  await expectTargets(page, opener, 1, "body");
  await page.locator(opener).click();
  await expectOpen(page);
  await waitForPaint(page);
}

async function expectDialogChrome(page) {
  await expectTargets(page, `${footerAction(1)}, ${footerAction(2)}`, 2);
  await expectTargets(page, closeButton);
}

/**
 * Mouse input goes to page coordinates, so it reaches whatever is painted
 * there. Locator clicks would wait for the overlay to clear instead.
 */
async function press(page, point) {
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
}

async function release(page, point) {
  await page.mouse.move(point.x, point.y);
  await page.mouse.up();
}

async function openByMouse(page) {
  const point = await center(page, opener);
  await press(page, point);
  await release(page, point);
  await expectOpen(page);
}

/**
 * Counts trusted clicks on the background sentinel, and records the target of
 * every trusted click in the document.
 */
async function watchClicks(page) {
  await page.evaluate(() => {
    window.backgroundClicks = 0;
    window.clickTargets = [];
    document
      .querySelector("#before-modal")
      .addEventListener("click", (event) => {
        if (event.isTrusted) window.backgroundClicks += 1;
      });
    document.addEventListener(
      "click",
      (event) => {
        if (event.isTrusted)
          window.clickTargets.push(event.target.id || event.target.className);
      },
      true,
    );
  });
}

describe("default variant", () => {
  /**
   * Scenario: at 1280px and 320px wide, measure the opener, then open the
   * dialog and measure the close button and both footer actions.
   * Expected: each is at least 24 by 24px or has clear spacing.
   */
  test("[MD-P01] The opener, close button and footer actions are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openModal,
  }) => {
    for (const width of widths) {
      await openAt(page, openModal, "default", width);
      await expectDialogChrome(page);
    }
  });

  /**
   * Scenario: press the opener, move to the sentinel before it and release,
   * then press and release on the opener.
   * Expected: nothing opens on press or after the drag away, and a complete
   * click opens the dialog.
   */
  test("[MD-P03] Dragging off the opener before release does not open the dialog", async ({
    page,
    openModal,
  }) => {
    await openModal("default");
    const start = await center(page, opener);
    await press(page, start);
    expect(await openCount(page)).toBe(0);
    await release(page, await center(page, "#before-modal"));
    expect(await openCount(page)).toBe(0);
    await press(page, start);
    await release(page, start);
    await expectOpen(page);
  });

  /**
   * Scenario: for each of the two footer actions and the close button, press
   * it, move onto the dialog heading and release, then click it.
   * Expected: the dialog stays open on press and after the drag away, and the
   * complete click closes it and returns focus to the opener.
   */
  test("[MD-P03] Dragging off either footer action or the close button before release keeps the dialog open", async ({
    page,
    openModal,
  }) => {
    for (const target of [footerAction(1), footerAction(2), closeButton]) {
      await openModal("default");
      await openByMouse(page);
      const start = await center(page, target);
      await press(page, start);
      await expectOpen(page);
      await release(page, await center(page, `${wrapper} h2`));
      await expectOpen(page);
      await press(page, start);
      await release(page, start);
      await expectClosedAt(page);
    }
  });

  /**
   * Scenario: press the overlay outside the dialog, check the dialog, then
   * release in place.
   * Expected: the press does nothing, and the release closes the dialog and
   * returns focus to the opener. Completing on the up event is an allowed
   * alternative for this target.
   */
  test("[MD-P03-overlay] Pressing the overlay does nothing until release, which closes the dialog", async ({
    page,
    openModal,
  }) => {
    await openModal("default");
    await openByMouse(page);
    const point = await overlayPoint(page);
    await press(page, point);
    expect(await openCount(page)).toBe(1);
    await release(page, point);
    await expectClosedAt(page);
  });

  /**
   * Scenario: with the dialog open, click where the background sentinel is
   * painted.
   * Expected: the background control is not activated, and the dismissible
   * dialog closes and returns focus to the opener (APG dialog pattern).
   */
  test("[MD-P02] A click on the overlay over a background control closes the dialog without activating the control", async ({
    page,
    openModal,
  }) => {
    await openModal("default");
    const point = await center(page, "#before-modal");
    await openByMouse(page);
    await watchClicks(page);
    await page.mouse.click(point.x, point.y);
    expect(await page.evaluate(() => window.backgroundClicks)).toBe(0);
    expect(await page.evaluate(() => window.clickTargets)).toEqual([
      "usa-modal-overlay",
    ]);
    await expectClosedAt(page);
  });
});

describe("large variant", () => {
  /**
   * Large differs from default only in its maximum width, which applies at
   * wide viewports.
   */
  test("[MD-P01] The opener, close button and footer actions are at least 24px or spaced apart at 1280px", async ({
    page,
    openModal,
  }) => {
    await openAt(page, openModal, "large", desktopContext.viewport.width);
    await expectDialogChrome(page);
  });
});

describe("forced-action variant", () => {
  test("[MD-P01] The opener and both footer actions are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openModal,
  }) => {
    for (const width of widths) {
      await openAt(page, openModal, "forced-action", width);
      expect(await page.locator(closeButton).count()).toBe(0);
      await expectTargets(page, `${footerAction(1)}, ${footerAction(2)}`, 2);
    }
  });

  /**
   * Scenario: press and release on the overlay outside the dialog.
   * Expected: the dialog stays open, and a choice still closes it.
   */
  test("[MD-P03-overlay] Pressing and releasing on the overlay leaves the dialog open", async ({
    page,
    openModal,
  }) => {
    await openModal("forced-action");
    await openByMouse(page);
    const point = await overlayPoint(page);
    await press(page, point);
    await release(page, point);
    expect(await openCount(page)).toBe(1);
    await page.locator(footerAction(2)).click();
    await expectClosedAt(page);
  });

  /**
   * Scenario: with the dialog open, click where the background sentinel is
   * painted.
   * Expected: the background control is not activated and the dialog stays
   * open.
   */
  test("[MD-P02] A click over a background control neither activates it nor closes the dialog", async ({
    page,
    openModal,
  }) => {
    await openModal("forced-action");
    const point = await center(page, "#before-modal");
    await openByMouse(page);
    await watchClicks(page);
    await page.mouse.click(point.x, point.y);
    expect(await page.evaluate(() => window.backgroundClicks)).toBe(0);
    expect(await openCount(page)).toBe(1);
  });

  /**
   * Scenario: click the overlay outside the dialog, then press Tab three
   * times.
   * Expected: focus stays inside the still-open dialog and never reaches the
   * page behind it, which is hidden from assistive technology.
   */
  test(
    "[MD-P02] After a click on the overlay, Tab keeps focus inside the dialog",
    { tags: ["MD-FORCED-ACTION-FOCUS-TRAP"] },
    async ({ page, openModal }) => {
      await openModal("forced-action");
      await openByMouse(page);
      const point = await overlayPoint(page);
      await page.mouse.click(point.x, point.y);
      for (let step = 0; step < 3; step += 1) {
        await page.keyboard.press("Tab");
        await expectOpen(page);
      }
    },
  );
});

describe("nested-form variant", () => {
  /**
   * Scenario: at 1280px and 320px wide, open the dialog and measure its
   * chrome and the nested date and combo box controls.
   * Expected: each meets size or spacing, and the empty combo box shows no
   * clear button.
   */
  test("[MD-P01] Dialog chrome, date and combo box targets are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openModal,
  }) => {
    for (const width of widths) {
      await openAt(page, openModal, "nested-form", width);
      await expectDialogChrome(page);
      await expectTargets(
        page,
        [dateInput, dateButton, comboInput, comboToggle].join(","),
        4,
      );
      expect(await page.locator(comboClear).isVisible()).toBe(false);
    }
  });

  /**
   * Scenario: at 1280px and 320px wide, open the calendar (fixed to June 2026)
   * with the pointer, measure every button, then click the focused day.
   * Expected: every day and navigation button meets size or spacing, and the
   * click fills the date field.
   */
  test("[MD-P01] Every calendar day and navigation button is at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openModal,
  }) => {
    for (const width of widths) {
      await openAt(page, openModal, "nested-form", width);
      await page.locator(dateButton).click();
      expect(await page.locator(calendar).isVisible()).toBe(true);
      await expectTargets(page, `${calendar} button`, 34);
      await page
        .locator(`${calendar} .usa-date-picker__calendar__date--focused`)
        .click();
      expect(await page.locator(dateInput).inputValue()).toBe("06/15/2026");
    }
  });

  /**
   * Scenario: at 1280px and 320px wide, open the month picker from the
   * calendar and measure it, then pick the selected month, open the year
   * picker and measure it.
   * Expected: all 12 months and the year buttons meet size or spacing.
   */
  test("[MD-P01] Month and year picker buttons are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openModal,
  }) => {
    for (const width of widths) {
      await openAt(page, openModal, "nested-form", width);
      await page.locator(dateButton).click();
      await page
        .locator(`${calendar} .usa-date-picker__calendar__month-selection`)
        .click();
      await expectTargets(
        page,
        `${calendar} .usa-date-picker__calendar__month`,
        12,
      );
      await page
        .locator(`${calendar} .usa-date-picker__calendar__month--selected`)
        .click();
      await page
        .locator(`${calendar} .usa-date-picker__calendar__year-selection`)
        .click();
      await expectTargets(page, `${calendar} button`, 12);
    }
  });

  /**
   * Scenario: at 1280px and 320px wide, open the combo box list with its
   * toggle, measure the options, choose one and measure the clear button.
   * Expected: options and the clear button meet size or spacing.
   */
  test("[MD-P01] Combo box options and the clear button are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openModal,
  }) => {
    for (const width of widths) {
      await openAt(page, openModal, "nested-form", width);
      await page.locator(comboToggle).click();
      await expectTargets(page, comboOptions, 3);
      await page.locator(comboOptions).nth(1).click();
      expect(await page.locator(comboInput).inputValue()).not.toBe("");
      await expectTargets(page, comboClear);
    }
  });

  /**
   * Scenario: at 1280px and 320px wide, type 09/15/2027 into the date field,
   * then open the calendar.
   * Expected: the field itself is at least 24 by 24px, the submitted
   * value is 2027-09-15 and the calendar opens on that selected day. The
   * field is the equivalent control that sets any year, month and day
   * without the calendar's buttons.
   */
  test("[MD-P01-equivalent] The full-size date field sets a date the calendar then shows at 1280px and 320px", async ({
    page,
    openModal,
  }) => {
    for (const width of widths) {
      await openAt(page, openModal, "nested-form", width);
      await expectTargetSizeMinimum(page.locator(dateInput), {
        spacing: false,
      });
      await page.locator(dateInput).click();
      await page.keyboard.type("09/15/2027");
      await page.keyboard.press("Tab");
      expect(
        await page
          .locator(`${wrapper} .usa-date-picker__internal-input`)
          .inputValue(),
      ).toBe("2027-09-15");
      await page.locator(dateButton).click();
      expect(
        await page
          .locator(`${calendar} .usa-date-picker__calendar__date--selected`)
          .getAttribute("data-value"),
      ).toBe("2027-09-15");
    }
  });
});

describe("negative controls", () => {
  /**
   * Scenario: add a 24px button, an isolated 20px button and two touching
   * 16px buttons to the open dialog.
   * Expected: the first two pass the target size check and the touching pair
   * fails it.
   */
  test(
    "[MD-P01] The target size check accepts 24px and spaced 20px buttons and rejects touching 16px ones",
    { tags: ["control"] },
    async ({ page, openModal }) => {
      await openAt(page, openModal, "default", desktopContext.viewport.width);
      await page.locator(`${wrapper} .usa-modal__main`).evaluate((main) => {
        for (const ids of [["size-24"], ["size-20"], ["size-a", "size-b"]]) {
          const row = main.appendChild(document.createElement("div"));
          row.style.cssText = "padding:32px;display:flex";
          for (const id of ids) {
            const size = { "size-24": 24, "size-20": 20 }[id] ?? 16;
            const button = row.appendChild(document.createElement("button"));
            button.id = id;
            button.textContent = id.at(-1);
            button.style.cssText = `width:${size}px;height:${size}px;padding:0;border:0;min-width:0`;
          }
        }
      });
      await expectTargets(page, "#size-24, #size-20", 2);
      await expect(expectTargets(page, "#size-a")).rejects.toThrow(/size-b/);
    },
  );
});
