import { describe, expect, test } from "vitest";
import { readUntil } from "./cursor-walk.mjs";

// The native cursor walk, not a component accessibility pass. A stub stands
// in for the reader: each cursor action returns a scripted step. Nothing
// starts Guidepup or a browser.
describe("reader cursor walk", () => {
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

  // A reading that reaches the first step speaking `text`: the phrases
  // through that step and the step itself.
  const readingOf = (text) => (steps) => {
    const index = steps.findIndex((step) =>
      step.some((spoken) => spoken.includes(text)),
    );
    return index === -1
      ? { reached: false, phrases: steps.flat() }
      : {
          reached: true,
          phrases: steps.slice(0, index + 1).flat(),
          step: steps[index],
        };
  };

  // Whether the last step speaks a region or list role.
  const awaitsGroup = (steps) =>
    /\b(?:region|list)\b/.test(steps.at(-1).join(" "));

  test("stops at the first step the reading reaches and returns it with every step", async () => {
    const reader = stubReader([
      ["Before probe, button"],
      ["Probe heading, heading level 2"],
      ["Probe text"],
      ["After probe, button"],
    ]);
    expect(
      await readUntil(reader, readingOf("Probe text"), {
        limit: 5,
        awaits: () => false,
      }),
    ).toEqual({
      reached: true,
      phrases: [
        "Before probe, button",
        "Probe heading, heading level 2",
        "Probe text",
      ],
      step: ["Probe text"],
      steps: [
        ["Before probe, button"],
        ["Probe heading, heading level 2"],
        ["Probe text"],
      ],
    });
    expect(reader.actions).toEqual(["beginBrowse", "next", "next", "next"]);
  });

  test("enters the group it stopped on when awaits is true, at most interactions times", async () => {
    const stops = [
      ["Probe region, region"],
      ["list 2 items"],
      ["Probe aside, region"],
      ["Probe text"],
    ];
    const once = stubReader(stops);
    const reading = await readUntil(once, readingOf("Probe text"), {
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
      ["Probe text"],
    ]);

    const twice = stubReader(stops);
    expect(
      (
        await readUntil(twice, readingOf("Probe text"), {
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
      ["Probe text"],
    ]);

    const every = stubReader(stops);
    expect(
      (
        await readUntil(every, readingOf("Probe text"), {
          limit: 5,
          awaits: awaitsGroup,
          interactions: Infinity,
        })
      ).steps,
    ).toEqual([
      ["Probe region, region"],
      ["In group"],
      ["list 2 items"],
      ["In group"],
      ["Probe aside, region"],
      ["In group"],
      ["Probe text"],
    ]);
  });

  test("reads the group's step before the next cursor step", async () => {
    const reader = stubReader([["list 2 items"], ["Probe text"]]);
    const inGroup = (steps) => ({
      reached: steps.at(-1).includes("In group"),
      phrases: steps.flat(),
    });
    const reading = await readUntil(reader, inGroup, {
      limit: 3,
      awaits: awaitsGroup,
    });
    expect(reading).toEqual({
      reached: true,
      phrases: ["list 2 items", "In group"],
      steps: [["list 2 items"], ["In group"]],
    });
    expect(reader.actions).toEqual(["beginBrowse", "next", "interact"]);
  });

  test("takes every step without entering a group when awaits is left out", async () => {
    const reader = stubReader([
      ["Probe region, region"],
      ["list 2 items"],
      ["Probe text"],
    ]);
    const reading = await readUntil(reader, readingOf("Probe text"), {
      limit: 5,
    });
    expect(reading.reached).toBe(true);
    expect(reading.steps).toEqual([
      ["Probe region, region"],
      ["list 2 items"],
      ["Probe text"],
    ]);
    expect(reader.actions).toEqual(["beginBrowse", "next", "next", "next"]);
  });

  test("returns the reading of every step, reached false, after limit steps", async () => {
    const reader = stubReader([
      ["Before probe, button"],
      ["Probe heading, heading level 2"],
      ["Probe text"],
    ]);
    expect(
      await readUntil(reader, readingOf("Probe text"), {
        limit: 2,
        awaits: () => false,
      }),
    ).toEqual({
      reached: false,
      phrases: ["Before probe, button", "Probe heading, heading level 2"],
      steps: [["Before probe, button"], ["Probe heading, heading level 2"]],
    });
    expect(reader.actions).toEqual(["beginBrowse", "next", "next"]);
  });
});
