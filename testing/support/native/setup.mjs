import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { assertHostedReader, loadAloud } from "#support/native/driver.mjs";
import { SETUP_UNAVAILABLE } from "#support/native/setup-attempts.mjs";

// This entrypoint changes desktop preferences. It must reject local execution
// before running Guidepup or observing/stopping any native reader processes.
const lane = process.env.ACCESSIBILITY_NATIVE_READER;
assertHostedReader(lane);
const cli = fileURLToPath(
  new URL("./tools/node_modules/@guidepup/setup/bin/guidepup", import.meta.url),
);
const aloud = await loadAloud();
// The rerun workflow matches the harness's copy of the marker.
if (aloud.setup.SETUP_UNAVAILABLE !== SETUP_UNAVAILABLE)
  throw new Error(
    `Aloud prints ${aloud.setup.SETUP_UNAVAILABLE}, but the rerun workflow matches ${SETUP_UNAVAILABLE}`,
  );

if (lane === "macos-voiceover") {
  // Aloud's VoiceOver setup, from the pinned checkout, with the pinned
  // @guidepup/setup in tools/: it refuses to run beside an existing
  // VoiceOver, gives Guidepup's setup two attempts with the readers setup
  // started stopped between them, then installs, and stops them again at the
  // end even after a failure. A machine that refuses Apple events to System
  // Events, whose VoiceOver cannot be stopped, or whose reader download the
  // release host answers with HTTP 429 gets no second attempt and prints
  // VOICEOVER_SETUP_UNAVAILABLE with the reason, which the rerun workflow
  // matches. The job log gets tccd's Apple event decisions, and after a
  // failure the process ancestry and the System Events grants.
  await aloud.setup.setupVoiceOver({ guidepup: [process.execPath, cli] });
} else {
  // Guidepup's output is captured so a failed attempt can be classified, and
  // printed when the attempt ends.
  const guidepupSetup = () => {
    try {
      const output = execFileSync(process.execPath, [cli, "setup", "--ci"], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
        timeout: 300000,
      });
      process.stdout.write(output);
    } catch (error) {
      process.stdout.write(error.stdout ?? "");
      process.stderr.write(error.stderr ?? "");
      error.output = `${error.stdout ?? ""}\n${error.stderr ?? ""}`;
      throw error;
    }
  };
  try {
    // Guidepup retries its own writes internally, which can outrun one cap
    // on a slow VM, so allow one more attempt, with Aloud's attempt runner.
    await aloud.voiceover.withAttempts(guidepupSetup, {
      attempts: 2,
      log: (entry) =>
        console.error(
          "Screen reader setup attempt failed",
          JSON.stringify(entry),
        ),
      messages: {
        failed: "Screen reader setup did not succeed",
        unavailable: "Screen reader setup cannot pass on this machine",
      },
    });
    // Guidepup's install downloads the reader assets. A 429 from the release
    // host names this machine unavailable: another one downloads from
    // another address, so the rerun workflow may act.
    try {
      const output = execFileSync(process.execPath, [cli, "install"], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
        timeout: 180000,
      });
      process.stdout.write(output);
    } catch (error) {
      process.stdout.write(error.stdout ?? "");
      process.stderr.write(error.stderr ?? "");
      error.output = `${error.stdout ?? ""}\n${error.stderr ?? ""}`;
      error.unavailable = aloud.setup.setupRefusal(error.output);
      throw error;
    }
  } catch (error) {
    if (error.unavailable)
      console.error(`${SETUP_UNAVAILABLE}: ${error.unavailable}`);
    throw error;
  }
}
