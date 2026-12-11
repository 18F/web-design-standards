import { afterEach, describe, expect, test, vi } from "vitest";
import { pressToFocus, tabToLabel, tabToSelector } from "./tab-walk.mjs";

// The native Tab walk, not a component accessibility pass. A stub stands in
// for the reader and the page: `evaluate` runs the focus reading against a
// stubbed document whose focus each press moves. Nothing starts Guidepup or
// a browser.
describe("reader press walk", () => {
  const selector = ".probe-control";

  // The focused element's position among the elements matching `matched`
  // and its text, as a suite's reading of the page would give them.
  const focusedControl = (matched) => ({
    index: [...document.querySelectorAll(matched)].indexOf(
      document.activeElement,
    ),
    label: document.activeElement.textContent.trim(),
  });

  // A reader on a page whose controls, matching `selector`, carry `labels`.
  // Focus starts on a before-control, and each press moves it to the next
  // control of `stops`, indexes into the controls, and returns
  // ["<label> button"].
  const stubReader = (labels, stops = labels.map((label, index) => index)) => {
    const element = (tagName, text) => ({
      tagName,
      id: "",
      textContent: ` ${text} `,
      getAttribute: () => null,
      querySelector: () => null,
    });
    const controls = labels.map((label) => element("BUTTON", label));
    let focus = element("BUTTON", "Before probe controls");
    vi.stubGlobal("document", {
      body: {},
      get activeElement() {
        return focus;
      },
      hasFocus: () => true,
      querySelectorAll: (matched) => (matched === selector ? controls : []),
    });
    let presses = 0;
    return {
      commandOf: () => "Tab",
      evaluate: async (fn, arg) => fn(arg),
      press: vi.fn(async () => {
        const stop = stops[presses];
        presses += 1;
        focus = controls[stop];
        return [`${labels[stop]} button`];
      }),
    };
  };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("presses the key the given number of times and returns the last press's speech", async () => {
    const reader = stubReader(["Probe first", "Probe second", "Probe third"]);
    expect(
      await pressToFocus(
        reader,
        3,
        { index: 2, label: "Probe third" },
        {
          focused: focusedControl,
          selector,
          target: 'control 3, "Probe third"',
        },
      ),
    ).toEqual(["Probe third button"]);
    expect(reader.press.mock.calls).toEqual([["Tab"], ["Tab"], ["Tab"]]);
  });

  test("presses another key when given one", async () => {
    const reader = stubReader(["Probe first", "Probe second"]);
    await pressToFocus(
      reader,
      2,
      { label: "Probe second" },
      {
        key: "Shift+Tab",
        focused: focusedControl,
        selector,
        target: '"Probe second"',
      },
    );
    expect(reader.press.mock.calls).toEqual([["Shift+Tab"], ["Shift+Tab"]]);
  });

  test("matches only the parts of the last reading the focus names", async () => {
    const reader = stubReader(["Probe first", "Probe second"]);
    expect(
      await pressToFocus(
        reader,
        2,
        { label: "Probe second" },
        { focused: focusedControl, selector, target: '"Probe second"' },
      ),
    ).toEqual(["Probe second button"]);
  });

  test("fails with the failure context and the focus trace when focus lands elsewhere", async () => {
    const reader = stubReader(
      ["Probe first", "Probe second", "Probe third"],
      [0, 2],
    );
    const error = await pressToFocus(
      reader,
      2,
      { index: 1, label: "Probe second" },
      {
        focused: focusedControl,
        selector,
        target: 'control 2, "Probe second"',
      },
    ).catch((failure) => failure);
    expect(error).toBeInstanceOf(Error);
    const lines = error.message.split("\n");
    expect(lines.slice(0, 3)).toEqual([
      'After Tab, expected focus on control 2, "Probe second".',
      'Heard: ["Probe third button"]',
      'Focus: button "Probe third"',
    ]);
    const trace = [
      { speech: ["Probe first button"], index: 0, label: "Probe first" },
      { speech: ["Probe third button"], index: 2, label: "Probe third" },
    ];
    expect(lines[3]).toMatch(/^Focus trace: /);
    expect(lines[3]).toContain(JSON.stringify(trace));
  });
});

describe("reader Tab walk to a label", () => {
  // A reader on a page whose controls carry `labels`. Each Tab moves focus
  // to the next control, staying on the last, and returns
  // ["<label> button"]. The page reports no focus while `unfocusedAt` has
  // it.
  const stubReader = (labels, { unfocusedAt } = {}) => {
    const element = (text) => ({
      tagName: "BUTTON",
      id: "",
      textContent: ` ${text} `,
      getAttribute: () => null,
      querySelector: () => null,
    });
    const controls = labels.map(element);
    let focus = element("Before probe controls");
    vi.stubGlobal("document", {
      body: {},
      get activeElement() {
        return focus;
      },
      hasFocus: () => focus.textContent.trim() !== unfocusedAt,
      querySelectorAll: () => [],
    });
    let presses = 0;
    return {
      commandOf: () => "Tab",
      evaluate: async (fn, arg) => fn(arg),
      press: vi.fn(async () => {
        focus = controls[Math.min(presses, controls.length - 1)];
        presses += 1;
        return [`${focus.textContent.trim()} button`];
      }),
    };
  };

  // Whether the page has focus, and the focused control's text.
  const focusState = () => ({
    documentFocused: document.hasFocus(),
    focused: document.activeElement.textContent.trim(),
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("returns the speech of the press that reaches the label and presses no further", async () => {
    const reader = stubReader(["Probe first", "Probe second", "Probe third"]);
    expect(
      await tabToLabel(reader, "Probe second", { limit: 8, focusState }),
    ).toEqual(["Probe second button"]);
    expect(reader.press.mock.calls).toHaveLength(2);
  });

  test("fails with every press's speech and focus once the limit passes", async () => {
    const reader = stubReader(["Probe first", "Probe second", "Probe third"]);
    const error = await tabToLabel(reader, "Probe third", {
      limit: 2,
      focusState,
    }).catch((failure) => failure);
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe(
      `Tab did not reach Probe third: ${JSON.stringify([
        {
          speech: ["Probe first button"],
          focused: "Probe first",
          documentFocused: true,
        },
        {
          speech: ["Probe second button"],
          focused: "Probe second",
          documentFocused: true,
        },
      ])}`,
    );
    expect(reader.press.mock.calls).toHaveLength(2);
  });

  test("fails with the failure context on the press after which the page has no focus", async () => {
    const reader = stubReader(["Probe first", "Probe second"], {
      unfocusedAt: "Probe first",
    });
    const error = await tabToLabel(reader, "Probe second", {
      limit: 8,
      focusState,
    }).catch((failure) => failure);
    expect(error).toBeInstanceOf(Error);
    const lines = error.message.split("\n");
    expect(lines.slice(0, 3)).toEqual([
      'After Tab, expected the page to keep focus while Tabbing to "Probe second".',
      'Heard: ["Probe first button"]',
      'Focus: button "Probe first" (the page is not focused)',
    ]);
    expect(error.message).toContain("Tabs so far: ");
    expect(reader.press.mock.calls).toHaveLength(1);
  });
});

describe("reader Tab walk to a selector", () => {
  // A reader on a page whose controls carry `classNames`. Each Tab moves
  // focus to the next control, staying on the last, and returns
  // ["<class name> link"]. A control matches the selector ".<class name>".
  const stubReader = (classNames) => {
    const element = (className) => ({
      tagName: "A",
      className,
      matches: (selector) => selector === `.${className}`,
    });
    const controls = classNames.map(element);
    let focus = element("before-probe");
    vi.stubGlobal("document", {
      get activeElement() {
        return focus;
      },
    });
    let presses = 0;
    return {
      evaluate: async (fn, arg) => fn(arg),
      press: vi.fn(async () => {
        focus = controls[Math.min(presses, controls.length - 1)];
        presses += 1;
        return [`${focus.className} link`];
      }),
    };
  };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("returns the speech of the press whose focus matches the selector", async () => {
    const reader = stubReader(["probe-first", "probe-second", "probe-third"]);
    expect(await tabToSelector(reader, ".probe-second", { limit: 6 })).toEqual([
      "probe-second link",
    ]);
    expect(reader.press.mock.calls).toHaveLength(2);
  });

  test("fails with every press's speech and focus once the limit passes", async () => {
    const reader = stubReader(["probe-first", "probe-second", "probe-third"]);
    const error = await tabToSelector(reader, ".probe-third", {
      limit: 2,
    }).catch((failure) => failure);
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe(
      `Tab did not reach .probe-third: ${JSON.stringify([
        {
          speech: ["probe-first link"],
          reached: false,
          active: "A probe-first",
        },
        {
          speech: ["probe-second link"],
          reached: false,
          active: "A probe-second",
        },
      ])}`,
    );
  });
});
