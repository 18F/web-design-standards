import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-date-picker/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectFieldSpeech } from "#components/usa-date-picker/speech.mjs";

const { reader, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-date-picker",
});

describe("default-date variant opened on March 6, 1995", () => {
  test("[DP-N01] Tab into the field announces its label, an edit role and the mm/dd/yyyy format hint", async () => {
    await open("default-date");
    const speech = await reader.press("Tab");
    expect(
      await reader.evaluate(() => ({
        focused: document.activeElement.matches(
          ".usa-date-picker__external-input",
        ),
        documentFocused: document.hasFocus(),
      })),
    ).toEqual({ focused: true, documentFocused: true });
    expectFieldSpeech(speech, "Appointment date");
  });
});
