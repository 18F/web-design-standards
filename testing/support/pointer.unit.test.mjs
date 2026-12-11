// Proves the mouse click helper scrolls before it measures, clicks the middle
// of the box and refuses an element that is not rendered, the press helper
// checks between press and release and releases where asked, and the label
// check reads visible labels and button text and names buttons in accessible
// name order.
import { describe, expect, test } from "vitest";
import {
  clickCenter,
  expectLabelsInNames,
  pressAndRelease,
} from "./pointer.mjs";

function fakePointer(box) {
  const calls = [];
  const locator = {
    scrollIntoViewIfNeeded: async () => calls.push("scroll"),
    boundingBox: async () => {
      calls.push("measure");
      return box;
    },
  };
  const page = {
    mouse: { click: async (x, y) => calls.push(`click ${x},${y}`) },
  };
  return { calls, locator, page };
}

describe("click center", () => {
  test("scrolls the target into view, then clicks the middle of its box", async () => {
    const { calls, locator, page } = fakePointer({
      x: 10,
      y: 20,
      width: 30,
      height: 11,
    });
    await clickCenter(page, locator);
    expect(calls).toEqual(["scroll", "measure", "click 25,25.5"]);
  });

  test("rejects a target with no box and clicks nothing", async () => {
    const { calls, locator, page } = fakePointer(null);
    await expect(clickCenter(page, locator)).rejects.toThrow(
      "must be rendered",
    );
    expect(calls).toEqual(["scroll", "measure"]);
  });
});

function fakePress(box) {
  const calls = [];
  const locator = {
    boundingBox: async () => {
      calls.push("measure");
      return box;
    },
  };
  const page = {
    mouse: {
      move: async (x, y) => calls.push(`move ${x},${y}`),
      down: async () => calls.push("down"),
      up: async () => calls.push("up"),
    },
  };
  const pending = async () => calls.push("pending");
  return { calls, locator, page, pending };
}

describe("press and release", () => {
  test("checks between press and release on the middle of the target", async () => {
    const { calls, locator, page, pending } = fakePress({
      x: 10,
      y: 20,
      width: 30,
      height: 11,
    });
    await pressAndRelease(page, locator, false, pending);
    expect(calls).toEqual(["measure", "move 25,25.5", "down", "pending", "up"]);
  });

  test("moves to the page corner before releasing outside", async () => {
    const { calls, locator, page, pending } = fakePress({
      x: 10,
      y: 20,
      width: 30,
      height: 11,
    });
    await pressAndRelease(page, locator, true, pending);
    expect(calls).toEqual([
      "measure",
      "move 25,25.5",
      "down",
      "pending",
      "move 1,1",
      "up",
    ]);
  });

  test("rejects a target with no box and presses nothing", async () => {
    const { calls, locator, page, pending } = fakePress(null);
    await expect(
      pressAndRelease(page, locator, false, pending),
    ).rejects.toThrow("must be rendered");
    expect(calls).toEqual(["measure"]);
  });
});

function fakeLabels(counts, buttons, texts = {}) {
  const page = {
    getByRole: (role, { name }) => ({
      count: async () => (role === "textbox" ? (counts[name] ?? 0) : 0),
    }),
  };
  const ownerDocument = {
    getElementById: (id) => (id in texts ? { textContent: texts[id] } : null),
  };
  const button = ({ text, label = null, labelledBy = null }) => ({
    innerText: text,
    ownerDocument,
    getAttribute: (attribute) =>
      ({ "aria-label": label, "aria-labelledby": labelledBy })[attribute] ??
      null,
  });
  const locator = {
    evaluateAll: async (callback) => callback(buttons.map(button)),
  };
  return { page, locator };
}

describe("labels in names", () => {
  test("accepts named fields and button names that contain their text", async () => {
    const { page, locator } = fakeLabels({ "Event date": 1 }, [
      { text: "15", label: "15 June 2026 Monday" },
      { text: " June ", label: "June. Select a month." },
      { text: "", label: "Navigate forward one month" },
      { text: "2026" },
    ]);
    await expectLabelsInNames(page, {
      fields: ["Event date"],
      buttons: locator,
    });
  });

  test("rejects a field that its visible label does not name", async () => {
    const { page, locator } = fakeLabels({}, []);
    await expect(
      expectLabelsInNames(page, { fields: ["Event date"], buttons: locator }),
    ).rejects.toThrow('Fields named with "Event date"');
  });

  test("rejects a button whose name lacks its visible text", async () => {
    const { page, locator } = fakeLabels({ "Event date": 1 }, [
      { text: "15", label: "Monday" },
    ]);
    await expect(
      expectLabelsInNames(page, { fields: ["Event date"], buttons: locator }),
    ).rejects.toThrow('"Monday" lacks "15"');
  });

  test("reads the aria-labelledby text before aria-label and the text", async () => {
    const { page, locator } = fakeLabels(
      { "Event date": 1 },
      [
        { text: "15", label: "15 June", labelledBy: "weekday month" },
        { text: "June", label: "June. Select a month.", labelledBy: "missing" },
      ],
      { weekday: " Monday\n", month: "June" },
    );
    await expect(
      expectLabelsInNames(page, { fields: ["Event date"], buttons: locator }),
    ).rejects.toThrow(/Problems: "Monday June" lacks "15"(?!;)/);
  });
});
