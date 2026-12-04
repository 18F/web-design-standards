import { describe } from "vitest";
import { test, expect } from "#components/usa-form/browser.mjs";
import { expectInputPurpose } from "#support/forms.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  city,
  fieldsOf,
  forms,
  multiple,
  multipleLinks,
  state,
  submitAddress,
  submitWithErrors,
  toggleButton,
  toggleState,
  valueProps,
  zip,
} from "#components/usa-form/form.mjs";

const snapshot = (page) => page.locator("#form-example").ariaSnapshot();

/**
 * The legend is shown and names exactly one group, which holds `fields`.
 */
async function expectLegendNamesGroup(page, { legend, fields }) {
  const group = page.getByRole("group", { name: legend, exact: true });
  expect(await group.count(), `Groups named "${legend}"`).toBe(1);
  expect(
    normalizeSpace(await group.locator("legend").first().innerText()),
  ).toBe(legend);
  expect(
    await group.evaluate(
      (element, ids) =>
        ids.filter((id) => element.contains(document.getElementById(id))),
      fields.map(({ id }) => id),
    ),
    `Fields inside the "${legend}" group`,
  ).toEqual(fields.map(({ id }) => id));
}

const expectAllGroups = async (page, variant) => {
  for (const group of forms[variant].groups)
    await expectLegendNamesGroup(page, group);
};

/** The field's accessible name is exactly its visible label. */
async function expectNamedByLabel(page, field) {
  const named = page.getByRole(field.role, { name: field.label, exact: true });
  expect(
    await named.count(),
    `Count of ${field.role} elements named exactly "${field.label}"`,
  ).toBe(1);
  expect(await named.evaluate((element) => element.id)).toBe(field.id);
  const label = page.locator(`label[for="${field.id}"]`);
  expect(await label.isVisible()).toBe(true);
  expect(normalizeSpace(await label.innerText())).toBe(field.label);
}

const expectAllNamedByLabel = async (page, variant) => {
  for (const field of fieldsOf(variant)) await expectNamedByLabel(page, field);
};

/**
 * Each field with a hint is described by exactly that hint, which is shown,
 * and fields without one carry no description.
 */
async function expectHintsDescribe(page, variant) {
  for (const field of fieldsOf(variant)) {
    const description = await page.locator(`#${field.id}`).evaluate((element) =>
      (element.getAttribute("aria-describedby") ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id))
        .map((hint) => ({
          text: hint?.textContent.replace(/\s+/g, " ").trim(),
          shown: Boolean(hint?.getClientRects().length),
        })),
    );
    expect(description, `Description of ${field.id}`).toEqual(
      field.hint ? [{ text: field.hint, shown: true }] : [],
    );
  }
}

/**
 * Every field whose label shows the required asterisk is required, by the
 * required attribute or aria-required.
 */
async function expectMarkedFieldsRequired(page) {
  const marked = await page
    .locator("#form-example label:has(.usa-hint--required)")
    .evaluateAll((labels) =>
      labels.map((label) => {
        const field = document.getElementById(label.htmlFor);
        return {
          id: label.htmlFor,
          required:
            field.required || field.getAttribute("aria-required") === "true",
        };
      }),
    );
  expect(marked.length, "Fields marked with an asterisk").toBeGreaterThan(0);
  const optional = marked.filter(({ required }) => !required);
  expect(
    optional.map(({ id }) => id),
    `Fields marked with an asterisk but not required: ${optional.map(({ id }) => id).join(", ")}`,
  ).toEqual([]);
}

/**
 * The show password control is a button named by its shown text, and its
 * aria-controls lists exactly the password fields, each masked to start.
 */
async function expectToggleControlsFields(page, variant) {
  const { toggle } = forms[variant];
  expect(
    await page.getByRole("button", { name: toggle.show, exact: true }).count(),
    `Buttons named "${toggle.show}"`,
  ).toBe(1);
  expect(
    await toggleButton(page).getAttribute("aria-controls"),
    "The fields the button controls",
  ).toBe(toggle.controls.map(({ id }) => id).join(" "));
  expect(await toggleState(page)).toEqual({
    text: toggle.show,
    pressed: null,
    types: toggle.controls.map(() => "password"),
  });
}

/**
 * Before any click and after each of three clicks, the show password button
 * is pressed exactly while the password is shown: aria-pressed is "true"
 * then, and "false" or absent while it is masked.
 */
async function expectPressedWhileShown(page) {
  for (let clicks = 0; clicks <= 3; clicks += 1) {
    if (clicks > 0) await toggleButton(page).click();
    const { pressed, types } = await toggleState(page);
    const shown = types.every((type) => type === "text");
    expect(
      shown || types.every((type) => type === "password"),
      "Every controlled field must share one state",
    ).toBe(true);
    expect(
      (pressed === "true") === shown,
      `The button must be pressed exactly while the password is shown: after ${clicks} clicks the password is ${shown ? "shown" : "masked"} and aria-pressed is ${pressed === null ? "absent" : `"${pressed}"`}`,
    ).toBe(true);
  }
}

/**
 * Corrects the show password button for the positive control: its own
 * listener stops the USWDS click handler and sets aria-pressed to "true"
 * while the password is shown.
 */
const correctToggle = (page) =>
  toggleButton(page).evaluate((button) =>
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      const fields = button
        .getAttribute("aria-controls")
        .split(/\s+/)
        .map((id) => document.getElementById(id));
      const show = fields[0].type === "password";
      for (const field of fields) field.type = show ? "text" : "password";
      button.textContent = button.dataset[show ? "hideText" : "showText"];
      button.setAttribute("aria-pressed", String(show));
    }),
  );

/** Each field of `variant` with a known purpose names it for autofill. */
async function expectInputPurposes(page, variant) {
  for (const field of fieldsOf(variant).filter(({ purpose }) => purpose))
    await expectInputPurpose(page, field, [field.purpose]);
}

/** Gives each field of `variant` its purpose, after `prefix`. */
const setPurposes = (page, variant, prefix = "") =>
  page.evaluate(
    (fields) => {
      for (const { id, purpose } of fields)
        document.getElementById(id).setAttribute("autocomplete", purpose);
    },
    fieldsOf(variant)
      .filter(({ purpose }) => purpose)
      .map(({ id, purpose }) => ({ id, purpose: `${prefix}${purpose}` })),
  );

/**
 * The English tagline and value propositions on the Spanish multiple sign-in
 * page sit in an element whose language is English.
 */
async function expectEnglishPartsMarked(page) {
  const parts = await page.locator("#form-example").evaluate(
    (root, texts) => {
      const normalize = (text) => text.replace(/\s+/g, " ").trim();
      return [...root.querySelectorAll("h2, p")]
        .filter((element) => texts.includes(normalize(element.textContent)))
        .map((element) => ({
          text: normalize(element.textContent),
          lang: element.closest("[lang]")?.getAttribute("lang") ?? "",
        }));
    },
    [valueProps.tagline, ...valueProps.items],
  );
  expect(parts, "English parts found").toHaveLength(
    1 + valueProps.items.length,
  );
  const unmarked = parts.filter(({ lang }) => !/^en\b/i.test(lang));
  expect(
    unmarked.map(({ text }) => text),
    `English text read in another language: ${unmarked.map(({ text, lang }) => `"${text}" as ${lang}`).join("; ")}`,
  ).toEqual([]);
}

/** The wide-screen English tagline and the value proposition list. */
const englishTagline = "#form-example h2.display-none";
const valuePropList = "#form-example .usa-graphic-list";

/** Marks the elements at `selector` as English. */
const markEnglish = (page, selector) =>
  page
    .locator(selector)
    .evaluateAll((elements) =>
      elements.forEach((element) => element.setAttribute("lang", "en")),
    );

/** No heading in the accessibility tree is without a name. */
async function expectHeadingsNamed(page, variant) {
  const tree = await snapshot(page);
  const unnamed = tree
    .split("\n")
    .filter((line) => /^\s*- heading \[level=\d\]/.test(line));
  expect(unnamed, `Headings without a name\n${tree}`).toEqual([]);
  expect(
    await page
      .getByRole("heading", { name: multiple[variant].title, exact: true })
      .count(),
  ).toBe(1);
}

/** The narrow-screen tagline heading of a multiple sign-in page. */
const narrowTagline = (page) => page.locator("#form-example h1").first();

/** The sign-in option links all have different names. */
async function expectDistinctOptionNames(page, variant) {
  const names = (
    await page.locator("#form-example main a").allInnerTexts()
  ).map(normalizeSpace);
  expect(names, "Links on the page").toHaveLength(
    multipleLinks(variant).length,
  );
  const repeated = names.filter((name, index) => names.indexOf(name) !== index);
  expect(
    repeated,
    `Sign-in options sharing a name: ${repeated.join(", ")}`,
  ).toEqual([]);
}

/** Renames the sign-in option link at `index` to `name`. */
const renameOption = (page, index, name) =>
  page
    .locator("#form-example main a")
    .nth(index)
    .evaluate((link, text) => {
      link.textContent = text;
    }, name);

/**
 * The fields an error message can belong to: the hidden select behind a combo
 * box and the internal input behind a date picker are left out.
 */
const ownFieldSelector =
  ':is(input, select, textarea):not([type="hidden"], [aria-hidden="true"])';

/**
 * Each shown error message has an id that its own field, the first field
 * after it, lists in aria-describedby. Failures name each message by the
 * label or legend before it.
 */
async function expectErrorsTiedToFields(page, count) {
  const messages = await page
    .locator("#form-example")
    .evaluate((root, selector) => {
      const labels = [...root.querySelectorAll("label, legend")];
      const fields = [...root.querySelectorAll(selector)];
      const follows = (earlier, later) =>
        earlier.compareDocumentPosition(later) &
        Node.DOCUMENT_POSITION_FOLLOWING;
      return [...root.querySelectorAll(".usa-error-message")]
        .filter((message) => message.getClientRects().length > 0)
        .map((message) => ({
          where: labels
            .filter((label) => follows(label, message))
            .at(-1)
            ?.textContent.replace(/\s+/g, " ")
            .trim(),
          tied:
            message.id !== "" &&
            (
              fields
                .find((field) => follows(message, field))
                ?.getAttribute("aria-describedby") ?? ""
            )
              .split(/\s+/)
              .includes(message.id),
        }));
    }, ownFieldSelector);
  expect(messages, "Shown error messages").toHaveLength(count);
  const untied = messages.filter(({ tied }) => !tied);
  expect(
    untied.map(({ where }) => where),
    `Error messages not tied to their own field: ${untied.map(({ where }) => where).join(", ")}`,
  ).toEqual([]);
}

/** The images on the page have empty alt text and are absent from the tree. */
async function expectImagesDecorative(page) {
  const alts = await page
    .locator("#form-example img")
    .evaluateAll((images) => images.map((image) => image.getAttribute("alt")));
  expect(alts, "Image alt text").toEqual(["", "", ""]);
  const tree = await snapshot(page);
  expect(
    tree.split("\n").filter((line) => /^\s*- img\b/.test(line)),
    `Images in the accessibility tree\n${tree}`,
  ).toEqual([]);
}

/** Every control in the accessibility tree is exposed as disabled. */
async function expectControlsDisabled(page) {
  const controls = (await snapshot(page))
    .split("\n")
    .filter((line) =>
      /^\s*- (textbox|combobox|checkbox|radio|button|slider|spinbutton|link)\b/.test(
        line,
      ),
    )
    .map((line) => line.trim());
  expect(controls.length, "Controls in the example").toBeGreaterThan(15);
  expect(
    controls.filter((line) => !line.includes("[disabled]")),
    "Controls not exposed as disabled",
  ).toEqual([]);
}

describe("mailing address variant", () => {
  test("[FM-S01] The legend names a group holding every address field", async ({
    page,
    openForm,
  }) => {
    await openForm("mailing-address");
    await expectAllGroups(page, "mailing-address");
  });

  test("[FM-S02] Each field is named exactly by its visible label", async ({
    page,
    openForm,
  }) => {
    await openForm("mailing-address");
    await expectAllNamedByLabel(page, "mailing-address");
  });

  /**
   * State shows the asterisk but has no required attribute.
   * Scenario: read each field whose label shows the asterisk, which the
   * instruction above the fields says marks a required field.
   * Expected: City and State are both required.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/templates/usa-address-form.twig
   */
  test(
    "[FM-S04] Each field marked with the required asterisk is required",
    { tags: ["FM-STATE-REQUIRED-MISSING"] },
    async ({ page, openForm }) => {
      await openForm("mailing-address");
      await expectMarkedFieldsRequired(page);
    },
  );

  /**
   * The template sets no autocomplete.
   * Scenario: read the autocomplete attribute of the street, city, state
   * and ZIP code fields.
   * Expected: they name address-line1, address-line2, address-level2,
   * address-level1 and postal-code.
   * Source: https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#autofill-field
   */
  test(
    "[FM-S07] Each address field names its purpose for autofill",
    { tags: ["FM-PURPOSE-MISSING"] },
    async ({ page, openForm }) => {
      await openForm("mailing-address");
      await expectInputPurposes(page, "mailing-address");
    },
  );
});

describe("name variant", () => {
  test("[FM-S01] Each legend names a group holding its name fields", async ({
    page,
    openForm,
  }) => {
    await openForm("name");
    await expectAllGroups(page, "name");
  });

  test("[FM-S02] Each field is named exactly by its visible label", async ({
    page,
    openForm,
  }) => {
    await openForm("name");
    await expectAllNamedByLabel(page, "name");
  });

  test("[FM-S03] Each field with an example hint is described by that hint", async ({
    page,
    openForm,
  }) => {
    await openForm("name");
    await expectHintsDescribe(page, "name");
  });

  /**
   * The template sets no autocomplete.
   * Scenario: read the autocomplete attribute of the given, middle, family
   * and full name fields.
   * Expected: they name given-name, additional-name, family-name and name.
   * Source: https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#autofill-field
   */
  test(
    "[FM-S07] Each name field names its purpose for autofill",
    { tags: ["FM-PURPOSE-MISSING"] },
    async ({ page, openForm }) => {
      await openForm("name");
      await expectInputPurposes(page, "name");
    },
  );
});

describe("reset password variant", () => {
  /**
   * The "Reset password" legend sits outside any fieldset, so it names
   * nothing.
   * Scenario: look up the groups named "Reset password" and "Please enter
   * your new password".
   * Expected: each names one group holding both password fields.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/templates/usa-password-reset-form.twig
   */
  test(
    "[FM-S01] Each legend names a group holding the new password fields",
    { tags: ["FM-RESET-LEGEND-UNGROUPED"] },
    async ({ page, openForm }) => {
      await openForm("reset-password");
      await expectAllGroups(page, "reset-password");
    },
  );

  test("[FM-S02] Each field is named exactly by its visible label", async ({
    page,
    openForm,
  }) => {
    await openForm("reset-password");
    await expectAllNamedByLabel(page, "reset-password");
  });

  test("[FM-S05] The show password button controls both password fields", async ({
    page,
    openForm,
  }) => {
    await openForm("reset-password");
    await expectToggleControlsFields(page, "reset-password");
  });

  /**
   * The template sets no autocomplete.
   * Scenario: read the autocomplete attribute of the new and confirm
   * password fields.
   * Expected: both name new-password, so password managers offer a new
   * password.
   * Source: https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#autofill-field
   */
  test(
    "[FM-S07] Each password field names its purpose for autofill",
    { tags: ["FM-PURPOSE-MISSING"] },
    async ({ page, openForm }) => {
      await openForm("reset-password");
      await expectInputPurposes(page, "reset-password");
    },
  );
});

describe("sign in variant", () => {
  test("[FM-S01] The legend names a group holding the email and password fields", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in");
    await expectAllGroups(page, "sign-in");
  });

  test("[FM-S02] Each field is named exactly by its visible label", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in");
    await expectAllNamedByLabel(page, "sign-in");
  });

  test("[FM-S05] The show password button controls the password field", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in");
    await expectToggleControlsFields(page, "sign-in");
  });

  /**
   * The first click shows the password and sets aria-pressed to "false",
   * and the second masks it and sets "true".
   * Scenario: click the show password button three times, reading its
   * aria-pressed and the password field's type before and after each click.
   * Expected: the button is pressed exactly while the password is shown.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/uswds-core/src/js/utils/toggle-form-input.js
   */
  test(
    "[FM-S06] The show password button is pressed exactly while the password is shown",
    { tags: ["FM-PASSWORD-PRESSED-INVERTED"] },
    async ({ page, openForm }) => {
      await openForm("sign-in");
      await expectPressedWhileShown(page);
    },
  );

  /**
   * The template sets no autocomplete.
   * Scenario: read the autocomplete attribute of the email and password
   * fields.
   * Expected: they name email and current-password, so password managers
   * can fill them.
   * Source: https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#autofill-field
   */
  test(
    "[FM-S07] The email and password fields name their purpose for autofill",
    { tags: ["FM-PURPOSE-MISSING"] },
    async ({ page, openForm }) => {
      await openForm("sign-in");
      await expectInputPurposes(page, "sign-in");
    },
  );
});

describe("spanish sign in variant", () => {
  test("[FM-S01] The legend names a group holding the email and password fields", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-spanish");
    await expectAllGroups(page, "sign-in-spanish");
  });

  test("[FM-S02] Each field is named exactly by its visible label", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-spanish");
    await expectAllNamedByLabel(page, "sign-in-spanish");
  });

  test("[FM-S05] The show password button controls the password field", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-spanish");
    await expectToggleControlsFields(page, "sign-in-spanish");
  });
});

describe("multiple sign in variant", () => {
  test("[FM-S09] Every heading has a name at 320px", async ({
    page,
    openForm,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openForm("sign-in-multiple");
    await expectHeadingsNamed(page, "sign-in-multiple");
  });

  test("[FM-S10] Each sign-in option has its own name", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-multiple");
    await expectDistinctOptionNames(page, "sign-in-multiple");
  });

  test("[FM-S12] The value proposition images are decorative and hidden", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-multiple");
    await expectImagesDecorative(page);
  });
});

describe("spanish multiple sign in variant", () => {
  /**
   * No element marks the English parts, so they take the page's Spanish.
   * Scenario: on the lang="es" page, find the elements holding the English
   * tagline and the three English value propositions and read the language
   * each inherits.
   * Expected: each is in English.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/templates/usa-sign-in/includes/_value-props.twig
   */
  test(
    "[FM-S08] The English tagline and value propositions are marked as English",
    { tags: ["FM-VALUE-PROPS-LANGUAGE"] },
    async ({ page, openForm }) => {
      await openForm("sign-in-multiple-spanish");
      await expectEnglishPartsMarked(page);
    },
  );

  /**
   * The narrow-screen tagline heading is shown with the empty tagline the
   * Spanish data leaves out.
   * Scenario: at 320px wide, read the accessibility tree of the Spanish
   * multiple sign-in page.
   * Expected: every heading has a name.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/templates/usa-sign-in/includes/_usa-sign-in-multiple-inner.twig
   */
  test(
    "[FM-S09] Every heading has a name at 320px",
    { tags: ["FM-SPANISH-TAGLINE-EMPTY"] },
    async ({ page, openForm }) => {
      await page.setViewportSize(narrowViewport);
      await openForm("sign-in-multiple-spanish");
      await expectHeadingsNamed(page, "sign-in-multiple-spanish");
    },
  );

  /**
   * The second and third options both read "Ingrese con <Legacy system 1>".
   * Scenario: read the names of the links on the Spanish multiple sign-in
   * page.
   * Expected: the three sign-in options have different names.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/templates/usa-sign-in/usa-sign-in--multiple/usa-sign-in--multiple~lang-es.json
   */
  test(
    "[FM-S10] Each sign-in option has its own name",
    { tags: ["FM-SPANISH-OPTION-DUPLICATE"] },
    async ({ page, openForm }) => {
      await openForm("sign-in-multiple-spanish");
      await expectDistinctOptionNames(page, "sign-in-multiple-spanish");
    },
  );

  test("[FM-S12] The value proposition images are decorative and hidden", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in-multiple-spanish");
    await expectImagesDecorative(page);
  });
});

describe("disabled variant", () => {
  test("[FM-S13] Every control in the collection is exposed as disabled", async ({
    page,
    openForm,
  }) => {
    await openForm("disabled");
    await expectControlsDisabled(page);
  });
});

describe("error variant", () => {
  /**
   * Only the memorable date message has an id and a field that lists it.
   * Scenario: find each shown error message in the error collection and
   * read whether its own field's aria-describedby lists its id.
   * Expected: all 14 messages are tied to their own fields.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-form/src/test/test-pattern/test-usa-form.twig
   */
  test(
    "[FM-S11] Each error message is tied to its field",
    { tags: ["FM-ERROR-RELATION-MISSING"] },
    async ({ page, openForm }) => {
      await openForm("error");
      await expectErrorsTiedToFields(page, 14);
    },
  );
});

describe("consumer validation example", () => {
  test("[FM-S11] Each error message is tied to its field", async ({
    page,
    openForm,
  }) => {
    await openForm("validation");
    await submitWithErrors(page);
    await expectErrorsTiedToFields(page, 3);
  });

  test("[FM-S02] Each field is named exactly by its visible label after errors are shown", async ({
    page,
    openForm,
  }) => {
    await openForm("validation");
    await submitAddress(page);
    for (const field of [city, state]) await expectNamedByLabel(page, field);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the mailing address legend is replaced by a div with the same
   * text, so the fieldset has no name.
   * Expected: the group check finds no group named "Mailing address".
   */
  test(
    "[FM-S01] A fieldset without a legend fails the group check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("mailing-address");
      await page.locator(".usa-legend").evaluate((element) => {
        const div = document.createElement("div");
        div.className = element.className;
        div.textContent = element.textContent;
        element.replaceWith(div);
      });
      await expect(expectAllGroups(page, "mailing-address")).rejects.toThrow(
        'Groups named "Mailing address"',
      );
    },
  );

  /**
   * Scenario: the ZIP code field gets aria-label="Postal code".
   * Expected: the name check finds no textbox named exactly "ZIP code".
   */
  test(
    "[FM-S02] A field named other than its label fails the name check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("mailing-address");
      await page
        .locator(`#${zip.id}`)
        .evaluate((element) =>
          element.setAttribute("aria-label", "Postal code"),
        );
      await expect(
        expectAllNamedByLabel(page, "mailing-address"),
      ).rejects.toThrow('Count of textbox elements named exactly "ZIP code"');
    },
  );

  /**
   * Scenario: the given name field loses aria-describedby.
   * Expected: the description check finds no hint for the given name.
   */
  test(
    "[FM-S03] A field without aria-describedby fails the description check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("name");
      await page
        .locator("#given-name")
        .evaluate((element) => element.removeAttribute("aria-describedby"));
      await expect(expectHintsDescribe(page, "name")).rejects.toThrow(
        "Description of given-name",
      );
    },
  );

  /**
   * Scenario: the City field loses its required attribute and State gets
   * one, so City shows the asterisk but is optional.
   * Expected: the required check rejects City.
   */
  test(
    "[FM-S04] An asterisk on an optional field fails the required check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("mailing-address");
      await page.evaluate(() => {
        document.getElementById("city").required = false;
        document.getElementById("state").required = true;
      });
      await expect(expectMarkedFieldsRequired(page)).rejects.toThrow(
        "Fields marked with an asterisk but not required: city",
      );
    },
  );

  /**
   * Scenario: the show password button's aria-controls names only the new
   * password field.
   * Expected: the controls check rejects the missing confirm field.
   */
  test(
    "[FM-S05] A button that controls one of two password fields fails the controls check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("reset-password");
      await toggleButton(page).evaluate((button) =>
        button.setAttribute("aria-controls", "password-reset"),
      );
      await expect(
        expectToggleControlsFields(page, "reset-password"),
      ).rejects.toThrow("The fields the button controls");
    },
  );

  /**
   * Scenario: the show password button starts with aria-pressed="true"
   * while the password is masked.
   * Expected: the pressed check rejects the state before any click.
   */
  test(
    "[FM-S06] A button pressed while the password is masked fails the pressed check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("sign-in");
      await correctToggle(page);
      await toggleButton(page).evaluate((button) =>
        button.setAttribute("aria-pressed", "true"),
      );
      await expect(expectPressedWhileShown(page)).rejects.toThrow(
        'after 0 clicks the password is masked and aria-pressed is "true"',
      );
    },
  );

  /**
   * Scenario: the address fields get their purposes, then the ZIP code
   * field gets autocomplete="off".
   * Expected: the input purpose check rejects a ZIP code whose purpose is
   * off.
   */
  test(
    "[FM-S07] A ZIP code with autocomplete off fails the input purpose check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("mailing-address");
      await setPurposes(page, "mailing-address");
      await page
        .locator(`#${zip.id}`)
        .evaluate((element) => element.setAttribute("autocomplete", "off"));
      await expect(
        expectInputPurposes(page, "mailing-address"),
      ).rejects.toThrow('zip must name its purpose as postal-code, not "off"');
    },
  );

  /**
   * Scenario: on the Spanish multiple sign-in page, only the tagline
   * heading is marked lang="en".
   * Expected: the language check rejects the value propositions, which
   * still read as Spanish.
   */
  test(
    "[FM-S08] A page with its value propositions left in Spanish fails the language check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("sign-in-multiple-spanish");
      await markEnglish(page, englishTagline);
      await expect(expectEnglishPartsMarked(page)).rejects.toThrow(
        '"Value proposition 1: Vivamus nec velit sed leo scelerisque laoreet vestibulum." as es',
      );
    },
  );

  /**
   * Scenario: at 320px wide, the English page's narrow-screen tagline is
   * emptied.
   * Expected: the heading check finds a heading without a name.
   */
  test(
    "[FM-S09] An empty tagline heading fails the heading name check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await page.setViewportSize(narrowViewport);
      await openForm("sign-in-multiple");
      await narrowTagline(page).evaluate((heading) => {
        heading.textContent = "";
      });
      await expect(
        expectHeadingsNamed(page, "sign-in-multiple"),
      ).rejects.toThrow("Headings without a name");
    },
  );

  /**
   * Scenario: the English page's third sign-in option is renamed to match
   * the second.
   * Expected: the option name check rejects the repeated name.
   */
  test(
    "[FM-S10] A page with two same-named options fails the option name check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("sign-in-multiple");
      await renameOption(page, 2, "Sign in with <Legacy system 1>");
      await expect(
        expectDistinctOptionNames(page, "sign-in-multiple"),
      ).rejects.toThrow(
        "Sign-in options sharing a name: Sign in with <Legacy system 1>",
      );
    },
  );

  /**
   * Scenario: the consumer form shows its errors, then the City field loses
   * aria-describedby.
   * Expected: the error relation check rejects the City message.
   */
  test(
    "[FM-S11] An error message no field refers to fails the error relation check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("validation");
      await submitWithErrors(page);
      await page
        .locator(`#${city.id}`)
        .evaluate((element) => element.removeAttribute("aria-describedby"));
      await expect(expectErrorsTiedToFields(page, 3)).rejects.toThrow(
        "Error messages not tied to their own field: City *",
      );
    },
  );

  /**
   * Scenario: the consumer form shows its errors, then the City message's id
   * moves from City's aria-describedby to State's.
   * Expected: the error relation check rejects the City message, which a
   * field still lists but not its own.
   */
  test(
    "[FM-S11] An error message tied to the wrong field fails the error relation check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("validation");
      await submitWithErrors(page);
      await page.evaluate(
        ({ from, to }) => {
          const message = `${from}-error`;
          document.getElementById(from).removeAttribute("aria-describedby");
          const field = document.getElementById(to);
          field.setAttribute(
            "aria-describedby",
            `${field.getAttribute("aria-describedby")} ${message}`,
          );
        },
        { from: city.id, to: state.id },
      );
      await expect(expectErrorsTiedToFields(page, 3)).rejects.toThrow(
        "Error messages not tied to their own field: City *",
      );
    },
  );

  /**
   * Scenario: the first value proposition image gets alt="Circle".
   * Expected: the decorative image check rejects the named image.
   */
  test(
    "[FM-S12] A named decorative image fails the decorative image check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("sign-in-multiple");
      await page
        .locator("#form-example img")
        .first()
        .evaluate((image) => image.setAttribute("alt", "Circle"));
      await expect(expectImagesDecorative(page)).rejects.toThrow(
        "Image alt text",
      );
    },
  );

  /**
   * Scenario: the disabled collection's text input is enabled again.
   * Expected: the disabled check rejects the text input.
   */
  test(
    "[FM-S13] An enabled field in the disabled collection fails the disabled check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("disabled");
      await page
        .locator("#input-type-text")
        .evaluate((element) => element.removeAttribute("disabled"));
      await expect(expectControlsDisabled(page)).rejects.toThrow(
        "Controls not exposed as disabled",
      );
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: the reset password form's title legend and the rest of the
   * form are wrapped in a fieldset, so the legend comes first in it.
   * Expected: the group check accepts both legends, so its rejection of the
   * shipped form comes from the legend's place alone.
   */
  test(
    "[FM-S01] A reset password form with its legend in a fieldset passes the group check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("reset-password");
      await page.locator("#form-example form").evaluate((form) => {
        const fieldset = document.createElement("fieldset");
        fieldset.className = "usa-fieldset";
        fieldset.append(...form.childNodes);
        form.append(fieldset);
      });
      await expectAllGroups(page, "reset-password");
    },
  );

  /**
   * Scenario: the State select gets the required attribute City already
   * has.
   * Expected: the required check accepts the address form, so its rejection
   * of the shipped State is not a measuring fault.
   */
  test(
    "[FM-S04] An address form with State required passes the required check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("mailing-address");
      await page.locator(`#${state.id}`).evaluate((select) => {
        select.required = true;
      });
      await expectMarkedFieldsRequired(page);
    },
  );

  /**
   * Scenario: the show password button's click handler is replaced with one
   * that sets aria-pressed to "true" while the password is shown.
   * Expected: the pressed check accepts it, so its rejection of the shipped
   * button comes from the inverted state alone.
   */
  test(
    "[FM-S06] A button pressed only while the password is shown passes the pressed check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("sign-in");
      await correctToggle(page);
      await expectPressedWhileShown(page);
    },
  );

  /**
   * Scenario: the address fields get autocomplete values that start with a
   * section token, such as "section-mailing postal-code".
   * Expected: the input purpose check accepts them, so its rejection of the
   * shipped fields is not a parsing fault.
   */
  test(
    "[FM-S07] An address form with sectioned purposes passes the input purpose check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("mailing-address");
      await setPurposes(page, "mailing-address", "section-mailing ");
      await expectInputPurposes(page, "mailing-address");
    },
  );

  /**
   * Scenario: on the Spanish multiple sign-in page, the English tagline and
   * the value proposition list are marked lang="en".
   * Expected: the language check accepts the page.
   */
  test(
    "[FM-S08] A page with its English parts marked passes the language check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("sign-in-multiple-spanish");
      await markEnglish(page, `${englishTagline}, ${valuePropList}`);
      await expectEnglishPartsMarked(page);
    },
  );

  /**
   * Scenario: at 320px wide, the Spanish page's narrow-screen tagline gets
   * Spanish text.
   * Expected: the heading check accepts the page, so its rejection of the
   * shipped page comes from the empty tagline alone.
   */
  test(
    "[FM-S09] A Spanish page with a tagline passes the heading name check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await page.setViewportSize(narrowViewport);
      await openForm("sign-in-multiple-spanish");
      await narrowTagline(page).evaluate((heading) => {
        heading.textContent = "Una cuenta para todos sus trámites";
      });
      await expectHeadingsNamed(page, "sign-in-multiple-spanish");
    },
  );

  /**
   * Scenario: the Spanish page's third sign-in option is renamed "Ingrese
   * con <Legacy system 2>", as the English page names it.
   * Expected: the option name check accepts the page.
   */
  test(
    "[FM-S10] A Spanish page with distinct option names passes the option name check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("sign-in-multiple-spanish");
      await renameOption(page, 2, "Ingrese con <Legacy system 2>");
      await expectDistinctOptionNames(page, "sign-in-multiple-spanish");
    },
  );

  /**
   * Scenario: each error message in the error collection gets an id, and
   * its own field, the first shown field after it, lists that id in
   * aria-describedby.
   * Expected: the error relation check accepts the collection.
   */
  test(
    "[FM-S11] An error collection with each message tied to its field passes the error relation check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("error");
      await page.locator("#form-example").evaluate((root, selector) => {
        const fields = [...root.querySelectorAll(selector)];
        root
          .querySelectorAll(".usa-error-message")
          .forEach((message, index) => {
            if (!message.id) message.id = `probe-error-${index}`;
            const field = fields.find(
              (candidate) =>
                message.compareDocumentPosition(candidate) &
                Node.DOCUMENT_POSITION_FOLLOWING,
            );
            const ids = (field.getAttribute("aria-describedby") ?? "")
              .split(/\s+/)
              .filter(Boolean);
            if (!ids.includes(message.id))
              field.setAttribute(
                "aria-describedby",
                [...ids, message.id].join(" "),
              );
          });
      }, ownFieldSelector);
      await expectErrorsTiedToFields(page, 14);
    },
  );
});
