#!/usr/bin/env node
// Reruns the failed jobs of an accessibility.yml run when every failure is a
// screen reader job whose hosted machine refused VoiceOver setup: the job
// printed VOICEOVER_SETUP_UNAVAILABLE (testing/support/native/setup-attempts.mjs)
// and only a fresh machine can help. Any other failure, a test that failed or
// a job that ran out of time, leaves the run alone for a person to read.
//
//   node testing/support/setup-unavailable-rerun.mjs <run-id> [--attempt n]
//     [--attempts 5] [--rerun]
//
// Reads the run's jobs and the failed reader jobs' logs through the gh CLI,
// with GH_TOKEN and GITHUB_REPOSITORY from the workflow, prints the decision
// as JSON and appends it to the job summary. With --rerun, a decision to
// rerun asks GitHub to rerun the failed jobs. --attempts is the number of
// attempts in all, the first run included, that refused setups may use. Uses
// only Node builtins and gh, so its job needs no npm install.
import { execFile } from "node:child_process";
import { appendFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parseArgs, promisify } from "node:util";
import { SETUP_UNAVAILABLE } from "./native/setup-attempts.mjs";

// The job that fails whenever another job failed; it says nothing about why.
const aggregateJobs = ["accessibility-gate"];
const failedConclusions = ["failure", "cancelled", "timed_out"];
// Only a reader job's setup prints the marker; it counts nowhere else.
export const readerJob = /^screen-reader \(/;

// The workflow whose runs may be rerun, and the events that may start them.
export const watchedWorkflow = ".github/workflows/accessibility.yml";
export const trustedEvents = ["push", "workflow_dispatch"];

// jobs: { name, conclusion, log } for every job of the attempt, where `log`
// is the text of a failed reader job's log. Rerun only when at least one job
// failed, every failed job is a reader job that printed `marker`, and the
// attempt is not the last one allowed.
export function rerunDecision({
  attempt,
  attempts,
  jobs,
  marker = SETUP_UNAVAILABLE,
}) {
  const failed = jobs.filter(
    (job) =>
      failedConclusions.includes(job.conclusion) &&
      !aggregateJobs.includes(job.name),
  );
  const refused = failed
    .filter(
      (job) =>
        readerJob.test(job.name) &&
        job.conclusion === "failure" &&
        (job.log ?? "").includes(marker),
    )
    .map((job) => job.name);
  const other = failed
    .filter((job) => !refused.includes(job.name))
    .map((job) => job.name);
  let reason;
  if (failed.length === 0) reason = "no job failed";
  else if (other.length)
    reason = `${other.length} of ${failed.length} failed jobs did not print ${marker}`;
  else if (attempt >= attempts)
    reason = `attempt ${attempt} is the last of ${attempts}`;
  else
    reason = `every failed job printed ${marker}, and attempt ${attempt} of ${attempts} leaves room`;
  return {
    rerun: failed.length > 0 && other.length === 0 && attempt < attempts,
    reason,
    refused,
    other,
  };
}

// A job's log, which carries the test runner's terminal colors. Newer gh
// versions refuse to print such output without --allow-escape-sequences, and
// older ones do not know the flag, so it is tried first.
async function jobLog(api, id) {
  const route = `actions/jobs/${id}/logs`;
  try {
    return await api(route, "--allow-escape-sequences");
  } catch (error) {
    if (!/unknown flag/i.test(error.message ?? "")) throw error;
    return api(route);
  }
}

// GitHub answers the jobs listing of a large run with a 502 or 504 now and
// then. `retrying` wraps `gh` so such an answer is tried again after `pauseMs`,
// up to `attempts` times in all; any other failure is thrown at once.
export function retrying(
  gh,
  {
    attempts = 6,
    pauseMs = 5000,
    sleep = (ms) => new Promise((done) => setTimeout(done, ms)),
  } = {},
) {
  return async (args) => {
    for (let attempt = 1; ; attempt++) {
      try {
        return await gh(args);
      } catch (error) {
        const transient = /HTTP 5\d\d|Server Error|ECONNRESET|ETIMEDOUT/.test(
          error.message ?? "",
        );
        if (!transient || attempt >= attempts) throw error;
        await sleep(pauseMs);
      }
    }
  };
}

// The decision for `run` in `repository`, read through `gh`: `gh(args)`
// resolves to the stdout of `gh <args>`. `attempt` defaults to the run's
// latest; an earlier attempt is only inspected, never rerun.
export async function decide({ gh, repository, run, attempt, attempts }) {
  const api = (route, ...flags) =>
    gh(["api", `repos/${repository}/${route}`, ...flags]);
  const details = JSON.parse(await api(`actions/runs/${run}`));
  const latest = Number(details.run_attempt);
  const inspected = attempt || latest;
  // Only a run of this repository's own accessibility workflow, started by a
  // push or by hand, can be rerun. A fork can add a workflow with the same
  // name; its runs have another path, head repository or event.
  if (
    details.path !== watchedWorkflow ||
    details.head_repository?.full_name !== repository ||
    !trustedEvents.includes(details.event)
  )
    return {
      run: Number(run),
      attempt: inspected,
      latest,
      rerun: false,
      reason: `run ${run} is not ${watchedWorkflow} from ${repository} on ${trustedEvents.join(" or ")}`,
    };
  const listed = await api(
    `actions/runs/${run}/attempts/${inspected}/jobs?per_page=100`,
    "--paginate",
    "--jq",
    ".jobs[] | {id, name, conclusion}",
  );
  const jobs = listed
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line));
  for (const job of jobs) {
    if (failedConclusions.includes(job.conclusion) && readerJob.test(job.name))
      job.log = await jobLog(api, job.id);
  }
  const decision = rerunDecision({ attempt: inspected, attempts, jobs });
  if (decision.rerun && inspected !== latest) {
    decision.rerun = false;
    decision.reason = `attempt ${inspected} is not the latest, ${latest}`;
  }
  return { run: Number(run), attempt: inspected, latest, ...decision };
}

export function summary(decision) {
  const list = (names) =>
    names.length ? names.map((name) => `\`${name}\``).join(", ") : "none";
  return [
    `## Rerun decision for run ${decision.run}, attempt ${decision.attempt}`,
    "",
    `${decision.rerun ? "Rerunning the failed jobs" : "Not rerunning"}: ${decision.reason}.`,
    "",
    `- Reader jobs that printed ${SETUP_UNAVAILABLE}: ${list(decision.refused)}`,
    `- Other failed jobs: ${list(decision.other)}`,
    "",
  ].join("\n");
}

async function main(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      attempt: { type: "string", default: "" },
      attempts: { type: "string", default: "5" },
      rerun: { type: "boolean", default: false },
    },
  });
  const [run] = positionals;
  if (!/^\d+$/.test(run ?? ""))
    throw new Error("Give the run id as the first argument");
  const attempts = Number(values.attempts);
  if (!Number.isInteger(attempts) || attempts < 1)
    throw new Error("--attempts must be a whole number of at least 1");
  if (values.attempt !== "" && !/^[1-9]\d*$/.test(values.attempt))
    throw new Error("--attempt must be a whole number from 1");
  const repository = process.env.GITHUB_REPOSITORY;
  if (!repository)
    throw new Error("GITHUB_REPOSITORY must name the repository");

  const gh = retrying(
    async (args) =>
      (
        await promisify(execFile)("gh", args, {
          encoding: "utf8",
          maxBuffer: 256 * 1024 * 1024,
        })
      ).stdout,
  );
  const decision = await decide({
    gh,
    repository,
    run,
    attempt: values.attempt === "" ? undefined : Number(values.attempt),
    attempts,
  });
  process.stdout.write(`${JSON.stringify(decision)}\n`);
  if (process.env.GITHUB_STEP_SUMMARY)
    await appendFile(process.env.GITHUB_STEP_SUMMARY, summary(decision));
  if (values.rerun && decision.rerun) {
    await gh([
      "api",
      "-X",
      "POST",
      `repos/${repository}/actions/runs/${run}/rerun-failed-jobs`,
    ]);
    process.stdout.write(`Rerunning the failed jobs of run ${run}\n`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  await main(process.argv.slice(2));
