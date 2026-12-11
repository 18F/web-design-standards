import { expect } from "vitest";
import { normalizeSpace } from "#support/text.mjs";

export const before = "before-form";
export const after = "after-form";

/**
 * A field: its id, its exact visible label, which is also its accessible
 * name, and its ARIA role. `hint` is the text of the element aria-describedby
 * names. `required` marks a field whose label shows the asterisk or that the
 * template makes required, `purpose` the autofill field name for what it asks
 * for, and `keys` a sample entry typed into it.
 */
const street = {
  id: "mailing-address-1",
  label: "Street address",
  role: "textbox",
  purpose: "address-line1",
  keys: "1600 Pennsylvania Ave NW",
};
const streetLine2 = {
  id: "mailing-address-2",
  label: "Street address line 2",
  role: "textbox",
  purpose: "address-line2",
  keys: "Suite 200",
};
export const city = {
  id: "city",
  label: "City *",
  role: "textbox",
  purpose: "address-level2",
  required: true,
  keys: "Washington",
};
export const state = {
  id: "state",
  label: "State, territory, or military post *",
  role: "combobox",
  purpose: "address-level1",
  required: true,
  keys: "DC",
};
export const zip = {
  id: "zip",
  label: "ZIP code",
  role: "textbox",
  purpose: "postal-code",
  keys: "20500",
};
const urbanization = {
  id: "urbanization",
  label: "Urbanization (Puerto Rico only)",
  role: "textbox",
  keys: "Urb Las Gladiolas",
};
export const addressFields = [
  street,
  streetLine2,
  city,
  state,
  zip,
  urbanization,
];

const givenName = {
  id: "given-name",
  label: "First or given name",
  role: "textbox",
  hint: "For example, Jose, Darren, or Mai",
  purpose: "given-name",
  keys: "Mai",
};
const middleName = {
  id: "middle-name",
  label: "Middle name",
  role: "textbox",
  purpose: "additional-name",
  keys: "Lin",
};
const familyName = {
  id: "family-name",
  label: "Last or family name",
  role: "textbox",
  hint: "For example, Martinez Gonzalez, Gu, or Smith",
  purpose: "family-name",
  keys: "Gu",
};
const fullName = {
  id: "full-name",
  label: "Full name",
  role: "textbox",
  hint: "For example, Prof. Madeline Martinez Hernandez",
  purpose: "name",
  keys: "Mai Lin Gu",
};
const preferredName = {
  id: "preferred-name",
  label: "I prefer to be addressed as",
  role: "textbox",
  hint: "For example, Dr. Gu, Mrs. Schmidt, Alix Martinez",
  keys: "Dr. Gu",
};

const newPassword = {
  id: "password-reset",
  label: "New password",
  role: "textbox",
  purpose: "new-password",
  keys: "correct horse battery",
};
const confirmPassword = {
  id: "confirmPassword",
  label: "Confirm password",
  role: "textbox",
  purpose: "new-password",
  keys: "correct horse battery",
};

const email = (label) => ({
  id: "email",
  label,
  role: "textbox",
  required: true,
  purpose: "email",
  keys: "mai@example.gov",
});
const password = (label) => ({
  id: "password-sign-in",
  label,
  role: "textbox",
  required: true,
  purpose: "current-password",
  keys: "correct horse battery",
});

/**
 * Each single form story: its groups, each a legend and the fields it must
 * hold, in DOM order; any instruction paragraph; its show password `toggle`
 * with the button's shown and hidden text, its title and the fields it
 * controls; its submit button's text and its link's text.
 */
export const forms = {
  "mailing-address": {
    groups: [{ legend: "Mailing address", fields: addressFields }],
    instruction: "Required fields are marked with an asterisk (*).",
  },
  name: {
    groups: [
      { legend: "Name", fields: [givenName, middleName, familyName] },
      { legend: "Full Name", fields: [fullName] },
      { legend: "Preferred name", fields: [preferredName] },
    ],
  },
  "reset-password": {
    groups: [
      { legend: "Reset password", fields: [newPassword, confirmPassword] },
      {
        legend: "Please enter your new password",
        fields: [newPassword, confirmPassword],
      },
    ],
    alert: {
      heading: "Password information",
      text: "Length requirements Character constraints, if any",
    },
    toggle: {
      show: "Show my typing",
      hide: "Hide my typing",
      title: "toggle password",
      controls: [newPassword, confirmPassword],
    },
    submit: "Reset password",
  },
  "sign-in": {
    groups: [
      {
        legend: "Access your account",
        fields: [email("Email address"), password("Password")],
      },
    ],
    toggle: {
      show: "Show password",
      hide: "Hide password",
      title: "Toggle password",
      controls: [password("Password")],
    },
    submit: "Sign in",
    link: { text: "Forgot password?", title: "Forgot password" },
  },
  "sign-in-spanish": {
    groups: [
      {
        legend: "Acceda a su cuenta",
        fields: [email("Su email"), password("Contraseña")],
      },
    ],
    toggle: {
      show: "Muestre la contraseña",
      hide: "Esconda la contraseña",
      title: "Muestre la contraseña",
      controls: [password("Contraseña")],
    },
    submit: "Ingrese",
    link: {
      text: "¿No recuerda su contraseña?",
      title: "¿No recuerda su contraseña?",
    },
  },
};

/** Every field of `variant` once, in DOM order. */
export const fieldsOf = (variant) => [
  ...new Map(
    forms[variant].groups.flatMap(({ fields }) =>
      fields.map((field) => [field.id, field]),
    ),
  ).values(),
];

/**
 * The multiple sign-in stories: the narrow-screen tagline, the title, the
 * sign-in options, the create account call to action and the federal
 * employee section. The value propositions are the same English text on
 * both pages.
 */
export const multiple = {
  "sign-in-multiple": {
    tagline: "<A tagline that explains the benefit of creating an account.>",
    title: "Sign in to your account",
    description:
      "You can access your account by signing in with one of the options below.",
    options: [
      "Sign in with Login.gov",
      "Sign in with <Legacy system 1>",
      "Sign in with <Legacy system 2>",
    ],
    createDescription: "If you don’t have an account already, sign up here:",
    create: "Create Login.gov account",
    federal: "Are you a federal employee?",
    federalDescription:
      "If you are a federal employee or <other secondary user>, please use <secondary Single Sign On (SSO)>.",
    sso: "Launch secondary SSO",
  },
  "sign-in-multiple-spanish": {
    tagline: "",
    title: "Ingrese a su cuenta",
    description:
      "Usted puede acceder a su cuenta con una de las opciones siguientes.",
    options: [
      "Ingrese con Login.gov",
      "Ingrese con <Legacy system 1>",
      "Ingrese con <Legacy system 1>",
    ],
    createDescription: "Si todavía no tiene una cuenta, regístrese aquí:",
    create: "Cree una cuenta en Login.gov",
    federal: "¿Es usted un empleado federal?",
    federalDescription:
      "Si es un empleado federal <u otro tipo de usuario secundario>, por favor use <Single Sign On (SSO) secundario>.",
    sso: "Inicie SSO secundario",
  },
};

/** The English value proposition text both multiple pages share. */
export const valueProps = {
  tagline: "<A tagline that explains the benefit of creating an account.>",
  items: [
    "Value proposition 1: Vivamus nec velit sed leo scelerisque laoreet vestibulum.",
    "Value proposition 1: Vivamus nec velit sed leo scelerisque laoreet vestibulum.",
    "Value proposition 3: Vivamus nec velit sed leo scelerisque laoreet vestibulum.",
  ],
};

/** The links of a multiple sign-in page, in DOM order. */
export const multipleLinks = (variant) => {
  const { options, create, sso } = multiple[variant];
  return [...options, create, sso];
};

export const toggleButton = (page) => page.locator(".usa-show-password");
export const submitButton = (page) =>
  page.locator('#form-example [type="submit"]');

/**
 * A Tab stop as tests name it: the element's id, or for a control without
 * one its role and text, such as `button "Show password"`.
 */
export const stop = {
  button: (text) => `button "${text}"`,
  link: (text) => `link "${text}"`,
};

/**
 * Whether the page has focus, and the focused element named as `stop` names
 * it. Serialized into the browser: no references outside the function.
 */
export const focusedStopState = () => {
  const documentFocused = document.hasFocus();
  const element = document.activeElement;
  if (!element || element === document.body)
    return { documentFocused, stop: "the page body" };
  if (element.id) return { documentFocused, stop: element.id };
  const text = (element.matches("input") ? element.value : element.innerText)
    .replace(/\s+/g, " ")
    .trim();
  return {
    documentFocused,
    stop: `${element.matches("a") ? "link" : "button"} "${text}"`,
  };
};

/** The focused element named as `stop` names it. */
export const focusedStop = async (page) =>
  (await page.evaluate(focusedStopState)).stop;

/**
 * Presses `key` once per stop and expects focus on each in turn, named as
 * `stop` names it.
 */
export async function expectStopSequence(page, key, stops) {
  for (const [index, expected] of stops.entries()) {
    await page.keyboard.press(key);
    expect(await focusedStop(page), `${key} press ${index + 1}`).toBe(expected);
  }
}

/**
 * The Tab stops of a single form story from the sentinel before it to the
 * one after: its fields, its show password button, its submit button and
 * its link.
 */
export function stopsOf(variant) {
  const { toggle, submit, link } = forms[variant];
  const controls = forms[variant].toggle
    ? toggle.controls.map(({ id }) => id)
    : [];
  const fields = fieldsOf(variant).map(({ id }) => id);
  // The toggle follows the last field it controls.
  const last = fields.indexOf(controls.at(-1));
  return [
    ...fields.slice(0, last + 1),
    ...(toggle ? [stop.button(toggle.show)] : []),
    ...fields.slice(last + 1),
    ...(submit ? [stop.button(submit)] : []),
    ...(link ? [stop.link(link.text)] : []),
  ];
}

/**
 * The show password button's text and aria-pressed, and the type of each
 * field it controls.
 */
export const toggleState = (page) =>
  toggleButton(page).evaluate((button) => ({
    text: button.textContent.trim(),
    pressed: button.getAttribute("aria-pressed"),
    types: button
      .getAttribute("aria-controls")
      .split(/\s+/)
      .map((id) => document.getElementById(id).type),
  }));

/** The text of the element at `selector`, with whitespace collapsed. */
export const textOf = async (page, selector) =>
  normalizeSpace(await page.locator(selector).first().textContent());

/**
 * Fills each field of `fields` with its sample entry, choosing an option for
 * a select.
 */
export async function fillFields(page, fields) {
  for (const field of fields) {
    const element = page.locator(`#${field.id}`);
    if (field.role === "combobox") await element.selectOption(field.keys);
    else await element.fill(field.keys);
  }
}

/** Submits the consumer address form with its Continue button. */
export const submitAddress = (page) =>
  page.locator('#address-form [type="submit"]').click();

/**
 * The ids of the fields the error collection styles as in error, directly or
 * through their input group, in DOM order.
 */
export const errorStoryFields = [
  "with-hint-input",
  "check-historical-washington",
  "fruit",
  "appointment-date",
  "ssn",
  "example-input-prefix",
  "example-input-suffix",
  "date-of-birth-month",
  "date-of-birth-day",
  "date-of-birth-year",
  "options",
  "input-type-text",
];

/** Fills ZIP code with "2050" and submits the empty consumer address form. */
export async function submitWithErrors(page) {
  await page.locator(`#${zip.id}`).fill("2050");
  await submitAddress(page);
}
