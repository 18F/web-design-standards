import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-icon/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { readUntil } from "#support/native/cursor-walk.mjs";
import { tabToLabel } from "#support/native/tab-walk.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import {
  expectIconControlSpeech,
  expectImageSpeech,
  expectSilentIcons,
  imageSpeech,
  paragraphSpeech,
  passedExample,
} from "#components/usa-icon/speech.mjs";

/**
 * Screen reader cursor steps from the before-control past the standalone
 * example: four paragraphs, each an image and its text, which VoiceOver
 * reads as two or three items, and the after-control.
 */
const maximumSteps = 16;

/** The standalone example's images, each named for what it stands for. */
const imageNames = ["Phone", "Email", "Address", "Approved"];
/** The sizes story's paragraph text, beside each inline icon. */
const sizesText = "An icon relative to font size";

const {
  reader,
  server,
  open: openVariant,
} = useNativeReader(startFixtureServer, { sentinelId: "before-icon" });

/**
 * Moves the screen reader cursor from the before-control until `done`
 * returns true for the steps so far, or `maximumSteps` pass, and returns the
 * steps. Icons are not focusable, so only the screen reader's own cursor
 * reaches them. Each step keeps the speech from the one cursor action that
 * produced it.
 */
const browse = async (done) =>
  (
    await readUntil(reader, (steps) => ({ reached: done(steps) }), {
      limit: maximumSteps,
    })
  ).steps;

/** Whether the page has focus, and the focused control's name. */
const focusState = () => {
  const element = document.activeElement;
  return {
    documentFocused: document.hasFocus(),
    focused: element?.getAttribute("aria-label") ?? element?.textContent.trim(),
  };
};

/**
 * Tab from the sentinel until focus reaches `name`, returning that Tab's
 * speech. Failures list each Tab's speech and focus.
 */
const tabTo = (name) => tabToLabel(reader, name, { limit: 4, focusState });

/**
 * Environment prerequisite, not product coverage. It shows how this runner's
 * screen reader announces an ordinary inline SVG named with `aria-label`,
 * without USWDS styles or the sprite, so a failure on the standalone example
 * can be attributed: if the probe is also silent, the screen reader or
 * browser drops the image, not USWDS.
 */
describe("plain HTML probe", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control onto
   * the probe's inline SVG, which has the image role and the name Probe
   * circle.
   * Expected: the screen reader announces its name and the image role.
   */
  test(
    "[IC-N00] A plain SVG image is announced with its name and image role",
    { tags: ["prerequisite"] },
    async () => {
      await reader.open(`${server.url}/native-prerequisite`);
      const steps = await browse(
        (sofar) =>
          imageSpeech(sofar, "Probe circle").length > 0 || passedExample(sofar),
      );
      await expectAfter(
        reader,
        steps.at(-1),
        "the screen reader cursor to have announced the Probe circle image",
        () =>
          expectImageSpeech(imageSpeech(steps, "Probe circle"), "Probe circle"),
      );
    },
  );
});

describe("sizes variant", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the two paragraphs, each with a hidden arrow icon after its text, up to
   * the sizes table.
   * Expected: the screen reader reads each paragraph's text and announces no
   * image, so the icons add nothing to the text.
   */
  test("[IC-N01] Browse navigation announces the text beside each hidden icon and no image", async () => {
    await openVariant("sizes");
    const steps = await browse(
      (sofar) => paragraphSpeech(sofar, sizesText).ended,
    );
    await expectAfter(
      reader,
      steps.at(-1),
      "the screen reader cursor to have read both paragraphs without an image",
      () => expectSilentIcons(paragraphSpeech(steps, sizesText), sizesText, 2),
    );
  });
});

describe("consumer standalone example", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the four paragraphs, past the Phone, Email, Address and Approved icons,
   * to the after-control.
   * Expected: each icon is announced with its own name and the image role.
   */
  test("[IC-N02] Browse navigation announces each meaningful icon's name and image role", async () => {
    await openVariant("standalone");
    const steps = await browse(passedExample);
    const walk = `Steps: ${JSON.stringify(steps)}`;
    for (const name of imageNames)
      await expectAfter(
        reader,
        steps.at(-1),
        `the screen reader cursor to have announced the ${name} image`,
        () => {
          const speech = imageSpeech(steps, name);
          expect(
            speech.length,
            `The walk must reach the ${name} image. ${walk}`,
          ).toBeGreaterThan(0);
          expectImageSpeech(
            speech,
            name,
            imageNames.filter((other) => other !== name),
          );
        },
      );
  });
});

describe("consumer controls example", () => {
  /**
   * Scenario: Tab from the control before the example onto the close
   * button, which shows only a hidden icon and is named by `aria-label`.
   * Expected: the screen reader announces its label and the button role,
   * with no unavailable state and no image.
   */
  test("[IC-N03] Tab announces the icon-only button's label and button role and no image", async () => {
    await openVariant("controls");
    const speech = await tabTo("Close this window");
    await expectAfter(
      reader,
      speech,
      'the screen reader to announce "Close this window" as a button',
      () =>
        expectIconControlSpeech(speech, "Close this window", "button", [
          "Account settings",
        ]),
    );
  });

  /**
   * Scenario: Tab from the control before the example past the close button
   * onto the settings link, which shows only a hidden icon and is named by
   * visually hidden text.
   * Expected: the screen reader announces its text and the link role, with
   * no unavailable state and no image.
   */
  test("[IC-N03] Tab announces the icon-only link's text and link role and no image", async () => {
    await openVariant("controls");
    const speech = await tabTo("Account settings");
    await expectAfter(
      reader,
      speech,
      'the screen reader to announce "Account settings" as a link',
      () =>
        expectIconControlSpeech(speech, "Account settings", "link", [
          "Close this window",
        ]),
    );
  });
});
