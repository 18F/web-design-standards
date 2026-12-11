// Proves the table row runner names the row at the front of a failing check's
// message and rethrows the same error, and passes a row whose check passes;
// and that the viewport rows set each size before their check and name the
// width in a failure. A stub stands in for the page.
import { describe, expect, test } from "vitest";
import { atEachViewport, forRow } from "./rows.mjs";

describe("table rows", () => {
  test("prefixes a failure with the row label and rethrows the same error", async () => {
    const failure = new Error("Field width");
    const thrown = await forRow("125%", async () => {
      throw failure;
    }).catch((error) => error);
    expect(thrown).toBe(failure);
    expect(thrown.message).toBe("125%: Field width");
  });

  test("resolves once a passing check has run", async () => {
    const ran = [];
    await forRow("200%", async () => ran.push("check"));
    expect(ran).toEqual(["check"]);
  });
});

describe("viewport rows", () => {
  const sizes = [
    { width: 1280, height: 900 },
    { width: 320, height: 800 },
  ];
  // A page that records each viewport size set on it.
  const stubPage = () => {
    const set = [];
    return { set, setViewportSize: async (size) => set.push(size) };
  };

  test("sets each size before its check and gives the check the size", async () => {
    const page = stubPage();
    const checked = [];
    await atEachViewport(page, sizes, async (viewport) => {
      checked.push({ viewport, set: page.set.length });
    });
    expect(page.set).toEqual(sizes);
    expect(checked).toEqual([
      { viewport: sizes[0], set: 1 },
      { viewport: sizes[1], set: 2 },
    ]);
  });

  test("prefixes a failure with the width of the viewport it failed at", async () => {
    const failure = new Error("Status icon contrast");
    const thrown = await atEachViewport(stubPage(), sizes, async (viewport) => {
      if (viewport.width === 320) throw failure;
    }).catch((error) => error);
    expect(thrown).toBe(failure);
    expect(thrown.message).toBe("320px: Status icon contrast");
  });
});
