import { afterEach, describe, expect, test, vi } from "vitest";
import {
  expectEachTabAnnouncesLink,
  expectLinkAnnounced,
  readToLink,
  tabToLink,
} from "./link-walk.mjs";

// Native link walks, not a component accessibility pass. A stub stands in for
// the reader and the page: for the Tab walk, `evaluate` runs the focus check
// against a stubbed document whose focus each Tab moves, and for the cursor
// walk, each cursor action returns a scripted step. Nothing starts Guidepup
// or a browser.
describe("reader link walk", () => {
  const selector = ".probe-link";

  // A reader on a page whose links, matching `selector`, carry `labels`. Focus
  // starts on a before-control, and each Tab moves it to the next link of
  // `stops`, indexes into the links, and returns ["<label> link"].
  const stubReader = (labels, stops = labels.map((label, index) => index)) => {
    const element = (tagName, text) => ({
      tagName,
      id: "",
      textContent: ` ${text} `,
      getAttribute: () => null,
      querySelector: () => null,
    });
    const links = labels.map((label) => element("A", label));
    let focus = element("BUTTON", "Before probe links");
    vi.stubGlobal("document", {
      body: {},
      get activeElement() {
        return focus;
      },
      hasFocus: () => true,
      querySelectorAll: (matched) => (matched === selector ? links : []),
    });
    let presses = 0;
    return {
      commandOf: () => "Tab",
      evaluate: async (fn, arg) => fn(arg),
      press: vi.fn(async () => {
        const stop = stops[presses];
        presses += 1;
        focus = links[stop];
        return [`${labels[stop]} link`];
      }),
    };
  };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("presses Tab index + 1 times and returns the last press's speech", async () => {
    const reader = stubReader(["Probe first", "Probe second", "Probe third"]);
    expect(await tabToLink(reader, 2, "Probe third", { selector })).toEqual([
      "Probe third link",
    ]);
    expect(reader.press.mock.calls).toEqual([["Tab"], ["Tab"], ["Tab"]]);
  });

  test("fails with the failure context and the focus trace when focus lands on another link", async () => {
    const reader = stubReader(
      ["Probe first", "Probe second", "Probe third"],
      [0, 2],
    );
    const error = await tabToLink(reader, 1, "Probe second", {
      selector,
    }).catch((failure) => failure);
    expect(error).toBeInstanceOf(Error);
    const lines = error.message.split("\n");
    expect(lines.slice(0, 3)).toEqual([
      'After Tab, expected focus on link 2, "Probe second".',
      'Heard: ["Probe third link"]',
      'Focus: a "Probe third"',
    ]);
    const trace = [
      { speech: ["Probe first link"], index: 0, label: "Probe first" },
      { speech: ["Probe third link"], index: 2, label: "Probe third" },
    ];
    expect(lines[3]).toMatch(/^Focus trace: /);
    expect(lines[3]).toContain(JSON.stringify(trace));
  });

  test("passes the selector to a custom focused function", async () => {
    const reader = stubReader(["Probe first"]);
    const focused = vi.fn((matched) => ({
      index: 0,
      label: `Logo of ${matched}`,
    }));
    expect(
      await tabToLink(reader, 0, `Logo of ${selector}`, { selector, focused }),
    ).toEqual(["Probe first link"]);
    expect(focused).toHaveBeenCalledExactlyOnceWith(selector);
  });
});

describe("reader Tab walk through links", () => {
  const selector = ".probe-link";
  // Every link label on the page, normalized and longest first.
  const pageLabels = ["probe second", "probe first", "probe third"];

  // A reader on a page whose links, matching `selector`, carry `labels`.
  // Each Tab moves focus to the next link of `stops` and returns `spoken`
  // for it, by default "<label>, link".
  const stubReader = (
    labels,
    {
      stops = labels.map((label, index) => index),
      spoken = (label) => [`${label}, link`],
    } = {},
  ) => {
    const element = (tagName, text) => ({
      tagName,
      id: "",
      textContent: ` ${text} `,
      getAttribute: () => null,
      querySelector: () => null,
    });
    const links = labels.map((label) => element("A", label));
    let focus = element("BUTTON", "Before probe links");
    vi.stubGlobal("document", {
      body: {},
      get activeElement() {
        return focus;
      },
      hasFocus: () => true,
      querySelectorAll: (matched) => (matched === selector ? links : []),
    });
    let presses = 0;
    return {
      commandOf: () => "Tab",
      evaluate: async (fn, arg) => fn(arg),
      press: vi.fn(async () => {
        const stop = stops[presses];
        presses += 1;
        focus = links[stop];
        return spoken(labels[stop]);
      }),
    };
  };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("presses Tab once per label and accepts each press that focuses and announces its link", async () => {
    const labels = ["Probe first", "Probe second", "Probe third"];
    const reader = stubReader(labels);
    await expectEachTabAnnouncesLink(reader, labels, { selector, pageLabels });
    expect(reader.press.mock.calls).toEqual([["Tab"], ["Tab"], ["Tab"]]);
  });

  test("fails on the press whose focus lands on another link, before reading its speech", async () => {
    const labels = ["Probe first", "Probe second", "Probe third"];
    const reader = stubReader(labels, { stops: [0, 2, 1] });
    const error = await expectEachTabAnnouncesLink(reader, labels, {
      selector,
      pageLabels,
    }).catch((failure) => failure);
    expect(error).toBeInstanceOf(Error);
    expect(error.message.split("\n").slice(0, 3)).toEqual([
      'After Tab, expected Tab 2 to focus "Probe second" and announce it as a link.',
      'Heard: ["Probe third, link"]',
      'Focus: a "Probe third"',
    ]);
    expect(error.message).toContain("Focused link after Tab 2. Focus trace: ");
    expect(error.message).toContain(
      JSON.stringify([
        { speech: ["Probe first, link"], index: 0, label: "Probe first" },
        { speech: ["Probe third, link"], index: 2, label: "Probe third" },
      ]),
    );
    expect(reader.press.mock.calls).toHaveLength(2);
  });

  test("requires the further focus properties given of each press's reading", async () => {
    const labels = ["Probe first", "Probe second"];
    const reader = stubReader(labels);
    // A reading that also tells whether the page has focus, which the stub
    // loses once focus reaches the second link.
    const focused = (matched) => ({
      documentFocused:
        document.activeElement.textContent.trim() !== "Probe second",
      index: [...document.querySelectorAll(matched)].indexOf(
        document.activeElement,
      ),
      label: document.activeElement.textContent.trim(),
    });
    await expectEachTabAnnouncesLink(reader, labels, {
      selector,
      pageLabels,
      focused,
    });
    const error = await expectEachTabAnnouncesLink(stubReader(labels), labels, {
      selector,
      pageLabels,
      focused,
      focus: { documentFocused: true },
    }).catch((failure) => failure);
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toMatch(/^After Tab, expected Tab 2 to focus/);
    expect(error.message).toContain("Focused link after Tab 2");
  });

  test("reads the roles given, so a link spoken as a button fails", async () => {
    const labels = ["Probe first"];
    const spoken = () => ["Probe first, link, button"];
    await expectEachTabAnnouncesLink(stubReader(labels, { spoken }), labels, {
      selector,
      pageLabels,
    });
    const roles = [
      ["link", /\blink\b/],
      ["button", /\bbutton\b/],
    ];
    const error = await expectEachTabAnnouncesLink(
      stubReader(labels, { spoken }),
      labels,
      { selector, pageLabels, roles },
    ).catch((failure) => failure);
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toContain("Spoken link role");
  });

  test("fails on a press whose speech names the link without the link role", async () => {
    const labels = ["Probe first", "Probe second"];
    const reader = stubReader(labels, {
      spoken: (label) =>
        label === "Probe second" ? [label] : [`${label}, link`],
    });
    const error = await expectEachTabAnnouncesLink(reader, labels, {
      selector,
      pageLabels,
    }).catch((failure) => failure);
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toMatch(/^After Tab, expected Tab 2 to focus/);
    expect(error.message).toContain("Spoken link role");
  });

  test("fails on a press whose speech names another link", async () => {
    const labels = ["Probe first"];
    const reader = stubReader(labels, {
      spoken: () => ["Probe first, link", "Probe second, link"],
    });
    const error = await expectEachTabAnnouncesLink(reader, labels, {
      selector,
      pageLabels,
    }).catch((failure) => failure);
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toContain("Spoken link role");
  });
});

describe("link announcement", () => {
  // Every link label on the page, longest first.
  const labels = ["probe second link", "probe first link"];

  // A reader whose page cannot be read, so a failure's focus line says so.
  const reader = {
    commandOf: () => "Tab",
    evaluate: async () => {
      throw new Error("no page");
    },
  };

  test("passes speech that names the link and calls it a link", async () => {
    await expectLinkAnnounced(
      reader,
      ["Probe first link, link"],
      "Probe first link",
      {
        labels,
      },
    );
    await expectLinkAnnounced(
      reader,
      ["link", "Probe first link"],
      "Probe first link",
      {
        labels,
      },
    );
  });

  test("fails with the failure context when the role is missing or another link is named", async () => {
    const unnamed = await expectLinkAnnounced(
      reader,
      ["Probe first link"],
      "Probe first link",
      {
        labels,
      },
    ).catch((failure) => failure);
    expect(unnamed).toBeInstanceOf(Error);
    expect(unnamed.message.split("\n").slice(0, 3)).toEqual([
      'After Tab, expected the screen reader to announce "Probe first link" as a link.',
      'Heard: ["Probe first link"]',
      "Focus: unavailable (no page)",
    ]);
    expect(unnamed.message).toContain("Spoken link role");
    await expect(
      expectLinkAnnounced(
        reader,
        ["Probe second link, link"],
        "Probe first link",
        { labels },
      ),
    ).rejects.toThrow('Speech must name "Probe first link" as whole words');
    await expect(
      expectLinkAnnounced(
        reader,
        ["Probe first link, link, Probe second link, link"],
        "Probe first link",
        { labels },
      ),
    ).rejects.toThrow("Spoken link role");
  });
});

describe("reader cursor walk", () => {
  // Every link label on the page, normalized and longest first.
  const labels = ["probe second link", "probe first link"];

  // A reader whose cursor reads `stops` in turn, then nothing, and whose
  // interaction reads ["In group"]. `actions` logs each call in order.
  const stubReader = (stops) => {
    const script = [...stops];
    const actions = [];
    return {
      actions,
      beginBrowse: async () => {
        actions.push("beginBrowse");
      },
      next: async () => {
        actions.push("next");
        return script.shift() ?? [];
      },
      interact: async () => {
        actions.push("interact");
        return ["In group"];
      },
    };
  };

  // Whether the last step speaks a region or list role.
  const awaitsGroup = (steps) =>
    /\b(?:region|list)\b/.test(steps.at(-1).join(" "));

  test("stops at the first step that reads the label and returns the phrases through it with every step", async () => {
    const reader = stubReader([
      ["Before probe links, button"],
      ["Probe first link, link"],
      ["Probe second link, link"],
      ["After probe links, button"],
    ]);
    expect(
      await readToLink(reader, "Probe second link", {
        labels,
        limit: 5,
        awaits: () => false,
      }),
    ).toEqual({
      reached: true,
      phrases: [
        "Before probe links, button",
        "Probe first link, link",
        "Probe second link, link",
      ],
      steps: [
        ["Before probe links, button"],
        ["Probe first link, link"],
        ["Probe second link, link"],
      ],
    });
    expect(reader.actions).toEqual(["beginBrowse", "next", "next", "next"]);
  });

  test("enters the group it stopped on when awaits is true, at most interactions times", async () => {
    const stops = [
      ["Probe region, region"],
      ["list 2 items"],
      ["Probe aside, region"],
      ["Probe first link, link"],
    ];
    const once = stubReader(stops);
    const reading = await readToLink(once, "Probe first link", {
      labels,
      limit: 5,
      awaits: awaitsGroup,
    });
    expect(reading.reached).toBe(true);
    expect(once.actions).toEqual([
      "beginBrowse",
      "next",
      "interact",
      "next",
      "next",
      "next",
    ]);
    expect(reading.steps).toEqual([
      ["Probe region, region"],
      ["In group"],
      ["list 2 items"],
      ["Probe aside, region"],
      ["Probe first link, link"],
    ]);

    const twice = stubReader(stops);
    expect(
      (
        await readToLink(twice, "Probe first link", {
          labels,
          limit: 5,
          awaits: awaitsGroup,
          interactions: 2,
        })
      ).steps,
    ).toEqual([
      ["Probe region, region"],
      ["In group"],
      ["list 2 items"],
      ["In group"],
      ["Probe aside, region"],
      ["Probe first link, link"],
    ]);
    expect(twice.actions).toEqual([
      "beginBrowse",
      "next",
      "interact",
      "next",
      "interact",
      "next",
      "next",
    ]);
  });

  test("returns reached false after limit steps", async () => {
    const reader = stubReader([
      ["Before probe links, button"],
      ["Probe heading, heading level 2"],
      ["Probe first link, link"],
    ]);
    expect(
      await readToLink(reader, "Probe first link", {
        labels,
        limit: 2,
        awaits: () => false,
      }),
    ).toEqual({
      reached: false,
      phrases: ["Before probe links, button", "Probe heading, heading level 2"],
      steps: [
        ["Before probe links, button"],
        ["Probe heading, heading level 2"],
      ],
    });
    expect(reader.actions).toEqual(["beginBrowse", "next", "next"]);
  });
});
