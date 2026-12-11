import { afterEach, describe, expect, test, vi } from "vitest";
import {
  expectKeyLeavesToSentinel,
  expectShiftTabThroughControls,
} from "./focus.mjs";

// The sentinel and reverse Tab walks, not a component accessibility pass. A
// stub stands in for the page: its keyboard moves a stubbed document's focus
// through a sentinel, some links and the other sentinel, and `evaluate` runs
// the focus readings against that document. No browser starts.
describe("Tab walks between the sentinels", () => {
  const selector = ".probe-link";

  // A page whose Tab order is `#before-probe`, a link per label and
  // `#after-probe`. Tab moves focus forward and Shift+Tab back, except from
  // the link `trapped`, which keeps focus on Shift+Tab. Focus starts on
  // `start`, an index into that order.
  const stubPage = (labels, { start = 0, trapped } = {}) => {
    const element = (tagName, text, id = "") => ({
      tagName,
      id,
      className: "",
      textContent: ` ${text} `,
      getAttribute: () => null,
      matches: (query) => query === `#${id}`,
    });
    const links = labels.map((label) => element("A", label));
    const order = [
      element("BUTTON", "Before probe", "before-probe"),
      ...links,
      element("BUTTON", "After probe", "after-probe"),
    ];
    let focus = start;
    vi.stubGlobal("document", {
      get activeElement() {
        return order[focus];
      },
      querySelectorAll: (matched) => (matched === selector ? links : []),
    });
    const focused = [];
    return {
      keyboard: {
        press: vi.fn(async (key) => {
          if (key === "Tab") focus = Math.min(focus + 1, order.length - 1);
          else if (order[focus].textContent.trim() !== trapped)
            focus = Math.max(focus - 1, 0);
        }),
      },
      locator: (query) => ({
        focus: async () => {
          focused.push(query);
          focus = order.findIndex(({ id }) => query === `#${id}`);
        },
      }),
      evaluate: async (fn, arg) => fn(arg),
      focused,
    };
  };

  // The position of the focused link among the links, or -1.
  const focusedIndex = (page) =>
    page.evaluate(
      (matched) =>
        [...document.querySelectorAll(matched)].indexOf(document.activeElement),
      selector,
    );

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("presses Tab once and accepts focus on the sentinel after", async () => {
    const page = stubPage(["Probe first", "Probe second"], { start: 2 });
    await expectKeyLeavesToSentinel(page, "Tab", {
      name: "probe",
      noun: "control",
    });
    expect(page.keyboard.press.mock.calls).toEqual([["Tab"]]);
  });

  test("fails naming the key, the noun and the focused element when Tab stays inside", async () => {
    const page = stubPage(["Probe first", "Probe second"], { start: 1 });
    await expect(
      expectKeyLeavesToSentinel(page, "Tab", {
        name: "probe",
        noun: "control",
      }),
    ).rejects.toThrow(
      "Tab from the last control must reach the sentinel after, not a Probe second",
    );
  });

  test("presses Shift+Tab once and expects the sentinel before", async () => {
    const page = stubPage(["Probe first", "Probe second"], { start: 1 });
    await expectKeyLeavesToSentinel(page, "Shift+Tab", {
      name: "probe",
      noun: "link",
    });
    expect(page.keyboard.press.mock.calls).toEqual([["Shift+Tab"]]);

    const trapped = stubPage(["Probe first", "Probe second"], {
      start: 1,
      trapped: "Probe first",
    });
    await expect(
      expectKeyLeavesToSentinel(trapped, "Shift+Tab", {
        name: "probe",
        noun: "link",
      }),
    ).rejects.toThrow(
      "Shift+Tab from the first link must reach the sentinel before, not a Probe first",
    );
  });

  test("focuses the sentinel after, Shift+Tabs to each control from the last and then to the sentinel before", async () => {
    const labels = ["Probe first", "Probe second", "Probe third"];
    const page = stubPage(labels);
    const described = [];
    await expectShiftTabThroughControls(page, {
      name: "probe",
      count: labels.length,
      focused: focusedIndex,
      expected: (index) => index,
      describe: (index) => {
        described.push(index);
        return `probe ${index + 1}, "${labels[index]}"`;
      },
      noun: "control",
    });
    expect(page.focused).toEqual(["#after-probe"]);
    expect(page.keyboard.press.mock.calls).toEqual([
      ["Shift+Tab"],
      ["Shift+Tab"],
      ["Shift+Tab"],
      ["Shift+Tab"],
    ]);
    expect(described).toEqual([2, 1, 0]);
  });

  test("fails on the press that reaches another control, numbering the press and naming the control", async () => {
    const labels = ["Probe first", "Probe second", "Probe third"];
    const page = stubPage(labels, { trapped: "Probe third" });
    await expect(
      expectShiftTabThroughControls(page, {
        name: "probe",
        count: labels.length,
        focused: focusedIndex,
        expected: (index) => index,
        describe: (index) => `probe ${index + 1}, "${labels[index]}"`,
        noun: "control",
      }),
    ).rejects.toThrow(
      'Shift+Tab 2 must reach probe 2, "Probe second", not a Probe third',
    );
  });

  test("fails when the first control keeps focus from the sentinel before", async () => {
    const labels = ["Probe first", "Probe second"];
    const page = stubPage(labels, { trapped: "Probe first" });
    await expect(
      expectShiftTabThroughControls(page, {
        name: "probe",
        count: labels.length,
        focused: focusedIndex,
        expected: (index) => index,
        describe: (index) => `probe ${index + 1}, "${labels[index]}"`,
        noun: "control",
      }),
    ).rejects.toThrow(
      "Shift+Tab from the first control must reach the sentinel before, not a Probe first",
    );
  });
});
