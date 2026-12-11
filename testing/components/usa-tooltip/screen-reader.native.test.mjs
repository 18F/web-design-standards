import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-tooltip/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { tabToLabel } from "#support/native/tab-walk.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { expectTriggerSpeech } from "#components/usa-tooltip/speech.mjs";
import { shipped } from "#components/usa-tooltip/tooltips.mjs";

const { reader, open: openVariant } = useNativeReader(startFixtureServer, {
  sentinelId: "before-tooltip",
});

/**
 * Whether the page has focus, the focused trigger's label as a person
 * perceives it, and whether its tooltip is shown.
 */
const focusState = () => {
  const element = document.activeElement;
  const tooltip = document.getElementById(
    element?.getAttribute("aria-describedby"),
  );
  return {
    documentFocused: document.hasFocus(),
    focused:
      element?.getAttribute("aria-label") ??
      (element?.textContent.trim() ||
        element?.querySelector("img")?.alt ||
        null),
    shown: Boolean(
      tooltip?.checkVisibility({
        opacityProperty: true,
        visibilityProperty: true,
      }),
    ),
  };
};

/**
 * Tab from the sentinel until focus reaches `label`, returning that Tab's
 * speech. Failures list each Tab's speech and focus.
 */
const tabTo = (label) => tabToLabel(reader, label, { limit: 12, focusState });

/**
 * Scenario: Tab from the control before the demo onto the variant's trigger
 * at `index`.
 * Expected: its tooltip shows, and the reader speaks the trigger's label, its
 * role and the tooltip text, and no other trigger.
 */
async function expectTabAnnouncesTrigger(variant, index) {
  await openVariant(variant);
  const { name, role, tooltip } = shipped[variant][index];
  const speech = await tabTo(name);
  await expectAfter(
    reader,
    speech,
    `the tooltip of "${name}" to show with focus on it`,
    async () =>
      expect(
        (await reader.evaluate(focusState)).shown,
        `The ${name} tooltip must be shown`,
      ).toBe(true),
  );
  await expectAfter(
    reader,
    speech,
    `the reader to announce "${name}", a ${role} role and "${tooltip}"`,
    () =>
      expectTriggerSpeech(speech, {
        label: name,
        role,
        tooltip,
        otherLabels: shipped[variant]
          .map((trigger) => trigger.name)
          .filter((other) => other !== name),
      }),
  );
}

describe("default variant", () => {
  test("[TT-N01] Tab onto a button trigger announces its label, button role and tooltip text", async () => {
    await expectTabAnnouncesTrigger("default", 0);
  });
});

describe("test pattern", () => {
  test("[TT-N02] Tab onto a link trigger announces its label, link role and tooltip text", async () => {
    await expectTabAnnouncesTrigger("test", 0);
  });
});
