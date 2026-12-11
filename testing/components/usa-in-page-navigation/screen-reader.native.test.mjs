import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-in-page-navigation/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { tabToSelector } from "#support/native/tab-walk.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { normalize, speaksName } from "#support/native/speech.mjs";
import { linkLabels } from "#components/usa-in-page-navigation/navigation.mjs";
import { spokenCurrentState } from "#components/usa-in-page-navigation/speech.mjs";

// NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280
// by 900, both above the 640px tablet breakpoint where the navigation shows.
// At that size the first link is current on load in Chromium, Firefox and
// WebKit.
const headingRole = /\bheading\b/;
const linkRole = /\blink\b/;
const title = "On this page";

// The most Tab presses from the button before the navigation to its fourth
// link: the title and four links, with room to spare. Safari Tabs through the
// driver's Option+Tab.
const tabLimit = 6;

// The smooth scroll to the fourth section took at most 586ms in desktop
// Firefox and 230 to 347ms in WebKit and Chromium; 12 seconds is 20 times
// the slowest.
const jumpTimeout = 12000;

const { reader, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-in-page-navigation",
});

// Serialized into the browser: no references outside the function. Where
// focus is relative to link `index` and the heading it jumps to, whether the
// hash names that heading's anchor and whether the heading's top is inside
// the viewport.
const jumpState = (index) => {
  const link = document.querySelectorAll(".usa-in-page-nav__link")[index];
  const heading = document.getElementById(link.hash.slice(1)).parentElement;
  const { top } = heading.getBoundingClientRect();
  const active = document.activeElement;
  return {
    focus:
      active === heading
        ? "heading"
        : active === link
          ? "link"
          : `${active.tagName} ${active.className}`,
    hash: window.location.hash === link.hash,
    inView: top >= 0 && top < window.innerHeight,
  };
};

// Presses Tab until focus reaches `selector` and returns that press's speech.
const tabTo = (selector) =>
  tabToSelector(reader, selector, { limit: tabLimit });

const nthLink = (index) =>
  `.usa-in-page-nav__list > li:nth-child(${index + 1}) > .usa-in-page-nav__link`;

// One command's speech names the element as whole words and speaks its role.
async function expectNamedRole(speech, name, role, roleName) {
  await expectAfter(
    reader,
    speech,
    `the reader to name "${name}" as a ${roleName}`,
    () => {
      expect(
        speaksName(speech, name),
        `speech names "${name}" as whole words`,
      ).toBe(true);
      expect(normalize(speech.join(" "))).toMatch(role);
    },
  );
}

describe("default variant", () => {
  /**
   * Scenario: Tab from the button before the navigation to its title.
   * Expected: focus is on the title, and the screen reader announces
   * "On this page" as a heading.
   */
  test("[IP-N01] Tab to the title announces it as a heading", async () => {
    await open("default");
    const speech = await tabTo(".usa-in-page-nav__heading");
    await expectNamedRole(speech, title, headingRole, "heading");
  });

  /**
   * Scenario: Tab from the button before the navigation past the title to
   * the first link.
   * Expected: focus is on the first link, and the screen reader announces
   * its name as a link.
   */
  test("[IP-N02] Tab to a link announces its name as a link", async () => {
    await open("default");
    const speech = await tabTo(nthLink(0));
    await expectNamedRole(speech, linkLabels.default[0], linkRole, "link");
  });

  /**
   * Scenario: Tab to the fourth link, press Enter through the screen reader
   * and wait for the scroll to end.
   * Expected: the page jumps to the heading the link names, with the hash
   * naming it, and focus is not lost: it is on the link, where a reader's own
   * activation leaves it, or on the heading, where the script's Enter
   * handler moves it.
   */
  test("[IP-N03] Enter through the screen reader jumps to the section without losing focus", async () => {
    await open("default");
    await tabTo(nthLink(3));
    const speech = await reader.press("Enter");
    await expectAfter(
      reader,
      speech,
      "the page to jump to the fourth section with focus on its link or heading",
      async () => {
        await expect
          .poll(() => reader.evaluate(jumpState, 3), { timeout: jumpTimeout })
          .toEqual({
            focus: expect.stringMatching(/^(?:heading|link)$/),
            hash: true,
            inView: true,
          });
      },
    );
  });

  /**
   * Scenario: at the screen reader's window size, Tab from the button before
   * the navigation past the title to the first link, which is styled as
   * current on load.
   * Expected: focus is on the first link, and the screen reader announces its
   * name, its link role and that it is the current one.
   */
  test(
    "[IP-N04] Tab to the current link announces that it is current",
    { tags: ["IP-CURRENT-STATE-MISSING"] },
    async () => {
      await open("default");
      const speech = await tabTo(nthLink(0));
      await expectAfter(
        reader,
        speech,
        "the first link to be styled as current",
        async () => {
          expect(
            await reader.evaluate(() =>
              document.activeElement.classList.contains("usa-current"),
            ),
            "The focused link must be styled as current",
          ).toBe(true);
        },
      );
      const name = linkLabels.default[0];
      await expectNamedRole(speech, name, linkRole, "link");
      await expectAfter(
        reader,
        speech,
        `the reader to announce "${name}" as current`,
        () => {
          expect(spokenCurrentState(speech, name)).toEqual(["current"]);
        },
      );
    },
  );
});
