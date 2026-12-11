import { describe, expect, test } from "vitest";
import { useNativeReader } from "#support/native/lifecycle.mjs";

const origin = "http://127.0.0.1:1";

// A native suite's lifecycle with recorded hooks and a fake driver and server,
// so a test can run the hooks in Vitest's order and read what each one did.
function nativeLifecycle({
  assertHostedReader = () => {},
  readerOptions = { sentinelId: "before-widget" },
} = {}) {
  const events = [];
  const registered = {};
  const hooks = Object.fromEntries(
    ["beforeAll", "afterAll", "beforeEach", "afterEach"].map((name) => [
      name,
      (hook) => {
        registered[name] = [...(registered[name] ?? []), hook];
      },
    ]),
  );
  const run = async (name) => {
    for (const hook of registered[name] ?? []) await hook();
  };
  const driver = {
    assertHostedReader: (lane) => {
      events.push(["assert", lane]);
      assertHostedReader(lane);
    },
    startReader: async (lane, options) => {
      events.push(["start reader", lane, options]);
      return {
        open: async (url) => events.push(["open", url]),
        press: async (key) => [`pressed ${key}`],
        close: async () => events.push(["close reader"]),
      };
    },
  };
  const startServer = async () => {
    events.push(["start server"]);
    return { url: origin, close: async () => events.push(["close server"]) };
  };
  const native = useNativeReader(startServer, readerOptions, {
    hooks,
    lane: "macos-voiceover",
    driver,
  });
  return { native, events, registered, run };
}

describe("native reader lifecycle", () => {
  test("registers one hook of each kind and runs nothing until the hooks run", () => {
    const { events, registered } = nativeLifecycle();
    expect(Object.keys(registered).sort()).toEqual([
      "afterAll",
      "afterEach",
      "beforeAll",
      "beforeEach",
    ]);
    for (const hooks of Object.values(registered))
      expect(hooks).toHaveLength(1);
    expect(events).toEqual([]);
  });

  test("checks the runner before starting the server and starts a reader for each test", async () => {
    const { native, events, run } = nativeLifecycle();
    await run("beforeAll");
    expect(native.server.url).toBe(origin);
    await run("beforeEach");
    expect(await native.reader.press("Tab")).toEqual(["pressed Tab"]);
    await run("afterEach");
    await run("beforeEach");
    await run("afterEach");
    await run("afterAll");
    expect(events).toEqual([
      ["assert", "macos-voiceover"],
      ["start server"],
      ["start reader", "macos-voiceover", { sentinelId: "before-widget" }],
      ["close reader"],
      ["start reader", "macos-voiceover", { sentinelId: "before-widget" }],
      ["close reader"],
      ["close server"],
    ]);
  });

  test("refuses a suite that names no element for the reader to start on", () => {
    expect(() => nativeLifecycle({ readerOptions: {} })).toThrow(
      "useNativeReader needs a sentinelId",
    );
    expect(() =>
      nativeLifecycle({ readerOptions: { sentinelId: "" } }),
    ).toThrow("useNativeReader needs a sentinelId");
  });

  test("never starts the server outside a hosted reader runner", async () => {
    const { events, run } = nativeLifecycle({
      assertHostedReader: () => {
        throw new Error("not a hosted runner");
      },
    });
    await expect(run("beforeAll")).rejects.toThrow("not a hosted runner");
    await run("afterAll");
    expect(events).toEqual([["assert", "macos-voiceover"]]);
  });

  test("closes nothing after a test whose reader never started", async () => {
    const { events, run } = nativeLifecycle();
    await run("beforeAll");
    await run("afterEach");
    expect(events).toEqual([["assert", "macos-voiceover"], ["start server"]]);
  });

  test("refuses reader use when no reader is running", async () => {
    const { native, run } = nativeLifecycle();
    expect(() => native.reader.press).toThrow(/No native reader is running/);
    await run("beforeAll");
    await run("beforeEach");
    await run("afterEach");
    expect(() => native.reader.press).toThrow(/No native reader is running/);
  });

  test("opens a variant by name or a page query in the running reader", async () => {
    const { native, events, run } = nativeLifecycle();
    await run("beforeAll");
    await run("beforeEach");
    await native.open("tile");
    await native.open({ variant: "default", breakpoint: "wide" });
    expect(events.filter(([event]) => event === "open")).toEqual([
      ["open", `${origin}/?variant=tile`],
      ["open", `${origin}/?variant=default&breakpoint=wide`],
    ]);
  });
});
