import { expect } from "vitest";
import { recordsOf } from "#support/activation.mjs";
import { expectTabThroughLinks, focusedIndex } from "#support/focus.mjs";
import { fontsSettled } from "#support/isolation.mjs";

/**
 * Every link an example shows, in document order: the alert's own link and,
 * on the Test page, the issue link in the paragraph above the alert.
 */
export const exampleLinks = "#alert-example a";
/** The links inside alerts. */
export const alertLinks = ".usa-alert a";
/** Each alert's heading, text and list: the text an alert shows. */
export const alertText =
  ".usa-alert__heading, .usa-alert__text, .usa-alert__body > .usa-list";

/** The link every story places in its text. */
export const storyLink = "consectetur adipiscing";

/**
 * Each variant as its story data renders it: the type its modifier names,
 * its heading, its role, whether it draws a type icon, whether it holds a
 * list, and every link of the example in document order. The alert's own
 * link is always the last.
 */
export const alerts = {
  default: { links: [storyLink] },
  emergency: {
    type: "emergency",
    title: "Emergency status",
    role: "alert",
    icon: true,
    links: [storyLink],
  },
  error: {
    type: "error",
    title: "Error status",
    role: "alert",
    icon: true,
    links: [storyLink],
  },
  info: {
    type: "info",
    title: "Informative status",
    icon: true,
    links: [storyLink],
  },
  "no-header": { type: "info", icon: true, links: [storyLink] },
  "no-icon": { type: "info", links: [storyLink] },
  slim: { type: "info", icon: true, links: [storyLink] },
  success: {
    type: "success",
    title: "Success status",
    icon: true,
    links: [storyLink],
  },
  warning: {
    type: "warning",
    title: "Warning status",
    icon: true,
    links: [storyLink],
  },
  test: { list: true, links: ["#3569", storyLink] },
};

/** The number of elements `alertText` matches in `variant`. */
export const textCount = (variant) =>
  (alerts[variant].title ? 1 : 0) + 1 + (alerts[variant].list ? 1 : 0);

/** The story text, with its link, as Playwright's ARIA snapshot shows it. */
const storyParagraph = [
  "- paragraph:",
  "  - text: Lorem ipsum dolor sit amet,",
  `  - link "${storyLink}":`,
  "    - /url: javascript:void(0);",
  "  - text: elit, sed do eiusmod.",
];

/**
 * The Test page: the issue paragraph, then the alert's text and its list
 * nested three levels deep.
 */
const grandchildren = [
  "      - list:",
  "        - listitem: Grandchild list item 1",
  "        - listitem: Grandchild list item 2",
  "        - listitem: Grandchild list item 3",
];
const testTree = [
  "- paragraph:",
  "  - text: Issue",
  '  - link "#3569":',
  "    - /url: https://github.com/uswds/uswds/issues/3569",
  ...storyParagraph,
  "- list:",
  "  - listitem: Parent List item 1",
  "  - listitem:",
  "    - text: Parent list item 2",
  "    - list:",
  "      - listitem: Child list item 1",
  "      - listitem:",
  "        - text: Child list item 2",
  ...grandchildren.map((line) => `  ${line}`),
  "      - listitem:",
  "        - text: Child list item 3",
  ...grandchildren.map((line) => `  ${line}`),
  "  - listitem: Parent list item 4",
];

/**
 * The accessibility tree each variant's data implies: the heading, when the
 * story has a title, at level 4 before the text, and both inside an alert
 * when the story gives the alert role. Alerts without a role add nothing to
 * the tree.
 */
export function expectedTree(variant) {
  if (variant === "test") return testTree.join("\n");
  const { title, role } = alerts[variant];
  const content = [
    ...(title ? [`- heading "${title}" [level=4]`] : []),
    ...storyParagraph,
  ];
  return (
    role ? [`- ${role}:`, ...content.map((line) => `  ${line}`)] : content
  ).join("\n");
}

/** The link labels the alerts' links recorded as activated, in order. */
export const clicks = recordsOf("alertClicks");

/**
 * The position of the focused element among the example's links, or -1 when
 * focus is elsewhere.
 */
export const focusedLinkIndex = (page) => focusedIndex(page, exampleLinks);

/**
 * Tabs from the sentinel before the example through every link of
 * `variant`, expecting each press to land on the next link in document
 * order. `visit(index, before)` runs on each link, where `before` is an
 * unfocusedShot taken before that press when `unfocusedShots` is on.
 * `options` pass to `expectTabThroughLinks`, such as `unfocusedShots`, `key`
 * and `leave`: Shift+Tab walks back from the sentinel after, and `leave`
 * expects one more press to leave the example.
 */
export const walkLinks = (page, variant, visit, options = {}) =>
  expectTabThroughLinks(page, alerts[variant].links, {
    name: "alert",
    selector: exampleLinks,
    visit,
    ...options,
  });

/** The CSS that hides every alert's type icon. */
export const hideIcon =
  ".usa-alert__body::before { visibility: hidden !important; }";

/** The outcome of each submit of the form example, in order. */
export const submissions = recordsOf("alertSubmissions");
/** Each click the Submit button received: whether trusted, and what had focus. */
export const submitClicks = recordsOf("alertSubmitClicks");

/** The alert the form example shows after a failed or a successful submit. */
export const formAlert = {
  error: "#alert-form-error .usa-alert",
  success: "#alert-form-status .usa-alert",
};

/** The form example's Submit button. */
export const submitButton = (page) =>
  page.getByRole("button", { name: "Submit" });

/**
 * Types `name` into the form's field, leaving it empty by default, selects
 * Submit and returns the one alert the submit showed: the error alert for an
 * empty field and the success alert otherwise. The count is polled, since
 * Firefox can answer the click before the submit handler has run. When the
 * alert never appears, the failure adds what the page recorded: the outcome
 * of every submit so far, the field's value and the page's URL, which tell a
 * submit that never fired from one that ran with an empty field or left the
 * page.
 */
export async function submitForm(page, name = "") {
  const outcome = name ? "success" : "error";
  const field = page.getByLabel("Full name");
  await field.fill(name);
  // The alert a previous submit inserted above the fields can still be laid
  // out in a fallback face when the button's position is read, and the click
  // then lands on the field once the face loads and the alert grows: in CI
  // Firefox the second submit of the AL-E02 control recorded no click on the
  // button and left focus on the field (run 37570719920). Settle the fonts
  // before each click.
  await fontsSettled(page);
  await submitButton(page).click();
  const shown = page.locator(formAlert[outcome]);
  try {
    await expect
      .poll(() => shown.count(), {
        message: `Submitting the form must show the ${outcome} alert`,
      })
      .toBe(1);
  } catch (error) {
    const state = {
      submissions: await submissions(page).catch((cause) => cause.message),
      clicks: await submitClicks(page).catch((cause) => cause.message),
      field: await field.inputValue().catch((cause) => cause.message),
      active: await page
        .evaluate(
          () =>
            document.activeElement?.id ||
            document.activeElement?.tagName ||
            null,
        )
        .catch((cause) => cause.message),
      url: page.url(),
    };
    error.message = `${error.message}\nForm state: ${JSON.stringify(state)}`;
    throw error;
  }
  return shown;
}
