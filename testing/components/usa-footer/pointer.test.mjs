import { describe } from "vitest";
import { test, expect } from "#components/usa-footer/browser.mjs";
import { recordsOf } from "#support/activation.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { expectLabelsInNames, pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  contactLinks,
  contactViewport,
  controls,
  resizeFooter,
  sectionButtons,
  signupButton,
  signupField,
  tabStops,
} from "#components/usa-footer/footer.mjs";
import { submissions, validEmail } from "#components/usa-footer/signup.mjs";

const links = ".usa-footer a";
const clicks = recordsOf("footerClicks");
// Every control but the phone and email links, which wrap at 480px.
const controlsBesideContact = `${controls}:not([href^="tel:"], [href^="mailto:"])`;

/**
 * Scenario: at each viewport in `viewports`, measure each shown control that
 * `targets` matches, every link, button and field by default, against every
 * other control, and at 320px open each big footer section and measure
 * again.
 * Expected: each is an uncovered 24px square, or its 24px spacing circle
 * meets no other control.
 */
async function expectTargetsLargeEnough(
  page,
  viewports,
  { targets = controls, minimumCount = 7 } = {},
) {
  const options = { others: page.locator(controls), minimumCount };
  for (const viewport of viewports) {
    await resizeFooter(page, viewport);
    const measured = page.locator(targets);
    await expectTargetSizeMinimum(measured, options);
    for (const button of await sectionButtons(page).all()) {
      await button.click();
      await expectTargetSizeMinimum(measured, options);
    }
  }
}

/**
 * Scenario: press the mouse on each link, move to the page corner and
 * release; then press and release on the link.
 * Expected: nothing is activated on the press or the cancelled release; a
 * release on the link activates it once.
 */
async function expectLinkPressCancels(page, variant) {
  const labels = tabStops(variant)
    .filter(({ kind }) => !["topic", "field", "submit"].includes(kind))
    .map(({ label }) => label);
  const activated = [];
  for (const [index, label] of labels.entries()) {
    const link = page.locator(links).nth(index);
    const name = `link ${index + 1}, "${label}",`;
    const pending = async () =>
      expect(
        await clicks(page),
        `Pressing ${name} must not activate it`,
      ).toEqual(activated);
    await link.scrollIntoViewIfNeeded();
    await pressAndRelease(page, link, true, pending);
    expect(
      await clicks(page),
      `Releasing off ${name} must not activate it`,
    ).toEqual(activated);
    await link.scrollIntoViewIfNeeded();
    await pressAndRelease(page, link, false, pending);
    activated.push(index);
    expect(
      await clicks(page),
      `Releasing on ${name} must activate it once`,
    ).toEqual(activated);
  }
}

/**
 * Scenario: at 320px, press the mouse on each big footer section button,
 * move to the page corner and release; then press and release on the
 * button.
 * Expected: the section stays closed on the press and the cancelled release,
 * and opens on a release on its button.
 */
async function expectSectionPressCancels(page) {
  await resizeFooter(page, narrowViewport);
  for (const [index, button] of (await sectionButtons(page).all()).entries()) {
    const name = `section button ${index + 1}`;
    const expanded = () => button.getAttribute("aria-expanded");
    const pending = async () =>
      expect(await expanded(), `Pressing ${name} must not open it`).toBe(
        "false",
      );
    await pressAndRelease(page, button, true, pending);
    expect(await expanded(), `Releasing off ${name} must not open it`).toBe(
      "false",
    );
    await pressAndRelease(page, button, false, pending);
    expect(await expanded(), `Releasing on ${name} must open it`).toBe("true");
  }
}

/**
 * Scenario: on the consumer sign-up example with an address typed, press the
 * mouse on the Sign up button, move to the page corner and release; then
 * press and release on the button.
 * Expected: the form is not submitted on the press or the cancelled release;
 * a release on the button submits it once.
 */
async function expectSignupPressCancels(page) {
  await page.locator(signupField).fill(validEmail);
  const button = page.locator(signupButton);
  const pending = async () =>
    expect(
      await submissions(page),
      "Pressing the Sign up button must not submit the form",
    ).toBe(0);
  await button.scrollIntoViewIfNeeded();
  await pressAndRelease(page, button, true, pending);
  expect(
    await submissions(page),
    "Releasing off the Sign up button must not submit the form",
  ).toBe(0);
  await button.scrollIntoViewIfNeeded();
  await pressAndRelease(page, button, false, pending);
  expect(
    await submissions(page),
    "Releasing on the Sign up button must submit the form once",
  ).toBe(1);
}

/**
 * Scenario: compare the accessible names of the links and buttons with their
 * visible text at 1280px, and at 320px, where the big footer adds section
 * buttons; find the sign-up field by its visible label.
 * Expected: every name contains the text shown, so speech input can say
 * what it sees.
 */
async function expectNamesContainLabels(page, { fields = [] } = {}) {
  const named = page.locator(".usa-footer :is(a, button)");
  await expectLabelsInNames(page, { fields, buttons: named });
  await resizeFooter(page, narrowViewport);
  await expectLabelsInNames(page, { fields, buttons: named });
}

describe("default variant", () => {
  test("[FT-P01] A link activates only when the mouse is released on it", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await expectLinkPressCancels(page, "default");
  });

  test("[FT-P02] Links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await expectTargetsLargeEnough(page, [
      desktopContext.viewport,
      narrowViewport,
    ]);
  });

  /**
   * Scenario: at 480px, where the contact column is too narrow for the phone
   * and email links side by side, measure each of them against every link.
   * Expected: each is an uncovered 24px square, or its 24px spacing circle
   * meets no other link.
   */
  test(
    "[FT-P02] Phone and email links are at least 24px or spaced apart at 480px",
    { tags: ["FT-CONTACT-TARGET-SIZE"] },
    async ({ page, openFooter }) => {
      await openFooter("default");
      await expectTargetsLargeEnough(page, [contactViewport], {
        targets: contactLinks,
        minimumCount: 2,
      });
    },
  );

  test("[FT-P02] Controls other than the phone and email links are at least 24px or spaced apart at 480px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await expectTargetsLargeEnough(page, [contactViewport], {
      targets: controlsBesideContact,
    });
  });

  test("[FT-P03] Accessible names contain the visible labels", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await expectNamesContainLabels(page);
  });
});

describe("big variant", () => {
  test("[FT-P01] A link activates only when the mouse is released on it", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectLinkPressCancels(page, "big");
  });

  test("[FT-P01-mobile] A section opens only when the mouse is released on its button", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectSectionPressCancels(page);
  });

  test("[FT-P02] Links, buttons and the field are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectTargetsLargeEnough(page, [
      desktopContext.viewport,
      narrowViewport,
    ]);
  });

  /**
   * Scenario: at 480px, where the contact column is too narrow for the phone
   * and email links side by side, measure each of them against every link,
   * button and field.
   * Expected: each is an uncovered 24px square, or its 24px spacing circle
   * meets no other control.
   */
  test(
    "[FT-P02] Phone and email links are at least 24px or spaced apart at 480px",
    { tags: ["FT-CONTACT-TARGET-SIZE"] },
    async ({ page, openFooter }) => {
      await openFooter("big");
      await expectTargetsLargeEnough(page, [contactViewport], {
        targets: contactLinks,
        minimumCount: 2,
      });
    },
  );

  test("[FT-P02] Controls other than the phone and email links are at least 24px or spaced apart at 480px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectTargetsLargeEnough(page, [contactViewport], {
      targets: controlsBesideContact,
    });
  });

  test("[FT-P03] Accessible names contain the visible labels", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectNamesContainLabels(page, { fields: ["Your email address"] });
  });
});

describe("slim variant", () => {
  test("[FT-P01] A link activates only when the mouse is released on it", async ({
    page,
    openFooter,
  }) => {
    await openFooter("slim");
    await expectLinkPressCancels(page, "slim");
  });

  test("[FT-P02] Links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("slim");
    await expectTargetsLargeEnough(page, [
      desktopContext.viewport,
      narrowViewport,
    ]);
  });

  test("[FT-P02] Links are at least 24px or spaced apart at 480px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("slim");
    await expectTargetsLargeEnough(page, [contactViewport]);
  });

  test("[FT-P03] Accessible names contain the visible labels", async ({
    page,
    openFooter,
  }) => {
    await openFooter("slim");
    await expectNamesContainLabels(page);
  });
});

describe("consumer sign-up example", () => {
  test("[FT-P01] The Sign up button submits only when the mouse is released on it", async ({
    page,
    openFooter,
  }) => {
    await openFooter("signup");
    await expectSignupPressCancels(page);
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
   * Scenario: make the primary links activate on mousedown, then run the
   * cancellation check.
   * Expected: the check rejects the press that activates the first primary
   * link.
   */
  test("[FT-P01] A link that activates on press fails the cancellation check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await page.evaluate(() =>
      document.addEventListener("mousedown", (event) => {
        const link = event.target.closest(".usa-footer__primary-link");
        if (link) link.click();
      }),
    );
    await expect(expectLinkPressCancels(page, "default")).rejects.toThrow(
      'Pressing link 2, "<Primary link>", must not activate it',
    );
  });

  /**
   * Scenario: make the Sign up button submit its form on mousedown, then run
   * the cancellation check.
   * Expected: the check rejects the press that submits the form.
   */
  test("[FT-P01] A Sign up button that submits on press fails the cancellation check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("signup");
    await page
      .locator(signupButton)
      .evaluate((button) =>
        button.addEventListener("mousedown", () => button.form.requestSubmit()),
      );
    await expect(expectSignupPressCancels(page)).rejects.toThrow(
      "Pressing the Sign up button must not submit the form",
    );
  });

  /**
   * Scenario: make the section buttons open on mousedown at 320px, then run
   * the cancellation check.
   * Expected: the check rejects the press that opens the first section.
   */
  test("[FT-P01-mobile] A section button that opens on press fails the cancellation check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await page.evaluate(() =>
      document.addEventListener("mousedown", (event) => {
        const button = event.target.closest(
          ".usa-footer__primary-link--button",
        );
        if (button) button.click();
      }),
    );
    await expect(expectSectionPressCancels(page)).rejects.toThrow(
      "Pressing section button 1 must not open it",
    );
  });

  /**
   * Scenario: set the big footer's secondary links in 10px type on 12px
   * lines with no space between them, then run the target size check.
   * Expected: the check rejects them because each spacing circle meets a
   * neighbor.
   */
  test("[FT-P02] A small secondary link pressed against its neighbors fails the target size check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await page.addStyleTag({
      content:
        ".usa-footer__secondary-link { margin: 0 !important; padding: 0 !important; font-size: 10px !important; line-height: 12px !important; }",
    });
    await expect(
      expectTargetsLargeEnough(page, [desktopContext.viewport]),
    ).rejects.toThrow(
      /"<Secondary link>" \([\d.]+x[\d.]+ CSS px .* circle meets a "<Secondary link>"/,
    );
  });

  /**
   * Scenario: name the first primary link "Overview" with aria-label, then
   * run the name check.
   * Expected: the check rejects the name, which lacks the visible label.
   */
  test("[FT-P03] A link named apart from its label fails the name check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await page
      .locator(".usa-footer__primary-link")
      .first()
      .evaluate((link) => link.setAttribute("aria-label", "Overview"));
    await expect(expectNamesContainLabels(page)).rejects.toThrow(
      '"Overview" lacks "<Primary link>"',
    );
  });
});
