// Proves the focus ring paint check finds a ring on every side where the
// outline's width and offset place it, names a missing side, and expects the
// ring blended by the control's own opacity. Also proves the line end check
// finds a ring merged around a wrapped link's lines, skips a zero-width line
// box and names the line end the ring leaves unpainted, and that the icon
// button paint check tells a downward chevron from an X and refuses an unknown
// shape.
import { describe, expect, test } from "vitest";
import { PNG } from "pngjs";
import {
  expectFocusPaintedOnFocused,
  expectFocusRingPainted,
  expectIconButtonPaint,
} from "./color.mjs";

const white = [255, 255, 255];
const blue = [0, 94, 162];
const box = { x: 20, y: 20, width: 40, height: 30 };
const outlineWidth = 2;
// The check clips 6px around a 2px ring with no offset.
const clipInset = 6;

// A white screenshot of the clip with a 2px ring just outside the box on the
// listed sides.
function screenshot(color, sides = ["top", "bottom", "left", "right"]) {
  const png = new PNG({
    width: box.width + 2 * clipInset,
    height: box.height + 2 * clipInset,
  });
  const left = clipInset;
  const top = clipInset;
  const right = left + box.width;
  const bottom = top + box.height;
  const bands = {
    top: [left - outlineWidth, top - outlineWidth, right + outlineWidth, top],
    bottom: [
      left - outlineWidth,
      bottom,
      right + outlineWidth,
      bottom + outlineWidth,
    ],
    left: [left - outlineWidth, top, left, bottom],
    right: [right, top, right + outlineWidth, bottom],
  };
  for (let y = 0; y < png.height; y += 1)
    for (let x = 0; x < png.width; x += 1) {
      const inRing = sides.some((side) => {
        const [x0, y0, x1, y1] = bands[side];
        return x >= x0 && x < x1 && y >= y0 && y < y1;
      });
      const offset = (y * png.width + x) * 4;
      png.data.set([...(inRing ? color : white), 255], offset);
    }
  return PNG.sync.write(png);
}

function fakeFocusedControl(bytes, { opacity = 1 } = {}) {
  const locator = {
    evaluate: async () => ({
      active: true,
      color: `rgb(${blue.join(", ")})`,
      style: "solid",
      width: outlineWidth,
      offset: 0,
      opacity,
      box,
    }),
  };
  const page = { screenshot: async () => bytes };
  return { locator, page };
}

describe("focus ring paint", () => {
  test("passes a ring painted on all four sides", async () => {
    const { locator, page } = fakeFocusedControl(screenshot(blue));
    await expectFocusRingPainted(page, locator);
  });

  test("names the side a ring leaves unpainted", async () => {
    const { locator, page } = fakeFocusedControl(
      screenshot(blue, ["top", "bottom", "right"]),
    );
    await expect(expectFocusRingPainted(page, locator)).rejects.toThrow(
      "The left side of the focus ring must be visible in screenshot pixels",
    );
  });

  test("expects the ring blended by the control's opacity", async () => {
    const blended = blue.map((channel, index) =>
      Math.round(channel * 0.5 + white[index] * 0.5),
    );
    const half = { opacity: 0.5 };
    const faded = fakeFocusedControl(screenshot(blended), half);
    await expectFocusRingPainted(faded.page, faded.locator);
    const opaque = fakeFocusedControl(screenshot(blue), half);
    await expect(
      expectFocusRingPainted(opaque.page, opaque.locator),
    ).rejects.toThrow("side of the focus ring must be visible");
  });
});

// A link wrapped onto two lines, the first starting to the right of the
// second, and a zero-width line box at the end of the line before it, where
// no ring is painted.
const wrappedLines = [
  { x: 40, y: 10, width: 60, height: 20 },
  { x: 10, y: 30, width: 50, height: 20 },
];
const emptyLine = { x: 116, y: 10, width: 0, height: 20 };

// A white screenshot with a 2px ring in `color` just outside each wrapped
// line on every side, except the side `gap` names as `[line, side]`.
function wrappedScreenshot(color, gap = []) {
  const png = new PNG({ width: 120, height: 60 });
  const ringAt = (x, y) =>
    wrappedLines.some((line, index) => {
      const right = line.x + line.width;
      const bottom = line.y + line.height;
      const bands = {
        top: [
          line.x - outlineWidth,
          line.y - outlineWidth,
          right + outlineWidth,
          line.y,
        ],
        bottom: [
          line.x - outlineWidth,
          bottom,
          right + outlineWidth,
          bottom + outlineWidth,
        ],
        left: [line.x - outlineWidth, line.y, line.x, bottom],
        right: [right, line.y, right + outlineWidth, bottom],
      };
      return Object.entries(bands).some(
        ([side, [x0, y0, x1, y1]]) =>
          !(gap[0] === index && gap[1] === side) &&
          x >= x0 &&
          x < x1 &&
          y >= y0 &&
          y < y1,
      );
    });
  for (let y = 0; y < png.height; y += 1)
    for (let x = 0; x < png.width; x += 1)
      png.data.set(
        [...(ringAt(x, y) ? color : white), 255],
        (y * png.width + x) * 4,
      );
  return PNG.sync.write(png);
}

function fakeFocusedLink(bytes) {
  return {
    evaluate: async () => ({
      box: { x: 10, y: 10, width: 106, height: 40 },
      lines: [emptyLine, ...wrappedLines],
      color: `rgb(${blue.join(", ")})`,
      width: outlineWidth,
      style: "solid",
      offset: 0,
      label: "Probe link",
      description: 'a "Probe link"',
    }),
    screenshot: async () => bytes,
  };
}

describe("focus ring at line ends", () => {
  const before = wrappedScreenshot(white);

  test("passes a ring at every line end and skips a zero-width line box", async () => {
    const page = fakeFocusedLink(wrappedScreenshot(blue));
    await expectFocusPaintedOnFocused(page, before, { lineEnds: true });
  });

  test("names the line end the ring leaves unpainted", async () => {
    const page = fakeFocusedLink(wrappedScreenshot(blue, [1, "left"]));
    await expect(
      expectFocusPaintedOnFocused(page, before, { lineEnds: true }),
    ).rejects.toThrow(
      'Line 2 of "Probe link" must show the focus ring at its left end',
    );
  });

  test("refuses lineEnds with eachLine", async () => {
    const page = fakeFocusedLink(wrappedScreenshot(blue));
    await expect(
      expectFocusPaintedOnFocused(page, before, {
        lineEnds: true,
        eachLine: true,
      }),
    ).rejects.toThrow("Pass either lineEnds or eachLine, not both");
  });
});

// A 24px white button screenshot with black ink at the listed points.
function iconScreenshot(points) {
  const png = new PNG({ width: 24, height: 24 });
  png.data.fill(255);
  for (const [x, y] of points) png.data.set([0, 0, 0, 255], (y * 24 + x) * 4);
  return PNG.sync.write(png);
}

// A 2px tall V from (6, 9) down to (12, 15) and back up to (18, 9).
const chevronInk = Array.from({ length: 13 }, (_, index) => {
  const x = 6 + index;
  const y = 15 - Math.abs(x - 12);
  return [
    [x, y],
    [x, y + 1],
  ];
}).flat();

// Two 2px wide diagonals crossing between (6, 6) and (17, 17).
const crossInk = Array.from({ length: 12 }, (_, index) => [
  [6 + index, 6 + index],
  [7 + index, 6 + index],
  [17 - index, 6 + index],
  [16 - index, 6 + index],
]).flat();

function fakeIconButton(bytes) {
  const button = {
    measured: false,
    evaluate: async () => {
      button.measured = true;
      return {
        backgroundImage: 'url("icon.svg")',
        maskImage: "none",
        foreground: "rgb(0, 0, 0)",
        opacity: 1,
        box: { x: 0, y: 0, width: 24, height: 24 },
      };
    },
  };
  const page = { screenshot: async () => bytes };
  return { button, page };
}

describe("icon button paint", () => {
  test("passes a downward chevron and an X drawn as named", async () => {
    const chevron = fakeIconButton(iconScreenshot(chevronInk));
    await expectIconButtonPaint(chevron.page, chevron.button, {
      shape: "chevron-down",
    });
    const cross = fakeIconButton(iconScreenshot(crossInk));
    await expectIconButtonPaint(cross.page, cross.button, { shape: "x" });
  });

  test("refuses ink that does not form the named shape", async () => {
    const chevron = fakeIconButton(iconScreenshot(chevronInk));
    await expect(
      expectIconButtonPaint(chevron.page, chevron.button, { shape: "x" }),
    ).rejects.toThrow("Icon pixels must form a clear X");
    const cross = fakeIconButton(iconScreenshot(crossInk));
    await expect(
      expectIconButtonPaint(cross.page, cross.button, {
        shape: "chevron-down",
      }),
    ).rejects.toThrow("Icon pixels must form a downward chevron");
  });

  test("refuses an unknown shape before measuring the button", async () => {
    const { button, page } = fakeIconButton(iconScreenshot(chevronInk));
    await expect(
      expectIconButtonPaint(page, button, { shape: "chevron" }),
    ).rejects.toThrow("Unknown icon shape: chevron");
    expect(button.measured).toBe(false);
  });
});
