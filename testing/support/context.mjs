import { expect } from "vitest";
import { expectFocus } from "./focus.mjs";

// Counts window.open requests for another browsing context, including
// noopener and immediately closed ones, without suppressing them. noopener may
// create a window yet return null, so the request is counted rather than
// inferred from the return value. Call before the fixture loads. A request a
// popup blocker prevents still counts: a stricter project check, not alone a
// WCAG context-change verdict.
export async function observeWindowRequests(page) {
  await page.addInitScript(() => {
    window.observedWindowRequests = 0;
    const original = window.open;
    window.open = function (...args) {
      const target = String(args[1] ?? "_blank");
      if (
        !["_self", "_parent", "_top"].includes(target.toLowerCase()) &&
        !(window.name && target === window.name)
      )
        window.observedWindowRequests += 1;
      return Reflect.apply(original, this, args);
    };
  });
}

// The window.open requests observeWindowRequests has counted on `page`, or
// undefined when it was not called.
export const windowRequests = (page) =>
  page.evaluate(() => window.observedWindowRequests);

// Counts the submit events the form at the selector `form` receives in
// window.observedFormSubmissions, from 0 on each call. The listener captures on
// the form itself, so a submission a handler cancels still counts.
export async function countFormSubmissions(page, { form }) {
  await page.locator(form).evaluate((element) => {
    window.observedFormSubmissions = 0;
    element.addEventListener(
      "submit",
      () => {
        window.observedFormSubmissions += 1;
      },
      { capture: true },
    );
  });
}

// The submissions countFormSubmissions has counted on `page`, or undefined
// when it was not called.
export const formSubmissions = (page) =>
  page.evaluate(() => window.observedFormSubmissions);

// Test-only fixture defect: the element at `locator` opens and immediately
// closes a window the next time `event` fires on it.
export async function openTransientWindowOn(locator, event) {
  await locator.evaluate((element, type) => {
    element.addEventListener(
      type,
      () => {
        const popup = window.open("about:blank", "_blank");
        popup?.close();
      },
      { once: true },
    );
  }, event);
}

// Runs `interact` and returns what it changed: `initialURL` and `url`,
// main-frame `navigations` (including same-document ones), `hasFocus`,
// `windowRequests` (see observeWindowRequests), the `opened` pages and the
// context's `pages`.
export async function observePageContext(page, interact) {
  const initialURL = page.url();
  const context = page.context();
  const opened = [];
  const navigations = [];
  const onPage = (newPage) => opened.push(newPage);
  const onNavigation = (frame) => {
    if (frame === page.mainFrame()) navigations.push(frame.url());
  };
  context.on("page", onPage);
  page.on("framenavigated", onNavigation);
  try {
    await interact();
    return {
      initialURL,
      url: page.url(),
      navigations: [...navigations],
      hasFocus: await page.evaluate(() => document.hasFocus()),
      windowRequests: await windowRequests(page),
      opened: [...opened],
      pages: context.pages(),
    };
  } finally {
    context.off("page", onPage);
    page.off("framenavigated", onNavigation);
  }
}

// Runs `interact`, then expects the URL, document focus and set of windows to
// be unchanged: no navigation, window.open request or new page. Call
// observeWindowRequests before the fixture loads. document.hasFocus() cannot
// fail under Playwright, which emulates focus per page; the native reader
// lanes observe real document focus.
export async function expectNoContextChange(page, interact) {
  const observed = await observePageContext(page, interact);
  expect(observed.url, "Page URL").toBe(observed.initialURL);
  expect(observed.navigations, "Main-frame navigations").toEqual([]);
  expect(observed.hasFocus, "The document must keep focus").toBe(true);
  expect(observed.windowRequests, "Window requests").toBe(0);
  expect(observed.opened, "Pages opened").toEqual([]);
  expect(observed.pages, "Pages in the browser context").toEqual([page]);
}

// Records form submissions, unloads and every focus change from now on in
// window.contextChanges, so a test can prove an action changed none of them.
// A submission is logged as "submit" and the form's class and then cancelled,
// a focus change as "focus" and the focused element's id, and an unload as
// "navigation".
export async function watchContext(page) {
  await page.evaluate(() => {
    window.contextChanges = [];
    document.addEventListener(
      "submit",
      (event) => {
        event.preventDefault();
        window.contextChanges.push(`submit ${event.target.className}`);
      },
      true,
    );
    document.addEventListener(
      "focusin",
      (event) => window.contextChanges.push(`focus ${event.target.id}`),
      true,
    );
    window.addEventListener("beforeunload", () =>
      window.contextChanges.push("navigation"),
    );
  });
}

// Expects nothing logged since watchContext and `field` (any `{ id }`) still
// focused.
export async function expectNoLoggedChange(page, field) {
  const changes = await page.evaluate(() => window.contextChanges);
  expect(changes.join("; "), "Context changes").toBe("");
  await expectFocus(page, field.id);
}

// Tab moves focus from the element with the id `previous` to `field` (any
// `{ id }`) and changes nothing else: no navigation, window or page
// (expectNoContextChange) and nothing logged by watchContext but that focus
// change.
export async function expectTabChangesOnlyFocus(page, field, { previous }) {
  await page.locator(`#${previous}`).focus();
  await watchContext(page);
  await expectNoContextChange(page, async () => {
    await page.keyboard.press("Tab");
    await expectFocus(page, field.id);
    expect(await page.evaluate(() => window.contextChanges)).toEqual([
      `focus ${field.id}`,
    ]);
    await page.evaluate(() => {
      window.contextChanges = [];
    });
  });
  await expectNoLoggedChange(page, field);
}
