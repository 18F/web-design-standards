// Proves the engine refuses an adapter without the exports its fixture
// server reads.
import { createRequire } from "node:module";
import { describe, expect, test } from "vitest";
import { adapter, checkAdapter } from "./adapter.mjs";

const complete = {
  assets: { "/assets/": "build" },
  stylesheets: ["/assets/site.css"],
  scripts: [],
  sassLoadPaths: [],
  componentSelector: (name) => `.${name}`,
  card: { container: "card", body: "card-body" },
};

describe("design-system adapter", () => {
  test("loads the adapter the configuration names", () => {
    expect(adapter.stylesheets).toEqual(["/assets/css/uswds.css"]);
    expect(adapter.componentSelector("checkbox")).toBe(".usa-checkbox");
  });

  // require refuses a module graph with top-level await. This module held
  // the only top-level await in the Windows lanes' graph when every Windows
  // job hung while collecting a test file, so the test keeps it out.
  test("loads without top-level await", () => {
    const loaded = createRequire(import.meta.url)("./adapter.mjs");
    expect(loaded.adapter.stylesheets).toEqual(["/assets/css/uswds.css"]);
  });

  test("accepts a module with every export", () => {
    expect(checkAdapter(complete, "example.mjs")).toBe(complete);
  });

  test("names the first missing or malformed export", () => {
    const without = (name, value) =>
      checkAdapter({ ...complete, [name]: value }, "example.mjs");
    expect(() => without("assets", undefined)).toThrow(
      "The adapter example.mjs must export assets",
    );
    expect(() => without("assets", { "/assets/": 1 })).toThrow(
      "must export assets",
    );
    expect(() => without("stylesheets", "/site.css")).toThrow(
      "must export stylesheets, a list of strings",
    );
    expect(() => without("scripts", undefined)).toThrow("must export scripts");
    expect(() => without("sassLoadPaths", [1])).toThrow(
      "must export sassLoadPaths",
    );
    expect(() => without("componentSelector", ".x")).toThrow(
      "must export componentSelector",
    );
    expect(() => without("card", { container: "card" })).toThrow(
      "must export card",
    );
    expect(() =>
      without("card", { ...complete.card, containerStyle: ["margin:0"] }),
    ).toThrow("must export card.containerStyle");
  });
});
