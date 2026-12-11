#!/usr/bin/env node
// Requirements report: joins each component's requirements.csv to the
// evidence.json files written by the Vitest runs and states, per criterion,
// whether automated evidence meets it, fails it, is blocked by a known issue,
// or is missing.
//
//   node testing/support/requirements-report.mjs [evidence.json ...] [--out dir]
//
// With no evidence files it reads test-results/all/evidence.json. CI passes
// every job's evidence from one workflow run (browsers, screen readers and
// Windows high contrast); a check with no evidence names the environments
// whose test files hold it. Writes to --out (default: requirements-report/
// beside the first evidence file) README.md, an overview that tracks every
// component and lists failed tests, one <component>.md per component (with
// every failed test and every test switched off for a known issue, each
// linked to its code) and report.json, and prints the overview for the CI job
// summary, where links to the other pages would not resolve. Components
// without tests yet appear with the requirements they still have to cover.
//
// Automated evidence is not a conformance claim on its own: consumer-page
// criteria and physical devices remain outside this report, and human
// judgment enters only as a review a named person records in a component's
// reviews.csv.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCheckId } from "./check-ids.mjs";
import {
  components,
  directory,
  trackedComponents,
} from "./vitest-projects.mjs";
import { criteriaSummaries } from "./criteria-summaries.mjs";
import { config, root } from "./harness-config.mjs";
import {
  awaitsTriage,
  evidenceTagNames,
  harnessTagNames,
  isConfirmedDefect,
  knownIssues,
  skipsIn,
} from "./known-issues.mjs";
import { READERS } from "./native/driver.mjs";
import { readInventory } from "./test-inventory.mjs";

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(field);
      if (row.some((value) => value !== "")) rows.push(row);
      row = [];
      field = "";
    } else field += char;
  }
  row.push(field);
  if (row.some((value) => value !== "")) rows.push(row);
  const [header, ...records] = rows;
  return records.map((record) =>
    Object.fromEntries(header.map((name, column) => [name, record[column]])),
  );
}

// A person's judgment of what a row's checks cannot settle: whether the
// wording its reviewed-copy checks keep is clear, or the part a partial row
// leaves out. The reviewer adds their own row to the component's reviews.csv
// after judging; the file exists only once someone has.
export const reviewsHeader = "criterion_id,reviewer,date,judgment";
const githubUser = /^[A-Za-z0-9](?:-?[A-Za-z0-9]){0,38}$/;
const isPastDate = (date, today) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date ?? "") &&
  !Number.isNaN(Date.parse(date)) &&
  new Date(date).toISOString().startsWith(date) &&
  date <= today;
// Only a row a person must judge takes a review: a partial one, or one whose
// every check is reviewed copy (a C check).
const needsReview = (row) =>
  row.coverage === "partial" ||
  (row.checkIds.length > 0 &&
    row.checkIds.every((id) => parseCheckId(id)?.letter === "C"));

export function reviewProblems(
  reviews,
  rows,
  today = new Date().toISOString().slice(0, 10),
) {
  const byId = Object.fromEntries(rows.map((row) => [row.criterion_id, row]));
  const seen = new Set();
  return reviews.flatMap(({ criterion_id: id, reviewer, date, judgment }) => {
    const row = byId[id];
    const problems = [
      !row && "names no requirement",
      row && !needsReview(row) && "reviews a row its checks settle",
      seen.has(id) && "repeats a review",
      !githubUser.test(reviewer ?? "") && "names no GitHub user",
      !isPastDate(date, today) && "has no valid past date",
      !judgment?.trim() && "states no judgment",
      judgment?.length > 300 && "has a judgment over 300 characters",
      /\b[A-Z]{2}-[A-Z]\d{2}\b/.test(judgment ?? "") &&
        "names a check ID in its judgment",
    ].filter(Boolean);
    seen.add(id);
    return problems.map((problem) => `${id} ${problem}`);
  });
}

async function readReviews(component) {
  const file = path.join(directory(component), "reviews.csv");
  let text;
  try {
    text = await readFile(path.join(root, file), "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return { file, reviews: [] };
    throw error;
  }
  if (text.split(/\r?\n/, 1)[0] !== reviewsHeader)
    throw new Error(`${file} must start with the header ${reviewsHeader}`);
  return { file, reviews: parseCsv(text) };
}

export async function readRequirements(component) {
  const file = path.join(directory(component), "requirements.csv");
  const rows = parseCsv(await readFile(path.join(root, file), "utf8"));
  // coverage is blank for a row whose checks cover the whole requirement,
  // partial for one whose reason names a part no check covers yet, and shared
  // for one whose reason names the part each site's own content decides.
  if (rows.length && !("coverage" in rows[0]))
    throw new Error(`${file} has no coverage column`);
  const requirements = rows.map((row) => ({
    ...row,
    checkIds: row.check_ids
      .split(";")
      .map((id) => id.trim())
      .filter(Boolean),
  }));
  // A malformed review must not turn a row human-reviewed, so it stops the
  // report.
  const { file: reviewsFile, reviews } = await readReviews(component);
  const problems = reviewProblems(reviews, requirements);
  if (problems.length)
    throw new Error(`${reviewsFile}: ${problems.join("; ")}`);
  const reviewOf = Object.fromEntries(
    reviews.map(({ criterion_id: id, reviewer, date, judgment }) => [
      id,
      { reviewer, date, judgment },
    ]),
  );
  return requirements.map((row) =>
    reviewOf[row.criterion_id]
      ? { ...row, review: reviewOf[row.criterion_id] }
      : row,
  );
}

// Every tracked component's requirements, keyed by component.
export async function readAllRequirements() {
  return Object.fromEntries(
    await Promise.all(
      trackedComponents.map(async (component) => [
        component,
        await readRequirements(component),
      ]),
    ),
  );
}

const isSelfCheck = (test) =>
  test.tags.some((tag) => harnessTagNames.includes(tag));
const [reviewedCopyTag] = evidenceTagNames;
const issuesByName = Object.fromEntries(
  knownIssues.map((issue) => [issue.name, issue]),
);
const unique = (values) => [...new Set(values)];

// The known issues tagged on a test and registered to skip in its environment.
const issueTags = (test) =>
  test.tags.filter(
    (tag) => issuesByName[tag] && skipsIn(issuesByName[tag], test.environment),
  );

// The known issues that explain a skipped test, in a run with known bugs
// switched off. Any other skip (a -t filter, a focused dispatch) leaves the
// test unproven.
const skippingIssues = (test, knownBugsEnabled) =>
  test.state === "skipped" && !knownBugsEnabled ? issueTags(test) : [];

// The issues on a test for a feature its environment does not have, such as
// high contrast in Safari. The test has nothing to verify there.
const absentFeatures = (test) =>
  issueTags(test).filter((tag) => issuesByName[tag].kind === "absent-feature");

// One entry per test in the code (file and line), with the environments that
// ran it and the first line of each distinct error.
function byTestCode(tests) {
  const entries = new Map();
  for (const test of tests) {
    const key = `${test.file}#${test.line ?? test.fullName}`;
    const entry = entries.get(key) ?? {
      file: test.file,
      line: test.line ?? null,
      name: test.fullName,
      environments: [],
      errors: [],
    };
    entry.environments = unique([...entry.environments, test.environment]);
    const [message] = test.errors ?? [];
    const error = entry.errors.find((known) => known.message === message);
    if (error) error.environments.push(test.environment);
    else if (message)
      entry.errors.push({ message, environments: [test.environment] });
    entries.set(key, entry);
  }
  return [...entries.values()].sort(
    (left, right) =>
      left.file.localeCompare(right.file) || left.line - right.line,
  );
}

const crashFailure = ({ project, file, describePath, error }) =>
  `${project}: ${[file, ...describePath].join(" > ")} could not run its tests: ${error}`;

// One check ID's outcome across every environment that ran it. A failing
// control or prerequisite fails the check it names, and so does an error that
// kept the check's tests from running (crashes). A check whose tests all
// assert reviewed copy guards wording a person judged; it proves nothing new.
// A test skipped for a feature its environment does not have is no evidence
// either way, and that environment is not owed its result.
function checkStatus(tests, declared, crashes, knownBugsEnabled) {
  const absent = (test) => (knownBugsEnabled ? [] : absentFeatures(test));
  const notApplicable = tests.filter(
    (test) => test.state === "skipped" && absent(test).length,
  );
  const evidence = tests.filter(
    (test) => !isSelfCheck(test) && !notApplicable.includes(test),
  );
  const defining = declared.length ? declared : evidence;
  const environments = unique(evidence.map((test) => test.environment));
  const failed = tests.filter((test) => test.state === "failed");
  const passed = evidence.filter((test) => test.state === "passed");
  const skipped = evidence.filter((test) => test.state === "skipped");
  const issueSkips = skipped.map((test) =>
    skippingIssues(test, knownBugsEnabled),
  );
  const issues = unique(issueSkips.flat());
  const blockedIn = unique(
    skipped
      .filter((_, index) => issueSkips[index].length)
      .map((test) => test.environment),
  );
  const skippedIn = unique(
    skipped
      .filter((_, index) => issueSkips[index].length === 0)
      .map((test) => test.environment),
  );
  const declaredIn = unique(
    declared.flatMap((test) =>
      test.environments.filter(
        (environment) => absent({ ...test, environment }).length === 0,
      ),
    ),
  );
  // A check is only proven once it ran everywhere its tests are declared.
  const missingIn = declaredIn.filter(
    (environment) => !environments.includes(environment),
  );
  let status;
  if (failed.length || crashes.length) status = "failing";
  else if (evidence.length === 0) status = "no-evidence";
  else if (issues.some((name) => isConfirmedDefect(issuesByName[name])))
    status = "known-issue";
  else if (issues.some((name) => awaitsTriage(issuesByName[name])))
    status = "awaiting-triage";
  else if (issues.length) status = "platform-gap";
  else if (passed.length === 0) status = "not-run";
  else if (missingIn.length || skippedIn.length) status = "partial";
  else status = "passing";
  return {
    status,
    passed: passed.length,
    failed:
      failed.length + crashes.reduce((total, crash) => total + crash.tests, 0),
    skipped: skipped.length,
    environments,
    passedIn: unique(passed.map((test) => test.environment)),
    reviewedCopy:
      defining.length > 0 &&
      defining.every((test) => test.tags.includes(reviewedCopyTag)),
    declaredIn,
    missingIn,
    skippedIn,
    blockedIn,
    issues,
    absentIn: unique(notApplicable.map((test) => test.environment)),
    absentFeatures: unique(notApplicable.flatMap(absent)),
    failures: [
      ...failed.map((test) => `${test.project}: ${test.fullName}`),
      ...crashes.map(crashFailure),
    ],
  };
}

// Criterion status, worst check first.
const checkOrder = [
  "failing",
  "known-issue",
  "awaiting-triage",
  "platform-gap",
  "no-evidence",
  "partial",
  "not-run",
];
const criterionFor = {
  failing: "not-met",
  "known-issue": "not-met-known-issue",
  "awaiting-triage": "awaiting-triage",
  "platform-gap": "platform-limitation",
  "no-evidence": "incomplete",
  partial: "incomplete",
  "not-run": "incomplete",
};

// Scopes that make no claim a check could fail; traceability keeps their
// check IDs empty.
export const uncheckedScopes = {
  "not-triggered": "not-triggered",
  "consumer-page": "consumer-responsibility",
  // The standard's own interpretation satisfies the row; its reason cites it.
  "standard-interpretation": "standard-interpretation",
  unreviewed: "unreviewed",
};

function criterionStatus(requirement, checks) {
  if (uncheckedScopes[requirement.scope])
    return uncheckedScopes[requirement.scope];
  if (requirement.checkIds.length === 0) return "untested";
  for (const status of checkOrder)
    if (requirement.checkIds.some((id) => checks[id].status === status))
      return criterionFor[status];
  // Every check passed. A row that admits an untested part is only partly
  // tested, and one resting only on reviewed wording awaits a person's
  // judgment, until the component's reviews.csv records one.
  const reviewedCopy = requirement.checkIds.every(
    (id) => checks[id].reviewedCopy,
  );
  if (
    requirement.review &&
    (requirement.coverage === "partial" || reviewedCopy)
  )
    return "human-reviewed";
  if (requirement.coverage === "partial") return "partly-tested";
  if (reviewedCopy) return "awaiting-review";
  return "met";
}

// A row whose checks prove the component's part of a requirement that also
// depends on content each site writes ends its reason with this clause.
export const siteContentMarker = "Left to each site: ";
const notTestedMarker = "Not tested: ";
const untestedPart = ({ reason }) => {
  const at = reason.indexOf(notTestedMarker);
  const part = at < 0 ? reason : reason.slice(at + notTestedMarker.length);
  return `${part.slice(0, 1).toUpperCase()}${part.slice(1)}`;
};
const siteContent = ({ coverage, reason }) =>
  coverage === "shared" && reason?.includes(siteContentMarker)
    ? reason.slice(reason.indexOf(siteContentMarker))
    : null;

// Each component's Section 508 requirements in one word, worst first.
// Page-level and not-triggered requirements are outside the component, so
// they leave it met.
const verdicts = [
  ["failing", ["not-met"]],
  ["known-defect", ["not-met-known-issue"]],
  [
    "gaps",
    [
      "awaiting-triage",
      "platform-limitation",
      "incomplete",
      "partly-tested",
      "awaiting-review",
      "untested",
      "unreviewed",
    ],
  ],
];
const section508Verdict = (criteria) => {
  const statuses = criteria
    .filter(({ profile }) => profile === "section508")
    .map(({ status }) => status);
  return (
    verdicts.find(([, blocking]) =>
      statuses.some((status) => blocking.includes(status)),
    )?.[0] ?? "met"
  );
};

const leadingIds = /^(?:\[[^\]]+\])+\s*/;

// The same native test files run under each hosted screen reader, and each
// reader's results mean something different, so a native test's environment
// is the reader that ran it.
const readers = Object.keys(READERS).sort();
const withReader = ({ provenance, tests, fileErrors = [], ...file }) => {
  const reader = (record) =>
    record.environment === "native" && provenance.nativeReader
      ? { ...record, environment: provenance.nativeReader }
      : record;
  return {
    ...file,
    provenance,
    tests: tests.map(reader),
    fileErrors: fileErrors.map(reader),
  };
};
const expandReaders = (environments) =>
  environments.flatMap((environment) =>
    environment === "native" ? readers : [environment],
  );

// A report describes one run of one version of the code. CI splits that run
// across jobs (one per component, plus the screen reader machines), and each
// job writes its own evidence file; they must all describe the same code.
function describeRun(evidenceFiles) {
  const versions = new Set(
    evidenceFiles.map(
      ({ provenance }) =>
        `${provenance.commit}|${provenance.workingTreeDirty}|${provenance.knownBugsEnabled}`,
    ),
  );
  if (versions.size > 1)
    throw new Error(
      `Evidence files come from different code or settings, so they cannot form one report: ${[...versions].join(", ")}`,
    );
  const [first] = evidenceFiles;
  const sorted = (values) => unique(values.filter(Boolean)).sort();
  return {
    commit: first?.provenance.commit ?? "unknown",
    workingTreeDirty: Boolean(first?.provenance.workingTreeDirty),
    knownBugsEnabled: Boolean(first?.provenance.knownBugsEnabled),
    finishedAt: sorted(evidenceFiles.map((file) => file.finishedAt)).at(-1),
    environments: sorted(
      evidenceFiles.flatMap((file) =>
        file.tests.map((test) => test.environment),
      ),
    ),
    unhandledErrors: evidenceFiles.reduce(
      (total, file) => total + (file.unhandledErrors ?? 0),
      0,
    ),
    crashedFiles: unique(
      evidenceFiles.flatMap((file) =>
        file.fileErrors.map(({ project, file: name }) => `${project} ${name}`),
      ),
    ).length,
  };
}

export function buildReport(
  requirementsByComponent,
  rawEvidenceFiles,
  inventory = { tests: [] },
) {
  const evidenceFiles = rawEvidenceFiles.map(withReader);
  const run = describeRun(evidenceFiles);
  const tests = evidenceFiles.flatMap((file) => file.tests);
  const fileErrors = evidenceFiles.flatMap((file) => file.fileErrors);
  const allDeclared = inventory.tests
    .filter((test) => test.component !== "harness")
    .map((test) => ({
      ...test,
      environments: expandReaders(test.environments),
    }));
  const inventoryTests = allDeclared.filter((test) => !isSelfCheck(test));
  return {
    generatedAt: new Date().toISOString(),
    run,
    evidence: evidenceFiles.map(
      ({ source, provenance, finishedAt, tests: fileTests }) => ({
        source,
        commit: provenance.commit,
        workingTreeDirty: provenance.workingTreeDirty,
        nativeReader: provenance.nativeReader,
        knownBugsEnabled: provenance.knownBugsEnabled,
        finishedAt,
        environments: [...new Set(fileTests.map((test) => test.environment))],
      }),
    ),
    declaredEnvironments: [
      ...new Set(inventoryTests.flatMap((test) => test.environments)),
    ],
    components: Object.entries(requirementsByComponent).map(
      ([component, requirements]) => {
        const componentTests = tests.filter(
          (test) => test.component === component,
        );
        const declaredTests = inventoryTests.filter(
          (test) => test.component === component,
        );
        // Each error that stopped a file or describe block, with the declared
        // tests beneath it; their checks fail.
        const crashes = fileErrors
          .filter((crash) => crash.component === component)
          .map((crash) => ({
            ...crash,
            beneath: allDeclared.filter(
              (test) =>
                test.component === component &&
                test.file === crash.file &&
                crash.describePath.every(
                  (title, index) => test.describePath[index] === title,
                ),
            ),
          }));
        // A check links first to the test behind its result: a failed test,
        // then one switched off for a known issue. Suites often give a
        // switched-off test the same check ID as a passing sibling.
        const outcomeRank = new Map();
        for (const test of componentTests) {
          const key = `${test.file}#${test.line}`;
          const rank =
            test.state === "failed"
              ? 0
              : skippingIssues(test, run.knownBugsEnabled).length
                ? 1
                : 2;
          outcomeRank.set(key, Math.min(outcomeRank.get(key) ?? 2, rank));
        }
        const rankOf = ({ file, line }) =>
          outcomeRank.get(`${file}#${line}`) ?? 2;
        const checkIds = [
          ...new Set(requirements.flatMap(({ checkIds: ids }) => ids)),
        ];
        const checks = Object.fromEntries(
          checkIds.map((id) => {
            const declared = declaredTests
              .filter((test) => test.ids.includes(id))
              .sort((left, right) => rankOf(left) - rankOf(right));
            return [
              id,
              {
                title: declared[0]?.title.replace(leadingIds, "") ?? null,
                testCount: declared.length,
                tests: declared.map(({ file, line }) => ({ file, line })),
                ...checkStatus(
                  componentTests.filter((test) => test.ids.includes(id)),
                  declared,
                  crashes
                    .map(({ beneath, ...crash }) => ({
                      ...crash,
                      tests: beneath.filter((test) => test.ids.includes(id))
                        .length,
                    }))
                    .filter((crash) => crash.tests),
                  run.knownBugsEnabled,
                ),
              },
            ];
          }),
        );
        const mapped = new Set(checkIds);
        const unmappedIds = [
          ...new Set(
            componentTests
              .filter((test) => !isSelfCheck(test))
              .flatMap((test) => test.ids)
              .filter((id) => !mapped.has(id)),
          ),
        ].sort();
        const criteria = requirements.map((requirement) => ({
          criterion: requirement.criterion_id,
          name: requirement.name,
          summary: criteriaSummaries[requirement.criterion_id] ?? null,
          profile: requirement.profile,
          scope: requirement.scope,
          coverage: requirement.coverage || "full",
          status: criterionStatus(requirement, checks),
          checks: requirement.checkIds.map((id) => ({ id, ...checks[id] })),
          reason: requirement.reason,
          sourceUrl: requirement.source_url,
          ...(requirement.review ? { review: requirement.review } : {}),
        }));
        return {
          component,
          hasTests: components.includes(component),
          section508: section508Verdict(criteria),
          criteria,
          // With known bugs switched on, a known issue's tests are expected to
          // fail where it is registered; they are listed under the issue.
          failedTests: byTestCode(
            componentTests.filter(
              (test) =>
                test.state === "failed" &&
                !(run.knownBugsEnabled && issueTags(test).length),
            ),
          ),
          setupErrors: crashes.map(crashFailure),
          knownIssueTests: unique(componentTests.flatMap(issueTags))
            .sort()
            .map((issue) => {
              const tagged = componentTests.filter((test) =>
                issueTags(test).includes(issue),
              );
              const inState = (state) =>
                byTestCode(tagged.filter((test) => test.state === state));
              return run.knownBugsEnabled
                ? {
                    issue,
                    switchedOff: [],
                    failed: inState("failed"),
                    passed: inState("passed"),
                  }
                : {
                    issue,
                    switchedOff: inState("skipped"),
                    failed: [],
                    passed: [],
                  };
            })
            .filter(
              ({ switchedOff, failed, passed }) =>
                switchedOff.length || failed.length || passed.length,
            ),
          unmappedIds,
          testsWithoutId: componentTests
            .filter((test) => test.ids.length === 0)
            .map((test) => `${test.project}: ${test.fullName}`),
        };
      },
    ),
  };
}

// Everything below renders the report for readers who are not accessibility
// specialists: plain words first, check IDs and technical causes last.
export const results = {
  met: {
    label: "Met",
    meaning:
      "Every automated test for this requirement passed. A test of a feature a browser does not have, such as high contrast in Safari, runs only where the feature exists, and the component page says so. Where the requirement also depends on content each site writes, such as link text, the component page says what each site checks.",
  },
  "human-reviewed": {
    label: "Human-reviewed",
    meaning:
      "Every automated test for this requirement passed, and a named person judged what the tests cannot: whether the wording they keep is clear, or the part of the requirement they leave out. The component page says who, when and what they found.",
  },
  "awaiting-review": {
    label: "Awaiting review",
    meaning:
      "Every automated test for this requirement passed, but they only check that the wording stays as written. Whether it is clear is a person's judgment, which a test cannot make, and nobody has recorded one yet.",
  },
  "partly-tested": {
    label: "Partly tested",
    meaning:
      "Every automated test for this requirement passed, but they cover only part of it. The component page says which part has no test yet; a test of that part or a person's review of it completes the requirement.",
  },
  "not-met": {
    label: "Failing",
    meaning:
      "A test for this requirement failed. This is a new problem (a regression), and CI blocks the change until it is fixed.",
  },
  "not-met-known-issue": {
    label: "Known defect",
    meaning: `${config.project} does not meet this requirement yet. The cause is known and described under "Known defects and limitations". Its test is switched off until the fix lands, so it cannot block unrelated work, and it switches back on once the defect is fixed.`,
  },
  "awaiting-triage": {
    label: "Awaiting triage",
    meaning: `A test for this requirement found a suspected ${config.project} defect that the maintainers have not confirmed yet. Its test is switched off until they confirm it and file a GitHub issue, or find it is not a defect, so the requirement is not evaluated until then. The suspected cause is described under "Known defects and limitations".`,
  },
  "platform-limitation": {
    label: "Not verified: platform limitation",
    meaning: `A test for this requirement is switched off in a browser or screen reader because of a limitation in that browser or reader, not a ${config.project} defect, so the requirement cannot be verified there. The limitation is described under "Known defects and limitations". Everything else that ran passed.`,
  },
  incomplete: {
    label: "Needs more evidence",
    meaning:
      "Everything that ran passed, but some tests for this requirement did not run, for example because the Mac that runs the VoiceOver screen reader could not start.",
  },
  untested: {
    label: "Untested",
    meaning:
      "The requirement applies to the component, but no automated test covers it yet.",
  },
  unreviewed: {
    label: "Not reviewed yet",
    meaning:
      "The requirement applies only if the component has a particular feature or content, such as video or a time limit, and nobody has checked yet whether it does.",
  },
  "standard-interpretation": {
    label: "Satisfied by the standard",
    meaning:
      "The standard's own published interpretation says this requirement is always satisfied for this kind of content, so no test applies and none is counted; the component page cites the interpretation. For HTML that is 4.1.1 Parsing. The harness still checks markup validity, as a project requirement.",
  },
  "consumer-responsibility": {
    label: "Page-level (site team)",
    meaning:
      "The requirement is about a whole page or site, not a single component: for example, every page needs a title and a declared language, and navigation must stay consistent across pages. A component cannot meet it alone, so the team building the site checks it on their own pages.",
  },
  "not-triggered": {
    label: "Not triggered (triaged)",
    meaning:
      "Someone read the component's code and found no feature this requirement is about. For example, a checkbox has no video, so the caption rules don't apply. No test proves it; the requirement is reviewed again if the component changes.",
  },
};

export const verdictLabels = {
  failing: "Failing",
  "known-defect": "Known defect",
  gaps: "Gaps",
  met: "Met",
};

const standards = {
  section508: "Section 508",
  "additional-wcag21": "WCAG 2.1",
  "additional-wcag22": "WCAG 2.2",
  project: config.project,
};

const environmentNames = {
  chromium: "Chrome",
  firefox: "Firefox",
  webkit: "Safari",
  "chromium-touch": "Android phone (emulated)",
  "webkit-touch": "iPhone (emulated)",
  "chromium-zoom": "Chrome at high zoom",
  unit: "HTML checks",
  "macos-voiceover": "Safari with VoiceOver on a Mac",
  "windows-nvda": "Chrome with NVDA on Windows",
  "windows-contrast": "Windows high contrast",
};
const environmentRank = Object.keys(environmentNames);

// Environments that need their own test machine, named for readers who see
// them missing from a run.
const separateJobs = {
  "macos-voiceover": "VoiceOver screen reader tests on a Mac",
  "windows-nvda": "NVDA screen reader tests on Windows",
  "windows-contrast": "Windows high contrast tests",
};

const scopeNotes = {
  "consumer-example":
    "Tested on a sample page that uses the component; each site still checks its own pages.",
  "device-emulation": "Tested with emulated phones, not physical devices.",
};

const suspectedDefect = `Suspected ${config.project} defect, awaiting triage by the maintainers`;

const kindNames = {
  "core-bug": `${config.project} defect`,
  "platform-gap": `Platform limitation, not a ${config.project} defect`,
  "absent-feature": "Not applicable: the platform has no such feature",
};

const titleCase = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const listFormat = new Intl.ListFormat("en", { type: "conjunction" });
const list = (items) => listFormat.format(items);
const environmentLabels = (environments) =>
  [...new Set(environments)]
    .sort(
      (left, right) =>
        environmentRank.indexOf(left) - environmentRank.indexOf(right),
    )
    .map((environment) => environmentNames[environment] ?? environment);
const environmentList = (environments) => list(environmentLabels(environments));
const testResults = (count) =>
  `${count} test ${count === 1 ? "result" : "results"}`;
const escape = (text) => String(text).replaceAll("|", "\\|");
const requirementLink = ({ criterion, name, sourceUrl }) =>
  sourceUrl ? `[${criterion}](${sourceUrl}) ${name}` : `${criterion} ${name}`;
// A test's source, linked when the renderer knows where the code lives.
const sourceLinkText = (text, test, sourceLink) => {
  const url = test && sourceLink?.(test.file, test.line);
  return url ? `[${text}](${url})` : text;
};
const checkLink = (check, sourceLink) =>
  sourceLinkText(check.id, check.tests?.[0], sourceLink);
// A table cell with more check links than this folds them into one expanding
// "N checks" item, so the table stays readable. Markdown links do not render
// inside HTML there, so each link inside is an HTML anchor.
const checkCellLimit = 5;
const htmlEscape = (text) =>
  String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function checkCell(checks, sourceLink) {
  if (checks.length <= checkCellLimit)
    return checks.map((check) => checkLink(check, sourceLink)).join(", ");
  const anchors = checks.map((check) => {
    const test = check.tests?.[0];
    const url = test && sourceLink?.(test.file, test.line);
    return url
      ? `<a href="${htmlEscape(url)}">${htmlEscape(check.id)}</a>`
      : htmlEscape(check.id);
  });
  return `<details><summary>${checks.length} checks</summary>${anchors.join(", ")}</details>`;
}
const testLocation = (test, sourceLink) =>
  test.line
    ? sourceLinkText(
        `${path.posix.basename(test.file)} line ${test.line}`,
        test,
        sourceLink,
      )
    : path.posix.basename(test.file);
// An error message as inline code, so markup in it shows as written.
const inlineCode = (text) => {
  const fence = "`".repeat(
    Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length)) + 1,
  );
  return fence.length > 1
    ? `${fence} ${text} ${fence}`
    : `${fence}${text}${fence}`;
};
// One list item per test (from byTestCode): its code, its name, where it had
// this result and, beneath it, the first line of each distinct error.
const testItems = (tests, sourceLink, { verb, indent = "", prefix = "" }) =>
  tests.flatMap((test) => [
    `${indent}- ${prefix}${testLocation(test, sourceLink)} ${escape(test.name)}. ${verb} ${environmentList(test.environments)}.`,
    ...test.errors.map(
      ({ message, environments }) =>
        `${indent}  - ${test.errors.length > 1 ? `${environmentList(environments)}: ` : ""}${inlineCode(message)}`,
    ),
  ]);
const anchor = (text) => text.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");
// The configuration's spelling of a component's name, or its directory name
// in title case. The OpenACR drafts name their products with it too.
export const componentName = (component) =>
  config.componentNames[component] ?? titleCase(component.replaceAll("-", " "));
const issueWhere = ({ environments }) =>
  environments === "all"
    ? "every environment"
    : `${environmentList(environments)} only`;
// Environments whose tests for these checks did not run: absent from the
// run, or skipped without a known issue.
const missingEnvironments = (checks) => [
  ...new Set(
    checks.flatMap((check) => [...check.missingIn, ...check.skippedIn]),
  ),
];

// Where a check has nothing to verify, and why, after its outcome.
const absentNote = ({ absentIn = [], absentFeatures: features = [] }) =>
  absentIn.length
    ? ` Not applicable in ${environmentList(absentIn)} (${features.join(", ")}).`
    : "";

// One check's outcome, in words.
function describeCheck(check) {
  return `${describeOutcome(check)}${absentNote(check)}`;
}

function describeOutcome(check) {
  const passed = `passed in ${environmentList(check.passedIn)} (${testResults(check.passed)})`;
  const passedElsewhere = check.passed ? `; ${passed}` : "";
  const notRun = [
    check.skippedIn.length && `skipped in ${environmentList(check.skippedIn)}`,
    check.missingIn.length &&
      `not part of this run in ${environmentList(check.missingIn)}`,
  ].filter(Boolean);
  switch (check.status) {
    case "passing":
      return `${titleCase(passed)}.`;
    case "partial":
      return `${titleCase(passed)}; ${notRun.join("; ")}.`;
    case "failing":
      return `Failed (${testResults(check.failed)})${passedElsewhere}.`;
    case "known-issue":
      return `Switched off for known defect ${check.issues.join(", ")}${passedElsewhere}.`;
    case "awaiting-triage":
      return `Switched off for suspected defect ${check.issues.join(", ")}, awaiting triage${passedElsewhere}.`;
    case "platform-gap":
      return `Switched off in ${environmentList(check.blockedIn)} for platform limitation ${check.issues.join(", ")}${passedElsewhere}.`;
    case "no-evidence":
      return check.declaredIn.length
        ? `Not part of this run; runs in ${environmentList(check.declaredIn)}.`
        : "No test yet.";
    default:
      return `${titleCase(notRun.join("; "))}.`;
  }
}

// The "How it was tested" cell of the requirement table.
function describeCriterion(criterion) {
  const { checks, status, scope } = criterion;
  const passing = checks.filter((check) =>
    ["passing", "partial"].includes(check.status),
  );
  const passedIn = environmentList(passing.flatMap((c) => c.passedIn));
  const others = passing.length ? ` Other checks passed in ${passedIn}.` : "";
  const allPassed = `${checks.length === 1 ? "1 check" : `${checks.length} checks`} passed in ${passedIn}.`;
  let text;
  if (status === "met") text = allPassed;
  else if (status === "partly-tested")
    text = `${allPassed} They cover only part of the requirement. Scope: ${criterion.reason}`;
  else if (status === "human-reviewed") {
    const { reviewer, date, judgment } = criterion.review;
    text =
      criterion.coverage === "partial"
        ? `${allPassed} ${reviewer} reviewed the part they leave out on ${date}: ${judgment} Scope: ${criterion.reason}`
        : `${allPassed} ${reviewer} judged the wording ${checks.length === 1 ? "it keeps" : "they keep"} on ${date}: ${judgment}`;
  } else if (status === "awaiting-review")
    text = `${allPassed} ${checks.length === 1 ? "It keeps" : "They keep"} the wording as written; whether it is clear awaits a person's review.`;
  else if (status === "not-met")
    text = `Failing: ${checks
      .filter((c) => c.status === "failing")
      .map((c) => c.id)
      .join(", ")}.${others}`;
  else if (status === "not-met-known-issue") {
    const issues = [...new Set(checks.flatMap((c) => c.issues))];
    text = `Blocked by known defect ${issues.map((name) => `[${name}](#${anchor(name)})`).join(", ")}.${others}`;
  } else if (status === "awaiting-triage") {
    const suspected = checks.filter((c) => c.status === "awaiting-triage");
    const issues = [...new Set(suspected.flatMap((c) => c.issues))];
    text = `Not evaluated: suspected defect ${issues.map((name) => `[${name}](#${anchor(name)})`).join(", ")} awaits triage.${others}`;
  } else if (status === "platform-limitation") {
    const blocked = checks.filter((c) => c.status === "platform-gap");
    const issues = [...new Set(blocked.flatMap((c) => c.issues))];
    const passedAnywhere = checks.flatMap((c) => c.passedIn);
    text = `Not verified in ${environmentList(blocked.flatMap((c) => c.blockedIn))} because of ${issues.map((name) => `[${name}](#${anchor(name)})`).join(", ")}, ${issues.length === 1 ? "a platform limitation" : "platform limitations"}.${passedAnywhere.length ? ` Passed in ${environmentList(passedAnywhere)}.` : ""}`;
  } else if (status === "incomplete") {
    const missing = checks.flatMap((c) => c.missingIn);
    const skipped = checks.flatMap((c) => c.skippedIn);
    text = [
      missing.length && `Waiting on ${environmentList(missing)} tests.`,
      skipped.length && `Skipped in ${environmentList(skipped)} in this run.`,
    ]
      .filter(Boolean)
      .join(" ");
    text += others;
  } else
    text = criterion.reason
      ? `No test yet. Scope: ${criterion.reason}`
      : "No test yet.";
  const absent = unique(checks.flatMap((check) => check.absentFeatures ?? []));
  for (const name of absent) text += ` ${issuesByName[name].summary}`;
  if (siteContent(criterion)) text += ` ${siteContent(criterion)}`;
  return scopeNotes[scope] && status !== "untested"
    ? `${text} ${scopeNotes[scope]}`
    : text;
}

function renderRun(run, declaredEnvironments) {
  const finished = run.finishedAt
    ? `${run.finishedAt.slice(0, 16).replace("T", " ")} UTC`
    : "unknown";
  const missing = declaredEnvironments.filter(
    (environment) => !run.environments.includes(environment),
  );
  const lines = [
    `- **Code tested:** commit \`${run.commit.slice(0, 9)}\`${run.workingTreeDirty ? ", plus changes that were not yet committed" : ""}.`,
    `- **Finished:** ${finished}.`,
    `- **Ran in:** ${environmentList(run.environments)}.`,
  ];
  if (missing.length)
    lines.push(
      "- **Not in this run:**",
      ...missing.map(
        (environment) =>
          `  - ${titleCase(separateJobs[environment] ?? environmentNames[environment] ?? environment)}.`,
      ),
    );
  const errors = [
    run.crashedFiles &&
      `${run.crashedFiles} test ${run.crashedFiles === 1 ? "file" : "files"} failed to load or set up, so ${run.crashedFiles === 1 ? "its" : "their"} tests count as failing`,
    run.unhandledErrors &&
      `${run.unhandledErrors} unhandled ${run.unhandledErrors === 1 ? "error" : "errors"}`,
  ].filter(Boolean);
  if (errors.length)
    lines.push(`- **Errors outside tests:** ${errors.join("; ")}.`);
  lines.push(
    run.knownBugsEnabled
      ? "- **Known defects:** their tests were switched on for this run, so they are expected to fail."
      : "- **Known defects:** their tests were switched off, as in every normal run.",
  );
  return lines;
}

const count = (criteria, status, profiles) =>
  criteria.filter(
    (criterion) =>
      criterion.status === status &&
      (!profiles || profiles.includes(criterion.profile)),
  ).length;

const applies = (criterion) =>
  !Object.values(uncheckedScopes).includes(criterion.status);

function renderComponent(
  {
    component,
    hasTests,
    criteria,
    failedTests,
    setupErrors,
    knownIssueTests,
    unmappedIds,
    testsWithoutId,
  },
  sourceLink,
) {
  const name = componentName(component);
  const tested = criteria.filter(applies);
  const lines = [`# ${name}`, "", "[All components](README.md)"];
  if (!hasTests)
    lines.push(
      "",
      `No tests are written for the ${name.toLowerCase()} yet. Its requirements come from \`${directory(component)}/requirements.csv\`, started from \`${config.catalog}/component-applicability.csv\` and triaged from the component's templates, JavaScript and stories; each row is confirmed when its tests are written.`,
    );
  lines.push(
    "",
    `| Result | Section 508 | WCAG 2.1 and 2.2 | ${config.project} |`,
    "| --- | --- | --- | --- |",
  );
  for (const [status, { label }] of Object.entries(results))
    lines.push(
      `| ${label} | ${count(criteria, status, ["section508"])} | ${count(criteria, status, ["additional-wcag21", "additional-wcag22"])} | ${count(criteria, status, ["project"])} |`,
    );

  const expectedFailures = knownIssueTests.some(({ failed }) => failed.length);
  if (failedTests.length || setupErrors.length) {
    lines.push(
      "",
      "## Failing tests",
      "",
      ...testItems(failedTests, sourceLink, { verb: "Failed in" }),
      ...unique(setupErrors).map((error) => `- ${escape(error)}`),
    );
    if (expectedFailures)
      lines.push(
        "",
        'Tests of known defects that failed as expected are listed under "Known defects and limitations".',
      );
  }

  const issueNamesHere = unique([
    ...criteria.flatMap((criterion) =>
      criterion.checks.flatMap((check) => check.issues),
    ),
    ...knownIssueTests.map(({ issue }) => issue),
  ]).sort();
  if (issueNamesHere.length) {
    lines.push("", "## Known defects and limitations");
    for (const issueName of issueNamesHere) {
      const issue = issuesByName[issueName];
      const affected = criteria.filter((criterion) =>
        criterion.checks.some((check) => check.issues.includes(issueName)),
      );
      const { switchedOff, failed, passed } = knownIssueTests.find(
        (entry) => entry.issue === issueName,
      ) ?? { switchedOff: [], failed: [], passed: [] };
      const testList = (heading, tests, verb) =>
        tests.length
          ? [
              `- **${heading}:**`,
              ...testItems(tests, sourceLink, { verb, indent: "  " }),
            ]
          : [];
      lines.push(
        "",
        `<a id="${anchor(issueName)}"></a>**${issueName}.** ${issue.summary}`,
        "",
        `- **Type:** ${awaitsTriage(issue) ? suspectedDefect : (kindNames[issue.kind] ?? issue.kind)}, in ${issueWhere(issue)}.`,
        ...(issue.issue ? [`- **Issue:** ${issue.issue}`] : []),
        ...(affected.length
          ? [
              `- **Blocks:** ${affected.map((criterion) => `${criterion.criterion} ${criterion.name}`).join("; ")}.`,
            ]
          : []),
        `- **Technical cause:** ${issue.description}`,
        ...testList("Switched-off tests", switchedOff, "Switched off in"),
        ...testList(
          "Failed as expected with known defects switched on",
          failed,
          "Failed in",
        ),
        ...testList(
          "Passed with known defects switched on, so the defect may be fixed there",
          passed,
          "Passed in",
        ),
      );
    }
  }

  const incomplete = criteria.filter(
    (criterion) => criterion.status === "incomplete",
  );
  if (incomplete.length) {
    lines.push(
      "",
      "## Needs more evidence",
      "",
      "Everything that ran for these requirements passed. They are complete once these tests run too:",
      "",
    );
    const byEnvironment = new Map();
    for (const criterion of incomplete)
      for (const environment of missingEnvironments(criterion.checks))
        byEnvironment.set(environment, [
          ...(byEnvironment.get(environment) ?? []),
          criterion,
        ]);
    for (const [environment, waiting] of byEnvironment)
      lines.push(
        `- ${titleCase(separateJobs[environment] ?? environmentNames[environment] ?? environment)}: ${waiting.map((criterion) => `${criterion.criterion} ${criterion.name}`).join("; ")}.`,
      );
  }

  const awaiting = criteria.filter((criterion) =>
    ["awaiting-review", "partly-tested"].includes(criterion.status),
  );
  if (awaiting.length)
    lines.push(
      "",
      "## Reviews awaiting a person",
      "",
      `The tests for these requirements pass but cannot settle them. A person who judges one adds it to the ${component}'s \`reviews.csv\` with their GitHub user name, the date and what they found, and it then reads human-reviewed. A partly tested requirement can get a test of the part it leaves out instead.`,
      "",
      ...awaiting.map(
        (criterion) =>
          `- **${requirementLink(criterion)}** (${standards[criterion.profile]}): ${criterion.status === "awaiting-review" ? "Whether the wording its tests keep is clear." : untestedPart(criterion)}`,
      ),
    );

  lines.push(
    "",
    "## Requirements the component must meet",
    "",
    "| Requirement | What it asks for | Standard | Result | How it was tested | Tests |",
    "| --- | --- | --- | --- | --- | --- |",
  );
  for (const criterion of tested)
    lines.push(
      `| ${requirementLink(criterion)} | ${escape(criterion.summary ?? "")} | ${standards[criterion.profile] ?? criterion.profile} | ${results[criterion.status].label} | ${escape(describeCriterion(criterion))} | ${escape(checkCell(criterion.checks, sourceLink))} |`,
    );

  const unreviewed = criteria.filter(
    (criterion) => criterion.status === "unreviewed",
  );
  if (unreviewed.length)
    lines.push(
      "",
      "## Requirements not reviewed yet",
      "",
      "Each of these applies only if the component has the feature or content it is about. Whoever writes the component's tests decides which ones apply.",
      "",
      "| Requirement | What it asks for | Standard | What decides it |",
      "| --- | --- | --- | --- |",
      ...unreviewed.map(
        (criterion) =>
          `| ${requirementLink(criterion)} | ${escape(criterion.summary ?? "")} | ${standards[criterion.profile] ?? criterion.profile} | ${escape(criterion.reason)} |`,
      ),
    );

  const pageLevel = criteria.filter(
    (criterion) => criterion.status === "consumer-responsibility",
  );
  if (pageLevel.length)
    lines.push(
      "",
      "## Page-level requirements (site team)",
      "",
      `These apply to whole pages, so the team building a site with the ${component} checks them on their own pages.`,
      "",
      ...pageLevel.map(
        (criterion) =>
          `- **${requirementLink(criterion)}** (${standards[criterion.profile]}): ${criterion.summary ?? ""}`,
      ),
    );

  const shared = tested.filter(siteContent);
  if (shared.length)
    lines.push(
      "",
      "## Content each site checks",
      "",
      `The ${component}'s tests prove its part of these requirements. The rest depends on content each site writes, so the team building a site checks it on their own pages.`,
      "",
      ...shared.map(
        (criterion) =>
          `- **${requirementLink(criterion)}** (${standards[criterion.profile]}): ${siteContent(criterion).slice(siteContentMarker.length)}`,
      ),
    );

  const byStandard = criteria.filter(
    (criterion) => criterion.status === "standard-interpretation",
  );
  if (byStandard.length)
    lines.push(
      "",
      "## Requirements satisfied by the standard",
      "",
      "The standard's own interpretation says these are always satisfied for this kind of content, so no test applies.",
      "",
      "| Requirement | What it asks for | Standard | Interpretation |",
      "| --- | --- | --- | --- |",
      ...byStandard.map(
        (criterion) =>
          `| ${requirementLink(criterion)} | ${escape(criterion.summary ?? "")} | ${standards[criterion.profile] ?? criterion.profile} | ${escape(criterion.reason)} |`,
      ),
    );

  const notTriggered = criteria.filter(
    (criterion) => criterion.status === "not-triggered",
  );
  if (notTriggered.length)
    lines.push(
      "",
      "## Requirements not triggered (triaged)",
      "",
      "| Requirement | What it asks for | What the component lacks |",
      "| --- | --- | --- |",
      ...notTriggered.map(
        (criterion) =>
          `| ${requirementLink(criterion)} | ${escape(criterion.summary ?? "")} | ${escape(criterion.reason)} |`,
      ),
    );

  const firstCheck = criteria.flatMap((criterion) => criterion.checks)[0];
  if (firstCheck) {
    lines.push(
      "",
      "<details>",
      `<summary>${name}: the tests behind each result</summary>`,
      "",
      `Each test name starts with a check ID, such as \`${firstCheck.id}\`. The component's \`requirements.csv\` maps check IDs to requirements; one check can support several requirements.${sourceLink ? " Each check ID links to its test's code: the failed or switched-off test when there is one." : ""}`,
    );
    for (const criterion of tested) {
      lines.push(
        "",
        `**${criterion.criterion} ${criterion.name}: ${results[criterion.status].label}**`,
        "",
      );
      for (const check of criterion.checks) {
        const related = (check.tests ?? []).slice(1);
        const relatedLinks =
          sourceLink && related.length
            ? `: ${related.map((test) => testLocation(test, sourceLink)).join(", ")}`
            : "";
        const more =
          check.testCount > 1
            ? ` (and ${check.testCount - 1} related ${check.testCount === 2 ? "test" : "tests"}${relatedLinks})`
            : "";
        lines.push(
          `- ${sourceLinkText(`\`${check.id}\``, check.tests?.[0], sourceLink)} ${escape(check.title ?? "")}${more}. ${describeCheck(check)}`,
        );
      }
      if (!criterion.checks.length) lines.push("- No test yet.");
      if (criterion.reason) lines.push(`- Scope: ${escape(criterion.reason)}`);
    }
    lines.push("", "</details>");
  }

  if (unmappedIds.length || testsWithoutId.length) {
    lines.push("", "## Housekeeping", "");
    if (unmappedIds.length)
      lines.push(
        `- Check IDs with tests but no row in requirements.csv: ${unmappedIds.join(", ")}.`,
      );
    if (testsWithoutId.length)
      lines.push(`- Tests without a check ID: ${testsWithoutId.length}.`);
  }
  return lines;
}

// A red run's failures, on the overview because it is also the CI job
// summary, the first page a reader opens. Test links point at the code, not at
// other report pages, so they work there too. The list stops at
// overviewFailureLimit, so a run that broke every test stays well under the
// job summary's 1 MiB limit; component pages list every failure. Tests
// switched off for known issues stay on component pages: there are too many
// to list here, and they do not make a run red.
const overviewFailureLimit = 50;
function renderFailures(componentReports, sourceLink) {
  const items = componentReports.flatMap(
    ({ component, failedTests, setupErrors }) => [
      ...failedTests.map((test) => ({ component, test })),
      ...unique(setupErrors).map((error) => ({ component, error })),
    ],
  );
  if (items.length === 0) return [];
  const hidden = items.length - overviewFailureLimit;
  return [
    "",
    "## Failing tests",
    "",
    ...items
      .slice(0, overviewFailureLimit)
      .flatMap(({ component, test, error }) =>
        test
          ? testItems([test], sourceLink, {
              verb: "Failed in",
              prefix: `${componentName(component)}: `,
            })
          : [`- ${componentName(component)}: ${escape(error)}`],
      ),
    ...(hidden > 0
      ? [
          "",
          `${hidden} more ${hidden === 1 ? "failure is" : "failures are"} listed on ${hidden === 1 ? "its component's page" : "their components' pages"}.`,
        ]
      : []),
  ];
}

// The overview tracks every component; each component gets its own page.
// sourceLink(file, line), when given, returns the URL of a test's code so
// each check ID links to the test behind it.
export function renderReport(report, { sourceLink } = {}) {
  const withTests = report.components.filter(({ hasTests }) => hasTests);
  const statuses = Object.keys(results);
  const counts = (criteria) =>
    statuses.map((status) => count(criteria, status)).join(" | ");
  const verdictTotals = (componentReports) =>
    Object.entries(verdictLabels)
      .map(([verdict, label]) => [
        componentReports.filter(({ section508 }) => section508 === verdict)
          .length,
        label,
      ])
      .filter(([total]) => total)
      .map(([total, label]) => `${total} ${label.toLowerCase()}`)
      .join(", ");
  const overview = [
    "# Accessibility test report",
    "",
    `This report lists the accessibility requirements that apply to each ${config.project} component and shows, for each one, whether automated tests prove the component meets it. It is evidence for Section 508 conformance, the record CI uses to catch regressions and the tracker for components whose tests are not written yet.`,
    "",
    "Automated tests are strong evidence, but not the whole picture: a person still reviews things a test cannot judge, such as whether wording is clear, and physical phones and assistive technology are only partly covered.",
    "",
    "## How to read this report",
    "",
    "| Result | What it means |",
    "| --- | --- |",
    ...Object.values(results).map(
      ({ label, meaning }) => `| ${label} | ${escape(meaning)} |`,
    ),
    "",
    `**Section 508 column.** Each component's Section 508 requirements in one word: ${verdictLabels.failing} if any fails; otherwise ${verdictLabels["known-defect"]} if any has one; otherwise ${verdictLabels.gaps} if any is not fully proven by tests (${list(verdicts.find(([verdict]) => verdict === "gaps")[1].map((status) => results[status].label.toLowerCase()))}); otherwise ${verdictLabels.met}. Page-level requirements, ones that aren't triggered and ones the standard records as satisfied leave a component met.`,
    "",
    `**Standards.** Section 508 is the federal law for government technology; it requires WCAG 2.0 levels A and AA. WCAG 2.1 and 2.2 add newer requirements that Section 508 does not require yet; they are tracked because they are current best practice. ${config.project} rows are extra expectations the project sets for itself.`,
    "",
    "## About this run",
    "",
    ...renderRun(report.run, report.declaredEnvironments),
    ...renderFailures(report.components, sourceLink),
    "",
    "## Components",
    "",
    `Tests are written for ${withTests.length} of ${report.components.length} components. The rest list the requirements they still have to cover.`,
    "",
    `| Component | Tests | Section 508 | ${Object.values(results)
      .map(({ label }) => label)
      .join(" | ")} |`,
    `| --- | --- | --- |${" --- |".repeat(statuses.length)}`,
    ...report.components.map(
      ({ component, hasTests, section508, criteria }) =>
        `| [${componentName(component)}](${component}.md) | ${hasTests ? "Written" : "Not started"} | ${verdictLabels[section508]} | ${counts(criteria)} |`,
    ),
    `| **All components** | ${withTests.length} written | ${verdictTotals(report.components)} | ${counts(report.components.flatMap(({ criteria }) => criteria))} |`,
  ];
  return {
    "README.md": `${overview.join("\n")}\n`,
    ...Object.fromEntries(
      report.components.map((component) => [
        `${component.component}.md`,
        `${renderComponent(component, sourceLink).join("\n")}\n`,
      ]),
    ),
  };
}

// The overview for a page that does not hold the other report files, such as
// the CI job summary: component names stay, links to their pages go.
export const summaryMarkdown = (overview) =>
  overview.replace(/\[([^\]]+)\]\([a-z0-9-]+\.md\)/g, "$1");

// In CI a check links to its test on GitHub at the commit that ran; the
// report is downloaded as an artifact, away from the code. A local report
// links to the working tree, which is the code it ran.
function testSourceLink(run, directoryOut) {
  const { GITHUB_SERVER_URL: server, GITHUB_REPOSITORY: repository } =
    process.env;
  if (server && repository && run.commit !== "unknown" && !run.workingTreeDirty)
    return (file, line) =>
      `${server}/${repository}/blob/${run.commit}/${file}#L${line}`;
  return (file, line) =>
    `${path
      .relative(path.resolve(directoryOut), path.join(root, file))
      .split(path.sep)
      .join("/")}#L${line}`;
}

async function main(argv) {
  const outIndex = argv.indexOf("--out");
  const out = outIndex === -1 ? undefined : argv[outIndex + 1];
  const sources = argv.filter(
    (argument, index) =>
      argument !== "--out" && (outIndex === -1 || index !== outIndex + 1),
  );
  if (sources.length === 0) sources.push("test-results/all/evidence.json");
  const evidenceFiles = await Promise.all(
    sources.map(async (source) => ({
      source,
      ...JSON.parse(await readFile(source, "utf8")),
    })),
  );
  const report = buildReport(
    await readAllRequirements(),
    evidenceFiles,
    await readInventory(),
  );
  const directoryOut =
    out ?? path.join(path.dirname(sources[0]), "requirements-report");
  const files = renderReport(report, {
    sourceLink: testSourceLink(report.run, directoryOut),
  });
  await mkdir(directoryOut, { recursive: true });
  await writeFile(
    path.join(directoryOut, "report.json"),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  for (const [name, markdown] of Object.entries(files))
    await writeFile(path.join(directoryOut, name), markdown);
  process.stdout.write(summaryMarkdown(files["README.md"]));
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  await main(process.argv.slice(2));
