import { afterAll, afterEach, beforeAll, beforeEach } from "vitest";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { fixtureUrl } from "#support/isolation.mjs";
import { assertHostedReader, startReader } from "#support/native/driver.mjs";

// The fixture server and screen reader a native suite runs against. Before the
// file's tests it refuses to run outside a hosted reader runner, then starts
// the server with `startServer`; before each test it starts a fresh reader that
// begins at `sentinelId`, closes that reader after the test even when it
// failed, and closes the server after the file's tests. The returned `reader`
// forwards to the running reader, `server.url` is the fixture server's origin,
// and `open` loads a fixture page in the reader: a variant name, or a query
// such as `{ variant: "default", breakpoint: "wide" }`. `dependencies`
// replaces the hooks, the reader lane and the driver in unit tests.
export function useNativeReader(
  startServer,
  { sentinelId } = {},
  {
    hooks = { beforeAll, afterAll, beforeEach, afterEach },
    lane = process.env.ACCESSIBILITY_NATIVE_READER,
    driver = { assertHostedReader, startReader },
  } = {},
) {
  if (!sentinelId)
    throw new Error(
      "useNativeReader needs a sentinelId: the id of the element each reader starts on",
    );
  const server = useFixtureServer(async () => {
    driver.assertHostedReader(lane);
    return startServer();
  }, hooks);
  let running;
  hooks.beforeEach(async () => {
    running = await driver.startReader(lane, { sentinelId });
  });
  hooks.afterEach(async () => {
    await running?.close();
    running = undefined;
  });
  const reader = new Proxy(
    {},
    {
      get(_target, key) {
        if (!running)
          throw new Error(
            "No native reader is running: use the reader inside a test",
          );
        return running[key];
      },
    },
  );
  const open = (variantOrQuery) =>
    reader.open(
      fixtureUrl(
        server.url,
        typeof variantOrQuery === "string"
          ? { variant: variantOrQuery }
          : variantOrQuery,
      ),
    );
  return { reader, server, open };
}
