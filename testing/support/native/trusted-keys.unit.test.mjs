import { afterEach, describe, expect, test, vi } from "vitest";
import {
  arrowKeys,
  pressObservedKey,
  recordKeydowns,
} from "./trusted-keys.mjs";

// Native key proof, not a component accessibility pass. A stub stands in for
// the reader and the page: `evaluate` runs the recorder against a stubbed
// document, and each press sends a keydown to the listeners it holds. Nothing
// starts Guidepup or a browser.
describe("trusted key proof", () => {
  // A reader on a page focused on `focused`. Each press sends a keydown of the
  // `before` keys and then of the pressed key, each on `target` and trusted
  // or not, and returns ["pressed <key>"].
  const stubReader = ({
    focused = "probe",
    target = focused,
    trusted = true,
    before = [],
  } = {}) => {
    const listeners = new Set();
    vi.stubGlobal("window", {});
    vi.stubGlobal("document", {
      activeElement: { id: focused },
      addEventListener: (type, listener) => listeners.add(listener),
      removeEventListener: (type, listener) => listeners.delete(listener),
    });
    const sendKeydowns = async (key) => {
      for (const sent of [...before, key])
        for (const listener of listeners)
          listener({ key: sent, target: { id: target }, isTrusted: trusted });
      return [`pressed ${key}`];
    };
    return {
      evaluate: async (fn, arg) => fn(arg),
      passNextKey: vi.fn(async () => {}),
      press: vi.fn(sendKeydowns),
      pressAndListen: vi.fn(sendKeydowns),
    };
  };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("passes a key passed through to the focused element as one trusted keydown and returns the speech", async () => {
    const reader = stubReader();
    expect(await pressObservedKey(reader, "ArrowDown")).toEqual([
      "pressed ArrowDown",
    ]);
    expect(reader.passNextKey).toHaveBeenCalledOnce();
    expect(reader.press).toHaveBeenCalledExactlyOnceWith("ArrowDown");
    expect(reader.passNextKey).toHaveBeenCalledBefore(reader.press);
    expect(window.keydownRecords).toEqual([
      { key: "ArrowDown", target: "probe", trusted: true },
    ]);
  });

  test("skips passNextKey when pass is false", async () => {
    const reader = stubReader();
    expect(await pressObservedKey(reader, "Enter", { pass: false })).toEqual([
      "pressed Enter",
    ]);
    expect(reader.passNextKey).not.toHaveBeenCalled();
    expect(reader.press).toHaveBeenCalledExactlyOnceWith("Enter");
  });

  test("fails on an untrusted keydown", async () => {
    const reader = stubReader({ trusted: false });
    await expect(pressObservedKey(reader, "ArrowDown")).rejects.toThrow(
      "to deeply equal",
    );
    expect(window.keydownRecords).toEqual([
      { key: "ArrowDown", target: "probe", trusted: false },
    ]);
  });

  test("fails on a keydown at another element than the target", async () => {
    const reader = stubReader({ focused: "probe", target: "probe-link" });
    await expect(
      pressObservedKey(reader, "a", { pass: false }),
    ).rejects.toThrow("to deeply equal");
    await expect(
      pressObservedKey(reader, "Enter", { target: "probe", pass: false }),
    ).rejects.toThrow("to deeply equal");
    expect(window.keydownRecords).toEqual([
      { key: "Enter", target: "probe-link", trusted: true },
    ]);
  });

  test("passes a keydown at the named target when focus was elsewhere", async () => {
    const reader = stubReader({
      focused: "fruit",
      target: "fruit--list--option-0",
    });
    await pressObservedKey(reader, "Enter", {
      target: "fruit--list--option-0",
      pass: false,
    });
    expect(window.keydownRecords).toEqual([
      { key: "Enter", target: "fruit--list--option-0", trusted: true },
    ]);
  });

  test("records only the named keys", async () => {
    const reader = stubReader({ before: ["Control", "ArrowUp"] });
    await expect(pressObservedKey(reader, "ArrowDown")).resolves.toEqual([
      "pressed ArrowDown",
    ]);
    await expect(
      pressObservedKey(reader, "ArrowDown", { keys: arrowKeys }),
    ).rejects.toThrow("to deeply equal");
    expect(window.keydownRecords).toEqual([
      { key: "ArrowUp", target: "probe", trusted: true },
      { key: "ArrowDown", target: "probe", trusted: true },
    ]);
  });

  test("replaces an earlier recorder, so one press records once", async () => {
    const reader = stubReader();
    expect(await recordKeydowns(reader, ["Enter"])).toBe("probe");
    await pressObservedKey(reader, "Enter", { pass: false });
    expect(window.keydownRecords).toEqual([
      { key: "Enter", target: "probe", trusted: true },
    ]);
  });

  test("presses with pressAndListen when given listenFor", async () => {
    const reader = stubReader();
    expect(
      await pressObservedKey(reader, "ArrowDown", { listenFor: 3000 }),
    ).toEqual(["pressed ArrowDown"]);
    expect(reader.pressAndListen).toHaveBeenCalledExactlyOnceWith(
      "ArrowDown",
      3000,
    );
    expect(reader.press).not.toHaveBeenCalled();
    expect(reader.passNextKey).toHaveBeenCalledOnce();
  });
});
