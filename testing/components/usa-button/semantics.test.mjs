import { describe } from "vitest";
import { test, expect } from "#components/usa-button/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { allButtons } from "#components/usa-button/assertions.mjs";

/** Visible labels in each demo, in document order. */
const demoLabels = [
  "Default",
  "Hover",
  "Active",
  "Focus",
  "Disabled",
  "aria-disabled",
  "Unstyled button",
];
const bigLabels = ["Default", "Disabled", "aria-disabled", "Unstyled button"];
const linkLabels = [
  "Default",
  "Hover",
  "Active",
  "Focus",
  "aria-disabled",
  "Unstyled button",
];
const disabledLabels = ["Disabled", "aria-disabled"];

async function expectVisibleLabels(page, labels) {
  const buttons = allButtons(page);
  expect(await buttons.count()).toBe(labels.length);
  for (const [index, button] of (await buttons.all()).entries()) {
    expect(await button.isVisible()).toBe(true);
    expect(normalizeSpace(await button.innerText())).toBe(labels[index]);
  }
}

/**
 * Scenario: inspect every rendered button in the demo.
 * Expected: a native button element with an explicit type, exposed with the
 * button role and named exactly by its visible text, so the name contains
 * the visible label.
 */
async function expectNativeButtonsNamedByText(page, labels, type = "button") {
  await expectVisibleLabels(page, labels);
  for (const [index, button] of (await allButtons(page).all()).entries()) {
    expect(await button.evaluate((element) => element.tagName)).toBe("BUTTON");
    expect(await button.getAttribute("type")).toBe(type);
    expect(
      await page
        .getByRole("button", { name: labels[index], exact: true })
        .count(),
      `Buttons named ${labels[index]}`,
    ).toBe(1);
  }
}

/**
 * Scenario: inspect every link styled as a button.
 * Expected: an anchor with an href, exposed with the link role, not the
 * button role, and named exactly by its own visible text.
 */
async function expectLinksNamedByText(page, labels) {
  await expectVisibleLabels(page, labels);
  for (const [index, link] of (await allButtons(page).all()).entries()) {
    expect(await link.evaluate((element) => element.tagName)).toBe("A");
    expect(await link.getAttribute("href")).toBe("#");
    expect(
      await page
        .getByRole("link", { name: labels[index], exact: true })
        .count(),
      `Links named ${labels[index]}`,
    ).toBe(1);
    expect(
      await page
        .getByRole("button", { name: labels[index], exact: true })
        .count(),
    ).toBe(0);
  }
}

/**
 * Scenario: inspect the disabled and aria-disabled examples beside the
 * enabled ones.
 * Expected: only those two are exposed as disabled; the native one through
 * the disabled attribute, the other through aria-disabled.
 */
async function expectDisabledStatesExposed(page, labels, role) {
  for (const label of labels) {
    const disabled = disabledLabels.includes(label);
    expect(
      await page
        .getByRole(role, { name: label, exact: true, disabled })
        .count(),
      `${label} must ${disabled ? "" : "not "}be exposed as disabled`,
    ).toBe(1);
  }
  const native = allButtons(page).filter({ hasText: /^\s*Disabled\s*$/ });
  const aria = allButtons(page).filter({ hasText: /^\s*aria-disabled\s*$/ });
  expect(await aria.getAttribute("aria-disabled")).toBe("true");
  expect(await aria.getAttribute("disabled")).toBeNull();
  if (labels.includes("Disabled"))
    expect(await native.getAttribute("disabled")).not.toBeNull();
}

/**
 * Scenario: inspect each button in the icon demo.
 * Expected: the icon is hidden from assistive technology, follows the label
 * in the DOM and on screen, and adds nothing to the button's name.
 */
async function expectIconHiddenAfterLabel(page) {
  const buttons = await allButtons(page).all();
  expect(buttons).toHaveLength(demoLabels.length);
  for (const [index, button] of buttons.entries()) {
    const layout = await button.evaluate((element) => {
      const icon = element.querySelector("svg.usa-icon");
      const text = element.firstChild;
      const range = document.createRange();
      range.selectNodeContents(text);
      return {
        hidden: icon.getAttribute("aria-hidden"),
        focusable: icon.tabIndex >= 0,
        textFirst:
          text.nodeType === window.Node.TEXT_NODE &&
          Boolean(
            text.compareDocumentPosition(icon) &
            window.Node.DOCUMENT_POSITION_FOLLOWING,
          ),
        textRight: range.getBoundingClientRect().right,
        iconLeft: icon.getBoundingClientRect().left,
        iconWidth: icon.getBoundingClientRect().width,
      };
    });
    expect(layout, `${demoLabels[index]} icon`).toMatchObject({
      hidden: "true",
      focusable: false,
      textFirst: true,
    });
    expect(layout.iconWidth).toBeGreaterThan(0);
    expect(layout.textRight).toBeLessThanOrEqual(layout.iconLeft + 1);
    expect(
      await page
        .getByRole("button", { name: demoLabels[index], exact: true })
        .count(),
    ).toBe(1);
  }
  expect(await page.getByRole("img").count()).toBe(0);
}

describe("default variant", () => {
  test("[BT-S01] Every button is a typed native button named by its visible text", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    await expectNativeButtonsNamedByText(page, demoLabels);
  });

  test("[BT-S03] Disabled and aria-disabled buttons are exposed as disabled", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    await expectDisabledStatesExposed(page, demoLabels, "button");
  });
});

describe("secondary variant", () => {
  test("[BT-S01] Every button is a typed native button named by its visible text", async ({
    page,
    openButton,
  }) => {
    await openButton("secondary");
    await expectNativeButtonsNamedByText(page, demoLabels);
  });
});

describe("accent-cool variant", () => {
  test("[BT-S01] Every button is a typed native button named by its visible text", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-cool");
    await expectNativeButtonsNamedByText(page, demoLabels);
  });
});

describe("accent-warm variant", () => {
  test("[BT-S01] Every button is a typed native button named by its visible text", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-warm");
    await expectNativeButtonsNamedByText(page, demoLabels);
  });
});

describe("base variant", () => {
  test("[BT-S01] Every button is a typed native button named by its visible text", async ({
    page,
    openButton,
  }) => {
    await openButton("base");
    await expectNativeButtonsNamedByText(page, demoLabels);
  });
});

describe("outline variant", () => {
  test("[BT-S01] Every button is a typed native button named by its visible text", async ({
    page,
    openButton,
  }) => {
    await openButton("outline");
    await expectNativeButtonsNamedByText(page, demoLabels);
  });

  test("[BT-S03] Disabled and aria-disabled buttons are exposed as disabled", async ({
    page,
    openButton,
  }) => {
    await openButton("outline");
    await expectDisabledStatesExposed(page, demoLabels, "button");
  });
});

describe("outline-inverse variant", () => {
  test("[BT-S01] Every button is a typed native button named by its visible text", async ({
    page,
    openButton,
  }) => {
    await openButton("outline-inverse");
    await expectNativeButtonsNamedByText(page, demoLabels);
  });

  test("[BT-S03] Disabled and aria-disabled buttons are exposed as disabled", async ({
    page,
    openButton,
  }) => {
    await openButton("outline-inverse");
    await expectDisabledStatesExposed(page, demoLabels, "button");
  });
});

describe("big variant", () => {
  test("[BT-S01] Every button is a typed native button named by its visible text", async ({
    page,
    openButton,
  }) => {
    await openButton("big");
    await expectNativeButtonsNamedByText(page, bigLabels);
  });

  test("[BT-S03] Disabled and aria-disabled buttons are exposed as disabled", async ({
    page,
    openButton,
  }) => {
    await openButton("big");
    await expectDisabledStatesExposed(page, bigLabels, "button");
  });
});

describe("unstyled variant", () => {
  test("[BT-S01] Every button is a typed native button named by its visible text", async ({
    page,
    openButton,
  }) => {
    await openButton("unstyled");
    await expectNativeButtonsNamedByText(page, demoLabels);
  });

  test("[BT-S03] Disabled and aria-disabled buttons are exposed as disabled", async ({
    page,
    openButton,
  }) => {
    await openButton("unstyled");
    await expectDisabledStatesExposed(page, demoLabels, "button");
  });
});

describe("icon variant", () => {
  test("[BT-S01] Every button is a typed native button named by its visible text", async ({
    page,
    openButton,
  }) => {
    await openButton("icon");
    await expectNativeButtonsNamedByText(page, demoLabels);
  });

  test("[BT-S03] Disabled and aria-disabled buttons are exposed as disabled", async ({
    page,
    openButton,
  }) => {
    await openButton("icon");
    await expectDisabledStatesExposed(page, demoLabels, "button");
  });

  test("[BT-S04] The icon is hidden and follows the label", async ({
    page,
    openButton,
  }) => {
    await openButton("icon");
    await expectIconHiddenAfterLabel(page);
  });
});

describe("links variant", () => {
  test("[BT-S02] Every link button is a link named by its visible text", async ({
    page,
    openButton,
  }) => {
    await openButton("links");
    await expectLinksNamedByText(page, linkLabels);
  });

  test("[BT-S03] Disabled and aria-disabled buttons are exposed as disabled", async ({
    page,
    openButton,
  }) => {
    await openButton("links");
    await expectDisabledStatesExposed(page, linkLabels, "link");
  });
});

describe("consumer links outline-inverse example", () => {
  test("[BT-S02] Every link button is a link named by its visible text", async ({
    page,
    openButton,
  }) => {
    await openButton("links-outline-inverse");
    await expectLinksNamedByText(page, linkLabels);
  });

  test("[BT-S03] Disabled and aria-disabled buttons are exposed as disabled", async ({
    page,
    openButton,
  }) => {
    await openButton("links-outline-inverse");
    await expectDisabledStatesExposed(page, linkLabels, "link");
  });
});

describe("consumer form example", () => {
  test("[BT-S01] Every button is a typed native button named by its visible text", async ({
    page,
    openButton,
  }) => {
    await openButton("form");
    await expectNativeButtonsNamedByText(page, demoLabels, "submit");
  });
});
