import { describe, expect, test, vi } from "vitest";
import { expectAfter } from "#support/native/failure-context.mjs";

// Native failure messages, not a component accessibility pass. A stub stands
// in for the reader; nothing starts Guidepup or a browser.
describe("native failure context", () => {
  const speech = ["After modals button"];
  const stubReader = (focus) => ({
    commandOf: (phrases) => (phrases === speech ? "Tab" : undefined),
    settledBefore: () => ["Before modals"],
    cursorAfter: () => "After modals",
    evaluate: async () => focus(),
  });
  const failure = async (reader, assertion) => {
    try {
      await expectAfter(reader, speech, "the opener", assertion);
    } catch (error) {
      return error;
    }
    return expect.fail("expectAfter did not rethrow the failure");
  };

  test("puts the command, expectation, speech and focus before the assertion message", async () => {
    const error = await failure(
      stubReader(() => 'button#after-modal "After modals"'),
      () => expect("after modals button").toMatch(/\bopen default modal\b/),
    );
    expect(error.message.split("\n")).toEqual([
      "After Tab, expected the opener.",
      'Heard: ["After modals button"]',
      'Focus: button#after-modal "After modals"',
      'Discarded before the command: ["Before modals"]',
      'VoiceOver cursor: "After modals"',
      "expected 'after modals button' to match /\\bopen default modal\\b/",
    ]);
  });

  test("reports focus as unavailable when the page cannot be read", async () => {
    const error = await failure(
      stubReader(() => {
        throw new Error("Safari refused JavaScript");
      }),
      () => expect.fail("wrong control"),
    );
    expect(error.message).toContain(
      "Focus: unavailable (Safari refused JavaScript)",
    );
  });

  test("leaves out context a reader does not record", async () => {
    const error = await failure({ evaluate: async () => "the page body" }, () =>
      expect.fail("wrong control"),
    );
    expect(error.message.split("\n")).toEqual([
      "After the command, expected the opener.",
      'Heard: ["After modals button"]',
      "Focus: the page body",
      "wrong control",
    ]);
  });

  test("reads nothing from the page when the assertion passes", async () => {
    const reader = { evaluate: vi.fn() };
    await expectAfter(reader, speech, "the opener", () => {});
    expect(reader.evaluate).not.toHaveBeenCalled();
  });
});
