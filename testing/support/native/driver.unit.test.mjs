import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  assertHostedReader,
  captureLog,
  isTypedCharacter,
  namesSentinel,
  startReader,
} from "#support/native/driver.mjs";

// Native capture context, not a component accessibility pass. Each Aloud
// driver settles before its own commands and is tested there; nothing here
// starts Guidepup or a local reader.
describe("capture context", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  // Aloud's VoiceOver driver settles before its own commands and keys each
  // capture's context by the array it returned; a test gets a copy.
  test("reads a driver's own context before copying the log", async () => {
    const contexts = new WeakMap();
    const log = captureLog({ context: (phrases) => contexts.get(phrases) });
    const returned = ["Sojourner Truth unchecked checkbox"];
    contexts.set(returned, {
      command: "press Space",
      settled: ["Sojourner Truth checked checkbox"],
      cursor: "Sojourner Truth unchecked checkbox",
    });
    const phrases = await log.capture("Space", async () => returned);
    expect(phrases).toEqual(returned);
    expect(phrases).not.toBe(returned);
    expect(log.commandOf(phrases)).toBe("Space");
    expect(log.settledBefore(phrases)).toEqual([
      "Sojourner Truth checked checkbox",
    ]);
    expect(log.cursorAfter(phrases)).toBe("Sojourner Truth unchecked checkbox");
  });

  // Aloud's NVDA driver keeps the command and the settled speech, and no
  // cursor item.
  test("reads NVDA's context, which has no cursor item", async () => {
    const contexts = new WeakMap();
    const log = captureLog({ context: (phrases) => contexts.get(phrases) });
    const returned = ["Unordered list heading level 2"];
    contexts.set(returned, {
      command: "next",
      settled: ["Before list button"],
    });
    const phrases = await log.capture(
      "the next-item command",
      async () => returned,
    );
    expect(log.commandOf(phrases)).toBe("the next-item command");
    expect(log.settledBefore(phrases)).toEqual(["Before list button"]);
    expect(log.cursorAfter(phrases)).toBeUndefined();
  });

  // A capture with no context, such as the empty answer to NVDA's interact,
  // has no settled speech to show.
  test("gives a capture without context no settled speech", async () => {
    const log = captureLog({ context: () => undefined });
    const phrases = await log.capture("the interact command", async () => []);
    expect(log.settledBefore(phrases)).toEqual([]);
    expect(log.cursorAfter(phrases)).toBeUndefined();
  });
});

describe("sentinel readings", () => {
  test("names the sentinel by its text inside VoiceOver's item", () => {
    expect(
      namesSentinel("Before site alerts button", "Before site alerts"),
    ).toBe(true);
    expect(
      namesSentinel("Before site alerts, button", " Before site alerts\n"),
    ).toBe(true);
    expect(namesSentinel("scroll area", "Before site alerts")).toBe(false);
    expect(namesSentinel("Before site alerts button", "")).toBe(false);
    expect(namesSentinel(undefined, "Before list")).toBe(false);
  });
});

// Guidepup's press sends nothing for a character it has no key code for, so
// the driver types such a character instead of pressing it.
describe("typed characters", () => {
  test("types a single character that is neither a letter nor a digit", () => {
    expect([":", "/", " ", "."].map(isTypedCharacter)).toEqual([
      true,
      true,
      true,
      true,
    ]);
  });

  test("presses letters, digits and named keys", () => {
    expect(
      ["a", "A", "1", "Enter", "Shift+Tab", "ArrowDown"].map(isTypedCharacter),
    ).toEqual([false, false, false, false, false, false]);
  });
});

// The guard in front of every reader, given a runner's environment and
// platform instead of this process's. The trusted repositories are the
// project's own; trusted-repositories.unit.test.mjs covers a project that
// trusts none.
describe("hosted reader guard", () => {
  const hosted = {
    GITHUB_ACTIONS: "true",
    RUNNER_ENVIRONMENT: "github-hosted",
    NATIVE_DESKTOP_ALLOWED: "1",
    GITHUB_REPOSITORY: "uswds/uswds",
  };
  const blocked =
    "Native accessibility tests require an explicitly enabled, disposable GitHub runner in a trusted repository";
  const wrongReader =
    "Set ACCESSIBILITY_NATIVE_READER to the reader for this operating system";
  const guard =
    (env, lane = "macos-voiceover", platform = "darwin") =>
    () =>
      assertHostedReader(lane, { env, platform });

  test("allows each reader on a hosted runner in the trusted repository", () => {
    expect(guard(hosted)).not.toThrow();
    expect(guard(hosted, "windows-nvda", "win32")).not.toThrow();
  });

  test("blocks every other repository", () => {
    for (const GITHUB_REPOSITORY of [
      "fork/uswds",
      "uswds/uswds-sandbox",
      "USWDS/uswds",
      "",
      undefined,
    ]) {
      expect(guard({ ...hosted, GITHUB_REPOSITORY })).toThrow(blocked);
      expect(
        guard({ ...hosted, GITHUB_REPOSITORY }, "windows-nvda", "win32"),
      ).toThrow(blocked);
    }
  });

  test("still requires every other runner condition", () => {
    for (const [name, wrong] of [
      ["GITHUB_ACTIONS", "false"],
      ["RUNNER_ENVIRONMENT", "self-hosted"],
      ["NATIVE_DESKTOP_ALLOWED", "0"],
    ]) {
      expect(guard({ ...hosted, [name]: wrong })).toThrow(blocked);
      expect(guard({ ...hosted, [name]: undefined })).toThrow(blocked);
    }
  });

  test("refuses to start a reader without an element to start on", async () => {
    await expect(startReader("macos-voiceover")).rejects.toThrow(
      "startReader needs a sentinelId",
    );
  });

  test("starts each reader only on its own operating system", () => {
    expect(guard(hosted, "macos-voiceover", "win32")).toThrow(wrongReader);
    expect(guard(hosted, "windows-nvda", "darwin")).toThrow(wrongReader);
    expect(guard(hosted, "windows-nvda", "linux")).toThrow(wrongReader);
    expect(guard(hosted, "linux-orca", "linux")).toThrow(wrongReader);
  });
});
