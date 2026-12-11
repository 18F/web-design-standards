import { expect } from "vitest";
import { nextFrames } from "./isolation.mjs";
import { trimmedText } from "./text.mjs";

const currentURL = (page) => page.evaluate(() => window.location.href);

// Whether the last activation followed a link: after two frames, the URL ends
// with the "#" that fixture links point to.
async function followedLink(page) {
  await nextFrames(page);
  return (await currentURL(page)).endsWith("#");
}

// A reader for one of a fixture's recorders: `name` is a page global, an
// array the fixture's consumer script appends to on each click or each form
// submission. The reader takes a page and returns the records so far.
export const recordsOf = (name) => (page) =>
  page.evaluate((global) => window[global], name);

// Readers for a fixture's activation recorders: `clicks` and `submissions`
// name the page globals, as recordsOf takes them. `reset` is a test-only
// state reset between activations: it empties both and drops the fragment a
// previous link activation added, so the next one is observable.
export function activationRecords({ clicks, submissions }) {
  return {
    clicks: recordsOf(clicks),
    submissions: recordsOf(submissions),
    async reset(page) {
      await page.evaluate(
        (names) => {
          for (const name of names) window[name].length = 0;
          window.history.replaceState(
            null,
            "",
            window.location.pathname + window.location.search,
          );
        },
        [clicks, submissions],
      );
    },
    followedLink,
  };
}

// Focus each `selector` match and press Enter: exactly one click reaches the
// page, recorded as the element's `recordOf`. `tab` moves keyboard focus onto
// an element, `records` reads the recorders (activationRecords), `nameOf`
// names an element in messages, and `noun` names the matches in the count
// message ("Enabled buttons").
export async function expectEnterActivatesEach(
  page,
  {
    selector,
    tab,
    records,
    nameOf = trimmedText,
    recordOf = trimmedText,
    noun,
  },
) {
  const elements = await page.locator(selector).all();
  expect(elements.length, `Enabled ${noun}`).toBeGreaterThan(0);
  for (const element of elements) {
    const name = await nameOf(element);
    await tab(page, element);
    await records.reset(page);
    await page.keyboard.press("Enter");
    await nextFrames(page);
    expect(await records.clicks(page), `Clicks after Enter on ${name}`).toEqual(
      [await recordOf(element)],
    );
  }
}

// Focus each `selector` match, hold Space, then release it: nothing happens
// on the press, and exactly one click on release. Options as for
// expectEnterActivatesEach.
export async function expectSpaceActivatesEach(
  page,
  {
    selector,
    tab,
    records,
    nameOf = trimmedText,
    recordOf = trimmedText,
    noun,
  },
) {
  const elements = await page.locator(selector).all();
  expect(elements.length, `Enabled ${noun}`).toBeGreaterThan(0);
  for (const element of elements) {
    const name = await nameOf(element);
    await tab(page, element);
    await records.reset(page);
    await page.keyboard.down(" ");
    await nextFrames(page);
    expect(
      await records.clicks(page),
      `Clicks while Space is held on ${name}`,
    ).toEqual([]);
    await page.keyboard.up(" ");
    await nextFrames(page);
    expect(
      await records.clicks(page),
      `Clicks after Space is released on ${name}`,
    ).toEqual([await recordOf(element)]);
  }
}

// Focus each `selector` link and press `key`: Enter, or Space (" ") where the
// page's script turns Space on a link into a click. The link is followed once
// and one click is recorded. Options as for expectEnterActivatesEach, without
// `noun`.
export async function expectKeyFollowsEachLink(
  page,
  key,
  { selector, tab, records, nameOf = trimmedText, recordOf = trimmedText },
) {
  const links = await page.locator(selector).all();
  expect(links.length, "Enabled links").toBeGreaterThan(0);
  for (const link of links) {
    const name = await nameOf(link);
    await tab(page, link);
    await records.reset(page);
    await page.keyboard.press(key);
    expect(
      await records.followedLink(page),
      `${key === " " ? "Space" : key} on ${name} must follow the link`,
    ).toBe(true);
    expect(await records.clicks(page), `Clicks on ${name}`).toEqual([
      await recordOf(link),
    ]);
  }
}

// Press the mouse on each `selector` match, move off and release, then press
// and release on it. Nothing is clicked, submitted or followed on the press
// or the cancelled release, and a release on the control activates it once.
// `records`, `nameOf` and `recordOf` as for expectEnterActivatesEach.
export async function expectMouseActivatesEachOnRelease(
  page,
  { selector, records, nameOf = trimmedText, recordOf = trimmedText },
) {
  const controls = await page.locator(selector).all();
  expect(controls.length, "Enabled controls").toBeGreaterThan(0);
  const expectNothingHappened = async (moment) => {
    expect(await records.clicks(page), `Clicks after ${moment}`).toEqual([]);
    expect(
      await records.submissions(page),
      `Submissions after ${moment}`,
    ).toEqual([]);
    expect(
      await records.followedLink(page),
      `The link must not be followed after ${moment}`,
    ).toBe(false);
  };
  for (const control of controls) {
    const name = await nameOf(control);
    await control.scrollIntoViewIfNeeded();
    const box = await control.boundingBox();
    const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await records.reset(page);
    await page.mouse.move(center.x, center.y);
    await page.mouse.down();
    await expectNothingHappened(`pressing ${name}`);
    await page.mouse.move(1, 1, { steps: 4 });
    await page.mouse.up();
    await expectNothingHappened(`releasing ${name} off the control`);
    await page.mouse.move(center.x, center.y);
    await page.mouse.down();
    await page.mouse.up();
    await nextFrames(page);
    expect(
      await records.clicks(page),
      `Clicks after releasing ${name} on the control`,
    ).toEqual([await recordOf(control)]);
  }
}
