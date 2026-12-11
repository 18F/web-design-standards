// Turns requirements-report/report.json into one Aloud findings document per
// component. Aloud's `acr` command, pinned like its screen reader drivers,
// then drafts an OpenACR from each one with its own level policy. Aloud's
// docs/harness-integration.md explains the status and profile mappings, the
// failing share and the notes below. The tool, product names and evaluation
// methods differ from the adapter in that guide: they come from the harness
// configuration and the run.
//
//   node testing/support/acr-findings.mjs requirements-report/report.json findings
//
// Set ACCESSIBILITY_PRODUCT_VERSION (USWDS_VERSION in the guide) to state the
// product version; CI leaves it unset, so a draft's provenance commit
// identifies the build. Writes <out-dir>/<component>.json. Each product is the
// configured project and the component's name in the report, such as "USWDS
// In-page navigation". A draft is a starting point for a Section 508 office,
// never a conformance claim.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./harness-config.mjs";
import { awaitsTriage, knownIssues } from "./known-issues.mjs";
import { componentName, siteContentMarker } from "./requirements-report.mjs";

// Report criterion status to findings status. Anything else throws, so a new
// report status cannot reach a draft unmapped.
export const STATUS_MAP = Object.freeze({
  met: "met",
  // A named person recorded a judgment of what the checks cannot settle; the
  // finding's note names them and what they found, and Aloud's evaluation
  // methods say which findings rest on a person's review.
  "human-reviewed": "human-reviewed",
  // The checks keep wording nobody has judged yet, so a person decides the
  // level.
  "awaiting-review": "partly-tested",
  "partly-tested": "partly-tested",
  "not-met": "failing",
  "not-met-known-issue": "known-defect",
  // A suspected defect nobody has confirmed proves nothing either way, so the
  // draft leaves the criterion for a person.
  "awaiting-triage": "untested",
  "platform-limitation": "platform-limitation",
  incomplete: "incomplete",
  untested: "untested",
  unreviewed: "unreviewed",
  "consumer-responsibility": "page-level",
  "not-triggered": "not-triggered",
  // A row the standard's own interpretation satisfies; its reason is the
  // citation, and no check is counted.
  "standard-interpretation": "standard-interpretation",
});

// WCAG rows are in the OpenACR catalog. Project rows (the project's own
// requirements, such as USWDS's APG-RADIO) are not, so they stay in the
// report.
const CATALOG_PROFILES = new Set([
  "section508",
  "additional-wcag21",
  "additional-wcag22",
]);

function inCatalog({ criterion, profile }) {
  if (CATALOG_PROFILES.has(profile)) return true;
  if (profile === "project") return false;
  throw new Error(`${criterion}: unknown requirements profile "${profile}"`);
}

// A failure affects all of the functionality only when every check failed or
// is switched off for a known defect, and none passed in any environment. A
// check that never ran shows nothing either way, so it keeps the share at
// "some".
const failingShare = (checks) =>
  checks.every(
    (check) =>
      ["failing", "known-issue"].includes(check.status) &&
      check.passedIn.length === 0,
  )
    ? "all"
    : "some";

const passedWhere = ({ passedIn }) =>
  passedIn.length ? `passed only in ${passedIn.join(", ")}` : "passed nowhere";

// A checked row's reason states the requirement's scope as a claim ("Every
// control works from the keyboard"), so it is labeled before it reaches a
// draft. A triaged row's reason says why no check applies.
const TRIAGED = new Set([
  "not-triggered",
  "consumer-responsibility",
  "unreviewed",
]);
const reasonNote = (row) =>
  TRIAGED.has(row.status)
    ? row.reason
    : `Scope of the checks, not a result: ${row.reason}`;

// A shared row's reason ends with the content each site writes and checks,
// which is the site's part, not a scope the checks cover.
const reasonNotes = (row) => {
  const at =
    row.coverage === "shared" ? row.reason.indexOf(siteContentMarker) : -1;
  if (at < 0) return [reasonNote(row)];
  return [
    reasonNote({ ...row, reason: row.reason.slice(0, at).trim() }),
    row.reason.slice(at).trim(),
  ];
};

// Each check as evidence; environments lists where its tests ran.
const evidenceOf = (checks) =>
  checks.map((check) =>
    check.environments.length
      ? { id: check.id, environments: check.environments }
      : { id: check.id },
  );

// A row the report marks satisfied by the standard's interpretation carries
// its citation in its reason; the finding repeats it and, for a criterion
// with a published source, adds the source. WCAG 2.0 and 2.1's 4.1.1 Parsing
// is the one so far: satisfied for HTML by the W3C's errata, removed by WCAG
// 2.2, as the criteria catalog records. The markup checks that used to sit on
// that row are the project's own Valid HTML requirement, which stays in the
// report; a markup defect that breaks a relationship, a name or a state is
// reported under the criterion it affects.
export const PARSING_INTERPRETATION =
  "WCAG 2.0 and 2.1 errata: 4.1.1 Parsing is always satisfied for HTML content (https://www.w3.org/WAI/WCAG21/Understanding/parsing.html), and WCAG 2.2 removed it. A markup defect that breaks a relationship, a name or a state is reported under the criterion it affects.";
export const INTERPRETATION_SOURCES = Object.freeze({
  "4.1.1": PARSING_INTERPRETATION,
});

function interpretationFinding(row) {
  if (!row.reason)
    throw new Error(
      `${row.criterion}: a standard-interpretation row needs a reason that cites the interpretation`,
    );
  const notes = [row.reason];
  if (INTERPRETATION_SOURCES[row.criterion])
    notes.push(INTERPRETATION_SOURCES[row.criterion]);
  return {
    criterion: row.criterion,
    component: "web",
    status: "standard-interpretation",
    notes,
  };
}

function toFinding(row, issuesByName) {
  const status = STATUS_MAP[row.status];
  if (!status)
    throw new Error(
      `${row.criterion}: unknown requirements status "${row.status}"`,
    );
  if (status === "standard-interpretation") return interpretationFinding(row);
  const finding = { criterion: row.criterion, component: "web", status };
  if (status === "failing" || status === "known-defect")
    finding.failingShare = failingShare(row.checks);
  const names = [
    ...new Set(row.checks.flatMap((check) => check.issues)),
  ].filter(
    (id) => !(issuesByName.get(id) && awaitsTriage(issuesByName.get(id))),
  );
  if (names.length) {
    finding.issues = names.map((id) => {
      const known = issuesByName.get(id);
      const summary =
        known?.summary ??
        `Known issue ${id}; see the harness requirements report.`;
      return known?.kind ? { id, kind: known.kind, summary } : { id, summary };
    });
  }
  const notes = row.reason ? reasonNotes(row) : [];
  if (row.status === "awaiting-triage")
    notes.push(
      "A test for this criterion is switched off for a suspected defect that the maintainers have not confirmed; see the harness requirements report",
    );
  if (row.status === "awaiting-review")
    notes.push(
      "The tests keep the wording as written; whether it is clear awaits a person's review",
    );
  if (row.status === "human-reviewed")
    notes.push(
      `Reviewed by ${row.review.reviewer} on ${row.review.date}: ${row.review.judgment}`,
    );
  const failing = row.checks.filter((check) => check.status === "failing");
  if (failing.length)
    notes.push(
      `Failing checks: ${failing.map((check) => `${check.id} (${passedWhere(check)})`).join(", ")}`,
    );
  const missing = [
    ...new Set(
      row.checks.flatMap((check) => [...check.missingIn, ...check.skippedIn]),
    ),
  ];
  if (missing.length)
    notes.push(`Some tests did not run in: ${missing.join(", ")}`);
  // A feature an environment does not have, such as high contrast in Safari,
  // leaves its tests nothing to verify there; the note says so instead.
  const absent = [
    ...new Set(row.checks.flatMap((check) => check.absentFeatures ?? [])),
  ];
  for (const id of absent) {
    const where = row.checks
      .filter((check) => check.absentFeatures?.includes(id))
      .flatMap((check) => check.absentIn);
    notes.push(
      `Not applicable in ${[...new Set(where)].join(", ")}: ${issuesByName.get(id)?.summary ?? id}`,
    );
  }
  if (notes.length) finding.notes = notes;
  if (row.checks.length) finding.evidence = evidenceOf(row.checks);
  return finding;
}

// The screen reader and Windows high contrast jobs run on their own machines
// and can finish with no evidence while the report job still drafts, so the
// evaluation methods name only the kinds of test the run has evidence from.
// HTML checks (unit) are not tests of the example pages.
const testKinds = {
  "macos-voiceover": "screen reader",
  "windows-nvda": "screen reader",
  "windows-contrast": "Windows high contrast",
};
const kindOrder = [
  "automated browser",
  "screen reader",
  "Windows high contrast",
];

// The tool every draft names, such as "USWDS accessibility harness".
const tool = `${config.project} accessibility harness`;

function evaluationMethods(environments) {
  const kinds = new Set(
    environments
      .filter((environment) => environment !== "unit")
      .map((environment) => testKinds[environment] ?? "automated browser"),
  );
  const ran = new Intl.ListFormat("en", { type: "conjunction" }).format(
    kindOrder.filter((kind) => kinds.has(kind)),
  );
  return (
    `The ${tool} ran ${ran || "automated"} tests on the ` +
    "component's example pages; each finding is one row of its requirements report."
  );
}

// Returns [{ component, findings }] for a parsed report.json.
export function reportToFindings(
  report,
  { issues = knownIssues, runUrl, version } = {},
) {
  if (!Array.isArray(report?.components) || !report.run)
    throw new Error("Report must be a requirements report.json");
  if (report.run.unhandledErrors)
    throw new Error("Report run had unhandled errors; fix the run first");
  // With known bugs switched on, known defects and platform limitations fail
  // as plain failures with no issue named.
  if (report.run.knownBugsEnabled)
    throw new Error(
      "Report run switched known bugs on; draft from a regular run",
    );
  const issuesByName = new Map(issues.map((issue) => [issue.name, issue]));
  const { commit, workingTreeDirty, finishedAt, environments } = report.run;
  const provenance = {
    ...(commit && commit !== "unknown" ? { commit, workingTreeDirty } : {}),
    ...(runUrl ? { runUrl } : {}),
    date: (finishedAt ?? report.generatedAt).slice(0, 10),
    tools: [{ name: tool }],
  };
  const notes = [
    `Tested in: ${environments.length ? environments.join(", ") : "no environment"}`,
  ];
  return report.components.map(({ component, criteria }) => ({
    component,
    findings: {
      schemaVersion: 1,
      product: {
        name: `${config.project} ${componentName(component)}`,
        ...(version ? { version } : {}),
      },
      provenance,
      components: ["web"],
      findings: criteria
        .filter(inCatalog)
        .map((row) => toFinding(row, issuesByName)),
      notes,
      evaluationMethods: evaluationMethods(environments),
    },
  }));
}

async function main([reportFile, outDir]) {
  if (!reportFile || !outDir)
    throw new Error("Usage: acr-findings.mjs <report.json> <out-dir>");
  const {
    GITHUB_SERVER_URL: server,
    GITHUB_REPOSITORY: repository,
    GITHUB_RUN_ID: run,
  } = process.env;
  const runUrl =
    server && repository && run
      ? `${server}/${repository}/actions/runs/${run}`
      : undefined;
  const report = JSON.parse(await readFile(reportFile, "utf8"));
  await mkdir(outDir, { recursive: true });
  const version = process.env.ACCESSIBILITY_PRODUCT_VERSION || undefined;
  for (const { component, findings } of reportToFindings(report, {
    runUrl,
    version,
  }))
    await writeFile(
      path.join(outDir, `${component}.json`),
      `${JSON.stringify(findings, null, 2)}\n`,
    );
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  await main(process.argv.slice(2));
