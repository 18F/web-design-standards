import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { isTrustedRepository, root } from "#support/harness-config.mjs";
import { normalize } from "#support/native/speech.mjs";

// The reviewed Aloud source. The screen reader jobs check this commit out into
// ALOUD_DIRECTORY under the project root, and loadAloud refuses anything else.
export const ALOUD_REPOSITORY = "IRS-Public/aloud";
export const ALOUD_COMMIT = "ed5130a52febba955b471c4326cfad3b08d71fe5";
export const ALOUD_DIRECTORY = ".native-tools/aloud";
export const READERS = {
  "windows-nvda": { platform: "win32", name: "NVDA" },
  "macos-voiceover": { platform: "darwin", name: "VoiceOver" },
};

// Validation tests submit the form and then walk back to the field, so they
// get more time than the native project's 180 second default.
export const validationTestTimeout = 240000;

let timedOutNativeOperation = false;
// How often the fixture sentinel is focused after a page opens, and the pause
// between tries, before the lane reports that the fixture never got focus.
const SENTINEL_FOCUS_ATTEMPTS = 4;
// How many times a page is opened when VoiceOver's cursor cannot be put on
// the sentinel afterwards (see open()).
const OPEN_PASSES = 2;
const SENTINEL_FOCUS_RETRY_PAUSE_MS = 250;
// Every reader command and the settle around a page open run under these.
const COMMAND_TIMEOUT_MS = 20000;
const OPEN_TIMEOUT_MS = 40000;

// Never start a reader or change accessibility settings on a developer's Mac.
// The repository must be one the harness configuration trusts; an empty list
// trusts none. Unit tests pass `env` and `platform` in place of the process's.
export function assertHostedReader(
  lane,
  { env = process.env, platform = process.platform } = {},
) {
  if (!READERS[lane] || READERS[lane].platform !== platform) {
    throw new Error(
      "Set ACCESSIBILITY_NATIVE_READER to the reader for this operating system",
    );
  }
  if (
    env.GITHUB_ACTIONS !== "true" ||
    env.RUNNER_ENVIRONMENT !== "github-hosted" ||
    env.NATIVE_DESKTOP_ALLOWED !== "1" ||
    !isTrustedRepository(env.GITHUB_REPOSITORY)
  ) {
    throw new Error(
      "Native accessibility tests require an explicitly enabled, disposable GitHub runner in a trusted repository",
    );
  }
}

async function deadline(operation, milliseconds, description) {
  let timer;
  try {
    return await Promise.race([
      operation,
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          // The underlying Guidepup/OS action cannot be cancelled here.
          // Keep this worker from starting another reader after a timeout.
          timedOutNativeOperation = true;
          reject(new Error(`${description} timed out`));
        }, milliseconds);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

const delay = (milliseconds) =>
  new Promise((done) => setTimeout(done, milliseconds));

function speechLog(phrases) {
  if (
    !Array.isArray(phrases) ||
    !phrases.every((phrase) => typeof phrase === "string")
  ) {
    throw new Error(
      "The screen reader did not return a valid spoken phrase log",
    );
  }
  return [...phrases];
}

// The captures a reader hands its tests, each with failure context: the
// command's name, the speech the settle before it discarded (after a silent
// settle Guidepup can repeat the previous phrase, so this is context, not
// proof of late speech) and, on VoiceOver, the item under the cursor when
// the capture ended. Both Aloud drivers settle before their own commands
// and key that context by the array they returned, so it is read before
// the harness copies the log.
export function captureLog(driver) {
  const settledBefore = new WeakMap();
  const cursorAfter = new WeakMap();
  const commandOf = new WeakMap();
  return {
    capture: async (name, command) => {
      const returned = await command();
      const context = driver.context(returned);
      const phrases = speechLog(returned);
      commandOf.set(phrases, name);
      settledBefore.set(phrases, context?.settled ?? []);
      if (context?.cursor !== undefined)
        cursorAfter.set(phrases, context.cursor);
      return phrases;
    },
    settledBefore: (phrases) => settledBefore.get(phrases),
    cursorAfter: (phrases) => cursorAfter.get(phrases),
    commandOf: (phrases) => commandOf.get(phrases),
  };
}

// Whether a VoiceOver cursor item names the sentinel the page opened on: the
// sentinel's text inside the item, which adds the role, such as "Before site
// alerts button". A sentinel without text is never matched.
export const namesSentinel = (item, name) =>
  normalize(name ?? "") !== "" &&
  normalize(item ?? "").includes(normalize(name));

// Guidepup's press has key codes for letters, digits, named keys and a
// platform-specific handful of punctuation (NVDA has none for "/" or ";",
// neither reader one for ":"), and it silently sends nothing for a character
// outside its table. The driver types every single character that is not a
// letter or digit through the reader's type command, one path on both
// readers. A character AppleScript or SendKeys treats specially, such as a
// backslash or a bracket, has no test and no handling.
export const isTypedCharacter = (key) =>
  key.length === 1 && !/^[A-Za-z0-9]$/.test(key);

// The Aloud modules the lanes drive the readers with, loaded from the pinned
// checkout only: NVDA and its dependency pins, the Safari window and
// VoiceOver drivers, and the VoiceOver runner setup the setup step runs.
export async function loadAloud() {
  const directory = resolve(root, ALOUD_DIRECTORY);
  const revision = execFileSync("git", ["-C", directory, "rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim();
  const dirty = execFileSync(
    "git",
    ["-C", directory, "status", "--porcelain", "--untracked-files=no"],
    { encoding: "utf8" },
  ).trim();
  if (revision !== ALOUD_COMMIT || dirty) {
    throw new Error("Aloud must match the clean, reviewed source pin");
  }
  const load = (file) =>
    // eslint-disable-next-line no-unsanitized/method
    import(pathToFileURL(join(directory, "src/web", file)));
  return {
    nvda: await load("nvda.mjs"),
    dependencies: await load("dependencies.mjs"),
    voiceover: await load("voiceover.mjs"),
    safari: await load("safari.mjs"),
    setup: await load("voiceover-setup.mjs"),
  };
}

export const desktopNeedsRecovery = () => timedOutNativeOperation;

export async function startNvdaReader(aloud, nvda, cleanup) {
  // Register before startup so a partly started reader is also stopped.
  const stop = () => aloud.nvda.stopNvda(nvda);
  cleanup.push(stop);
  try {
    // Aloud's defaults: two attempts of up to a minute each, since the first
    // start on a fresh hosted machine has run past 30 seconds, with 15 more
    // seconds for a timed-out start to settle before its stop.
    return await aloud.nvda.startNvda({ guidepup: { nvda } });
  } catch (error) {
    if (/needs recovery/.test(error.message)) timedOutNativeOperation = true;
    if (/still pending/.test(error.message))
      cleanup.splice(cleanup.indexOf(stop), 1);
    throw error;
  }
}

// NVDA is Aloud's driver, which was ported from this file and carries its
// refinements: it starts NVDA through Guidepup with two attempts, refusing to
// replace an existing session; types text and a lone punctuation character;
// holds one capture open around a key sent through Windows for a timed
// listen; passes the next key to the browser; and, once it has started NVDA,
// waits after a stop for nvda.exe to exit, since the next test refuses to
// start while one runs.
async function windowsDriver(aloud, cleanup) {
  const { chromium } = await aloud.dependencies.webDependency("playwright");
  const browser = await chromium.launch({ headless: false });
  cleanup.push(() => browser.close());
  const context = await browser.newContext({
    locale: "en-US",
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const { nvda } = await aloud.dependencies.webDependency("@guidepup/guidepup");
  const reader = await startNvdaReader(aloud, nvda, cleanup);
  // Each command settles first: NVDA's capture restarts its own one-second
  // wait on each phrase, so Aloud's settle waits a fixed 1.5 seconds inside
  // its own capture, and the capture's context keeps what it discarded.
  const settleFirst = { settle: true };
  const command = (name, argument) =>
    aloud.nvda.nvdaCommand(
      reader,
      name,
      argument,
      COMMAND_TIMEOUT_MS,
      settleFirst,
    );
  return {
    reader,
    context: aloud.nvda.captureContext,
    settle: (action) =>
      aloud.nvda.settleNvda(reader, OPEN_TIMEOUT_MS, { action }),
    goto: async (url) => {
      const response = await page.goto(url);
      if (!response?.ok())
        throw new Error("Component fixture navigation failed");
      await page.bringToFront();
    },
    evaluate: (fn, argument) => page.evaluate(fn, argument),
    press: (key) => command("press", key),
    type: (text) => command("type", text),
    pressAndListen: (key, milliseconds) =>
      aloud.nvda.nvdaListen(
        reader,
        key,
        milliseconds,
        COMMAND_TIMEOUT_MS,
        settleFirst,
      ),
    passNextKey: () =>
      aloud.nvda.nvdaPassNextKey(reader, COMMAND_TIMEOUT_MS, settleFirst),
    next: () => command("next"),
    // NVDA traverses fieldsets directly in browse mode.
    interact: async () => [],
    beginBrowse: () => command("press", "Escape"),
  };
}

// Safari and VoiceOver are Aloud's drivers, which were ported from this file
// and carry its refinements: Aloud opens one Safari window of its own and
// observes it through Apple Events, since Safari WebDriver blocks native keys
// behind an automation glass pane; it starts VoiceOver through Guidepup with
// two attempts, refusing to replace an existing session and stopping at once
// on a machine that refuses Apple events; it settles on VoiceOver's live last
// phrase before each command; it sends Tab as Option+Tab (Safari's key for
// Tabbing to links while the tab-to-links preference is off, which the setup
// step leaves it), types a lone punctuation character and keeps each capture's
// context (the command, the settle's speech, the cursor item) for failures.
// Guidepup mounts its own portable VoiceOver preferences, with hints off, so
// no test may assert hint text.
async function safariDriver(aloud, cleanup) {
  const { voiceover, safari } = aloud;
  const appleScript = (script) =>
    execFileSync("/usr/bin/osascript", ["-e", script], {
      encoding: "utf8",
      timeout: 15000,
    }).trim();
  const browser = await safari.createSafari().launch();
  const context = await browser.newContext();
  // Closes only the window Aloud opened; Safari itself stays running.
  cleanup.push(() => context.close());
  const page = await context.newPage();
  // The window the suites have always had. Aloud leaves the size to Safari,
  // and macOS fits the window to the hosted display, which is smaller.
  appleScript(
    'tell application "Safari" to set bounds of front window to {0, 0, 1280, 900}',
  );
  const reader = await voiceover.startVoiceOver();
  // Stops Guidepup's reader and then any VoiceOver process this test started.
  cleanup.push(() => voiceover.stopVoiceOver(reader));
  // VoiceOver's cursor normally follows keyboard focus into the web content.
  // Now and then it is left on the web content area itself, after a page
  // open or after a key: VoiceOver announces the area, "<title> web content",
  // every reading command then repeats that announcement, and a key that
  // changes a control's state is not announced at all. Given the page's
  // focus, Aloud reads the cursor before each command and moves it to
  // keyboard focus when it names the web area while the page has a focused
  // element; the command's settle discards the move's speech. A cursor still
  // on the area after the move fails the command, naming both readings.
  // Environment, like the sentinel focus, never a retry of a product check.
  const focus = () =>
    page.evaluate(() => ({
      title: document.title,
      focused: Boolean(
        document.activeElement && document.activeElement !== document.body,
      ),
    }));
  // In the job log, so a failure later in the test shows the move.
  const logged = (phrases) => {
    const move = voiceover.captureContext(phrases)?.cursorMove;
    if (move)
      console.info(
        `VoiceOver cursor moved to keyboard focus before ${voiceover.captureContext(phrases).command}`,
        JSON.stringify(move),
      );
    return phrases;
  };
  const command = async (name, argument) =>
    logged(
      await voiceover.voiceOverCommand(
        reader,
        name,
        argument,
        COMMAND_TIMEOUT_MS,
        { focus },
      ),
    );
  return {
    reader,
    // Aloud settles before each command and keeps the capture's context.
    context: voiceover.captureContext,
    settle: (action) =>
      voiceover.settleVoiceOver(reader, OPEN_TIMEOUT_MS, { action }),
    // Aloud checks the response, marks the shown document and waits for the
    // new one, because Safari returns before it navigates.
    goto: async (url) => {
      const response = await page.goto(url);
      if (!response.ok())
        throw new Error("Component fixture navigation failed");
    },
    evaluate: (fn, argument) => page.evaluate(fn, argument),
    prepareFocus: () => page.bringToFront(),
    // After a page opens VoiceOver's cursor must sit on the focused sentinel.
    // Now and then it stays on the scroll area after the load, VoiceOver's
    // last phrase empty or the web area's announcement, and from there every
    // reading command is silent and no focus change is announced: site alert
    // SA-N01 in run 37509974083 walked its steps that way, with focus on the
    // body, since a cursor moved onto text clears keyboard focus. Focusing
    // the sentinel again, VoiceOver's own move to keyboard focus and entering
    // the scroll area with its interact command never moved the cursor in CI
    // (runs 37514074280 and 37517873775); a second page open did, every time.
    // So the driver only reports whether the cursor names the sentinel, with
    // the reading in the job log when it does not, and open() opens the page
    // again.
    cursorOnSentinel: async (sentinelId) => {
      const name = await page.evaluate(
        (id) => document.getElementById(id)?.textContent ?? "",
        sentinelId,
      );
      // The item under the cursor, VoiceOver's last phrase and the page's
      // focus, each read failure named in place of its value.
      const reading = await voiceover.voiceOverCursor(reader, { focus });
      const aligned = namesSentinel(reading.item, name);
      if (!aligned)
        console.info(
          "VoiceOver cursor not on the sentinel after open",
          JSON.stringify(reading),
        );
      return aligned;
    },
    // Leaves the fixture for a blank page, so the next open is a fresh
    // navigation; see open(). Safari may refuse the script while it leaves.
    leavePage: () =>
      voiceover.settleVoiceOver(reader, OPEN_TIMEOUT_MS, {
        action: async () => {
          try {
            await page.evaluate(() => {
              document.location.assign("about:blank");
            });
          } catch {
            // Safari refused JavaScript while it left the page.
          }
        },
      }),
    // Safari's Tab stops depend on full keyboard access and its own
    // tab-to-links preference. Aloud reads them, the page URL, its own
    // window beside Safari's front window and the frontmost application,
    // naming any reading that fails; only on this failure path.
    focusDiagnostics: () => page.focusDiagnostics(),
    sentKey: voiceover.safariKey,
    // Aloud types a lone punctuation character itself; see isTypedCharacter.
    press: (key) => command("press", key),
    type: (text) => command("type", text),
    pressAndListen: async (key, milliseconds) =>
      logged(
        await voiceover.voiceOverListen(
          reader,
          key,
          milliseconds,
          COMMAND_TIMEOUT_MS,
          { focus },
        ),
      ),
    // Aloud moves the cursor, settles, clears the log and returns the
    // capture around VoiceOver's ignore-next-key command.
    passNextKey: async () =>
      logged(
        await voiceover.voiceOverPassNextKey(reader, COMMAND_TIMEOUT_MS, {
          focus,
        }),
      ),
    next: () => command("next"),
    interact: () => command("interact"),
    beginBrowse: async () => [],
  };
}

// Starts a reader with focus on the page's `sentinelId` element, the button
// the fixture shell puts before the component.
export async function startReader(lane, { sentinelId } = {}) {
  if (!sentinelId)
    throw new Error(
      "startReader needs a sentinelId: the id of the element the reader starts on",
    );
  assertHostedReader(lane);
  if (desktopNeedsRecovery()) {
    throw new Error(
      "A native operation timed out; refusing to start another reader in this runner",
    );
  }
  const cleanup = [];
  const close = async () => {
    const failures = [];
    for (const operation of cleanup.splice(0).reverse()) {
      try {
        await deadline(
          Promise.resolve().then(operation),
          60000,
          "Native test cleanup",
        );
      } catch (error) {
        failures.push(error);
      }
    }
    if (failures.length)
      throw new AggregateError(failures, "Native test cleanup failed");
  };
  try {
    const aloud = await loadAloud();
    const driver = await (lane === "windows-nvda"
      ? windowsDriver(aloud, cleanup)
      : safariDriver(aloud, cleanup));
    const log = captureLog(driver);
    const { capture } = log;
    // One navigation to `url`, then focus on the sentinel, verified in the
    // page. Environment setup, never a retry of a product check.
    const openOnce = async (url) => {
      let focus;
      await driver.settle(async () => {
        // Safari returns from setting a URL before it navigates, so the page
        // already shown, often a fixture with the same sentinel, would pass
        // the load check and then lose focus to the new document. Mark the
        // current document and wait for one without the mark.
        await driver.evaluate(() => {
          document.harnessPrevious = true;
        });
        await driver.goto(url);
        let lastError;
        for (let attempt = 0; attempt < 60; attempt++) {
          try {
            const loaded = await driver.evaluate(
              (id) =>
                !document.harnessPrevious &&
                document.readyState === "complete" &&
                Boolean(document.getElementById(id)),
              sentinelId,
            );
            lastError = undefined;
            if (loaded) break;
          } catch (error) {
            // Safari can refuse JavaScript while it replaces the document.
            lastError = error;
          }
          if (attempt === 59)
            throw new Error("Component fixture did not load", {
              cause: lastError,
            });
          await delay(250);
        }
        // Only the fixture sentinel is focused. Reaching the product control
        // is always tested using an actual native Tab key. Safari can leave
        // focus on the body after the first call on a fresh document, so
        // the sentinel is focused again a few times before the lane gives
        // up; this is environment setup, never a retry of a product check.
        for (let attempt = 0; attempt < SENTINEL_FOCUS_ATTEMPTS; attempt++) {
          await driver.prepareFocus?.();
          await driver.evaluate(
            (id) => document.getElementById(id).focus(),
            sentinelId,
          );
          focus = await driver.evaluate(() => ({
            documentFocused: document.hasFocus(),
            activeId: document.activeElement?.id,
            activeTag: document.activeElement?.tagName,
            url: document.URL,
          }));
          if (focus.documentFocused && focus.activeId === sentinelId) break;
          await delay(SENTINEL_FOCUS_RETRY_PAUSE_MS);
        }
      });
      if (!focus.documentFocused || focus.activeId !== sentinelId) {
        let context;
        try {
          context = await driver.focusDiagnostics?.();
        } catch (error) {
          context = { diagnosticsError: error.message };
        }
        throw new Error(
          `Component fixture did not receive initial keyboard focus: ${JSON.stringify({ ...focus, ...context })}`,
        );
      }
    };
    return {
      close,
      evaluate: driver.evaluate,
      focusDiagnostics: driver.focusDiagnostics,
      settledBefore: log.settledBefore,
      // VoiceOver only: failure context, like settledBefore.
      cursorAfter: log.cursorAfter,
      // The command that produced a capture, such as "Tab", for failure
      // messages.
      commandOf: log.commandOf,
      // Opens the page and, on VoiceOver, checks that the cursor sits on the
      // sentinel. When it does not (in CI it has stayed on the scroll area,
      // VoiceOver silent to focus changes, until a later page open), the page
      // is left for a blank one and opened once more; see cursorOnSentinel.
      open: async (url) => {
        if (
          !["127.0.0.1", "localhost", "[::1]"].includes(new URL(url).hostname)
        ) {
          throw new Error(
            "Native accessibility tests only visit this runner's local fixture",
          );
        }
        for (let pass = 1; ; pass++) {
          await openOnce(url);
          const aligned = (await driver.cursorOnSentinel?.(sentinelId)) ?? true;
          if (aligned) return;
          if (pass === OPEN_PASSES) {
            console.info(
              "VoiceOver cursor still off the sentinel; the test goes on",
              JSON.stringify({ passes: pass, path: new URL(url).pathname }),
            );
            return;
          }
          console.info(
            "Opening the page again for VoiceOver's cursor",
            JSON.stringify({ pass, path: new URL(url).pathname }),
          );
          await driver.leavePage?.();
        }
      },
      // Use the reader's documented one-key pass-through. Do not blindly toggle
      // an unknown browse/focus or Quick Nav mode. Product arrow tests still
      // assert trusted DOM key delivery and actual selection.
      passNextKey: () =>
        capture("the pass-through key", () => driver.passNextKey()),
      // Named by the key actually sent, such as Option+Tab in Safari. A
      // single character that is not a letter or digit, such as ":", is
      // typed; see isTypedCharacter.
      press: (key) =>
        capture(driver.sentKey?.(key) ?? key, () =>
          isTypedCharacter(key) ? driver.type(key) : driver.press(key),
        ),
      // For announcements a product makes after a fixed pause longer than the
      // reader's quiet window, such as a debounced live region. `milliseconds`
      // should cover that pause; speech is still captured until it goes quiet.
      pressAndListen: (key, milliseconds) =>
        capture(key, () => driver.pressAndListen(key, milliseconds)),
      beginBrowse: () =>
        capture("the browse command", () => driver.beginBrowse()),
      next: () => capture("the next-item command", () => driver.next()),
      interact: () => capture("the interact command", () => driver.interact()),
    };
  } catch (error) {
    try {
      await close();
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        "Native reader startup and cleanup failed",
        { cause: cleanupError },
      );
    }
    throw error;
  }
}
