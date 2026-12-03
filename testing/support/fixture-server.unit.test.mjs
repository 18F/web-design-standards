import { spawn } from "node:child_process";
import { mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, test } from "vitest";
import {
  runFixtureServerCli,
  useFixtureServer,
} from "#support/fixture-server.mjs";

// Records the hooks a helper registers, so a test can run them in order.
function recordHooks() {
  const registered = { beforeAll: [], afterAll: [] };
  return {
    registered,
    hooks: {
      beforeAll: (hook) => registered.beforeAll.push(hook),
      afterAll: (hook) => registered.afterAll.push(hook),
    },
  };
}

function fakeServer(url = "http://127.0.0.1:1") {
  const server = {
    url,
    closed: 0,
    close: async () => {
      server.closed += 1;
    },
  };
  return server;
}

describe("fixture server hooks", () => {
  test("starts the server once before the tests and closes it after them", async () => {
    const { registered, hooks } = recordHooks();
    const server = fakeServer();
    let starts = 0;
    const handle = useFixtureServer(async () => {
      starts += 1;
      return server;
    }, hooks);
    expect(registered.beforeAll).toHaveLength(1);
    expect(registered.afterAll).toHaveLength(1);
    expect(starts).toBe(0);

    await registered.beforeAll[0]();
    expect(starts).toBe(1);
    expect(handle.url).toBe(server.url);

    await registered.afterAll[0]();
    expect(server.closed).toBe(1);
  });

  test("fails to read the url before the server starts", () => {
    const { hooks } = recordHooks();
    const handle = useFixtureServer(async () => fakeServer(), hooks);
    expect(() => handle.url).toThrow(/fixture server has not started/);
  });

  test("closes nothing when the server never started", async () => {
    const { registered, hooks } = recordHooks();
    useFixtureServer(async () => {
      throw new Error("build missing");
    }, hooks);
    await expect(registered.beforeAll[0]()).rejects.toThrow("build missing");
    await expect(registered.afterAll[0]()).resolves.toBeUndefined();
  });
});

describe("fixture server command line", () => {
  test("does nothing when the module is imported rather than run", async () => {
    let starts = 0;
    await runFixtureServerCli("file:///not-the-running-script.mjs", () => {
      starts += 1;
    });
    expect(starts).toBe(0);
  });

  test("prints the url when run and closes the server on a SIGTERM sent as soon as it prints", async () => {
    // Node reports the main module by its real path, and macOS links the
    // temporary directory elsewhere.
    const directory = await realpath(
      await mkdtemp(path.join(tmpdir(), "fixture-cli-")),
    );
    try {
      const script = path.join(directory, "fixture.mjs");
      const support = new URL("./fixture-server.mjs", import.meta.url).href;
      await writeFile(
        script,
        // The script sends itself SIGTERM the moment the url is written, the
        // earliest a caller that waits for the url can stop the server; on
        // the GitHub Linux runner a caller's signal arrived that early. The
        // interval stands in for the listening socket that keeps a real
        // server's process alive, and the write is synchronous because the
        // CLI exits as soon as the server closes.
        `import { writeSync } from "node:fs";
import { runFixtureServerCli } from ${JSON.stringify(support)};
const write = process.stdout.write.bind(process.stdout);
process.stdout.write = (chunk, ...rest) => {
  const written = write(chunk, ...rest);
  if (String(chunk).startsWith("http://")) process.kill(process.pid, "SIGTERM");
  return written;
};
await runFixtureServerCli(import.meta.url, async () => {
  const listening = setInterval(() => {}, 1000);
  return {
    url: "http://127.0.0.1:9",
    close: async () => {
      clearInterval(listening);
      writeSync(1, "closed\\n");
    },
  };
});
`,
      );
      const child = spawn(process.execPath, [script]);
      let output = "";
      child.stdout.on("data", (chunk) => {
        output += chunk;
      });
      const exit = await new Promise((resolve) => {
        child.on("close", (code, signal) => resolve({ code, signal }));
      });
      expect({ output, ...exit }).toEqual({
        output: "http://127.0.0.1:9\nclosed\n",
        code: 0,
        signal: null,
      });
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
