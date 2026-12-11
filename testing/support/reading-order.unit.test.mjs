// Proves the reading order predicates: the accessibility tree order counts
// only first occurrences, and a flow of boxes passes only when each box is
// entirely right of or below the one before it (only below when stacked).
import { describe, expect, test } from "vitest";
import { expectAriaOrder, expectFlowOrder } from "./reading-order.mjs";

const treeLocator = (tree) => ({ ariaSnapshot: async () => tree });

const box = (x, y, width = 100, height = 20) => ({ x, y, width, height });

describe("accessibility tree order", () => {
  test("passes texts whose first occurrences are in order and returns the tree", async () => {
    const tree = '- heading "One"\n- button "One"\n- heading "Two"';
    await expect(
      expectAriaOrder(treeLocator(tree), ['heading "One"', 'heading "Two"']),
    ).resolves.toBe(tree);
  });

  test("rejects a text whose first occurrence comes before the text it follows", async () => {
    await expect(
      expectAriaOrder(treeLocator("- label\n- textbox\n- label"), [
        "textbox",
        "label",
      ]),
    ).rejects.toThrow("label must follow the part before it");
  });

  test("rejects a missing text", async () => {
    await expect(
      expectAriaOrder(treeLocator("- label"), ["hint"]),
    ).rejects.toThrow("hint must follow the part before it");
  });
});

describe("flow order", () => {
  test("passes boxes each right of or below the one before", () => {
    expect(() =>
      expectFlowOrder([box(0, 0), box(100, 0), box(0, 20), box(99.5, 0)], {
        description: "Row",
      }),
    ).not.toThrow();
  });

  test("rejects a box that overlaps the one before and starts inside it", () => {
    expect(() =>
      expectFlowOrder([box(0, 0), box(50, 10)], { description: "Row" }),
    ).toThrow("Row: item 2 is neither right of nor below item 1");
  });

  test("rejects a box shown above and left of the one before", () => {
    expect(() =>
      expectFlowOrder([box(100, 20), box(0, 0)], { description: "Row" }),
    ).toThrow("Row: item 2 is neither right of nor below item 1");
  });

  test("rejects a box to the right when the flow is stacked", () => {
    expect(() =>
      expectFlowOrder([box(0, 0), box(100, 0)], {
        description: "List 1",
        stacked: true,
      }),
    ).toThrow("List 1: item 2 is not below item 1");
  });

  test("reports every problem", () => {
    expect(() =>
      expectFlowOrder([box(0, 40), box(0, 20), box(0, 0)], {
        description: "List 1",
        stacked: true,
      }),
    ).toThrow(
      "List 1: item 2 is not below item 1; List 1: item 3 is not below item 2",
    );
  });
});
