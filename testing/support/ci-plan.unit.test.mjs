// Proves the CI plan picks each lane's components from the test files.
import { describe, expect, test } from "vitest";
import { componentTestFile, plan } from "./ci-plan.mjs";

const files = [
  "testing/components/usa-checkbox/keyboard.test.mjs",
  "testing/components/usa-checkbox/markup.unit.test.mjs",
  "testing/components/usa-checkbox/screen-reader.native.test.mjs",
  "testing/components/usa-checkbox/high-contrast.windows.test.mjs",
  "testing/components/usa-layout-grid/resize.zoom.test.mjs",
  "testing/components/usa-list/text-zoom.firefox.test.mjs",
  "testing/components/usa-list/screen-reader.native.test.mjs",
  "testing/components/usa-radio/markup.unit.test.mjs",
  "testing/components/usa-checkbox/fixture.mjs",
];
const everyPair = [
  { component: "checkbox", reader: "macos-voiceover" },
  { component: "checkbox", reader: "windows-nvda" },
  { component: "list", reader: "macos-voiceover" },
  { component: "list", reader: "windows-nvda" },
];

describe("ci plan", () => {
  test("gives each lane every component with tests for it", () => {
    expect(plan({ files })).toEqual({
      browser: ["checkbox", "layout-grid", "list"],
      screenReader: everyPair,
      windowsContrast: ["checkbox"],
    });
  });

  test("narrows every lane to the requested components", () => {
    expect(plan({ files, requested: ["list", "layout-grid"] })).toEqual({
      browser: ["layout-grid", "list"],
      screenReader: everyPair.slice(2),
      windowsContrast: [],
    });
  });

  test("reads components under any configured root and prefix", () => {
    const match = (components, file) =>
      file.match(componentTestFile(components))?.slice(1, 3);
    expect(
      match({ root: "src/ui", prefix: "" }, "src/ui/menu/keys.touch.test.mjs"),
    ).toEqual(["menu", "touch"]);
    expect(
      match({ root: "a.b", prefix: "x+" }, "a.b/x+tabs/keys.test.mjs"),
    ).toEqual(["tabs", undefined]);
    expect(
      match({ root: "a.b", prefix: "x+" }, "aXb/xxtabs/keys.test.mjs"),
    ).toBeUndefined();
  });

  test("refuses a requested component without tests", () => {
    expect(() => plan({ files, requested: ["radio"] })).toThrow(
      "No tests for requested components: radio",
    );
  });
});
