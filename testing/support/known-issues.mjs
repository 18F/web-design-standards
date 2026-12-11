// Known defects that keep an otherwise correct assertion from passing. A test
// names its issue with a Vitest tag, for example `{ tags: ["CB-MIXED-STATE-MISSING"] }`.
// Test titles never change with the environment: this registry decides where
// the tagged test is skipped, and the report shows the issue beside the check.
//
// Each component registers its own issues in
// testing/components/usa-<name>/known-issues.mjs, as `export const
// knownIssues = [...]`, named with the component's check-ID prefix. This file
// holds only issues that affect several components. The component files are
// loaded with require, as the design-system adapter is, so they must have no
// top-level await: the configuration loads this module, and so do engine
// tests inside Vitest workers.
//
// kind:
//   core-bug      Behavior of the project under test (USWDS here) that fails
//                 the requirement. Fix upstream.
//   platform-gap  A browser or assistive-technology limitation outside the
//                 project. The report names the project from the harness
//                 configuration.
//   absent-feature A feature the environment does not have, such as a
//                 high-contrast mode in Safari. Its tests have nothing to
//                 verify there, so the report counts the check as proven
//                 without that environment and names the feature it lacks.
// environments: the project environments where the test is skipped, or "all".
// summary:      one plain-language sentence for the requirements report, written
//               for readers who are not accessibility specialists.
// description:  the technical cause, for the engineer who fixes it.
// issue:        for a core-bug, the GitHub issue a maintainer filed after
//               confirming the defect. Until it has one, the report shows the
//               core-bug as a suspected defect awaiting triage, and the OpenACR
//               drafts leave its criteria not evaluated.
//
// Set RUN_KNOWN_BUGS=1 to run every tagged test. Remove an entry, and its tags,
// once the defect is fixed; the test then gates regressions like any other.
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { root } from "./harness-config.mjs";
import {
  directory,
  suffixEnvironments,
  trackedComponents,
} from "./vitest-projects.mjs";

export const issueKinds = ["core-bug", "platform-gap", "absent-feature"];

export const sharedKnownIssues = [
  {
    name: "WEBKIT-FORCED-COLORS",
    kind: "absent-feature",
    environments: ["webkit"],
    summary:
      "Safari has no high-contrast mode, so high-contrast checks run only in Chrome, Firefox and Windows high contrast.",
    description:
      "Playwright WebKit matches (forced-colors: active) but keeps authored colors instead of substituting system colors, so forced-colors checks would inspect the ordinary rendering. expectForcedColorsApplied in testing/support/forced-colors.mjs fails when a browser only matches the media query.",
  },
];

// Each component's own issues, keyed by component.
export const componentKnownIssues = Object.fromEntries(
  trackedComponents
    .map((component) => [
      component,
      path.join(root, directory(component), "known-issues.mjs"),
    ])
    .filter(([, file]) => existsSync(file))
    .map(([component, file]) => [
      component,
      createRequire(import.meta.url)(file).knownIssues,
    ]),
);

export const knownIssues = [
  ...sharedKnownIssues,
  ...Object.values(componentKnownIssues).flat(),
];

export const issueEnvironments = [
  ...new Set(Object.values(suffixEnvironments).flat()),
  "pwsh",
  "macos-voiceover",
  "windows-nvda",
];

export function checkEnvironments({ name, environments }) {
  const valid =
    environments === "all" ||
    (Array.isArray(environments) &&
      environments.length > 0 &&
      environments.every((environment) =>
        issueEnvironments.includes(environment),
      ));
  if (!valid)
    throw new Error(
      `Known issue ${name}: environments must be "all" or a list of ${issueEnvironments.join(", ")}; got ${JSON.stringify(environments)}`,
    );
}

const issueUrl = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/issues\/\d+$/;

export function checkIssueLink({ name, kind, issue }) {
  if (issue === undefined) return;
  if (kind !== "core-bug" || typeof issue !== "string" || !issueUrl.test(issue))
    throw new Error(
      `Known issue ${name}: issue must be the GitHub issue URL of a confirmed core-bug; got ${JSON.stringify(issue)}`,
    );
}

export const isConfirmedDefect = ({ kind, issue }) =>
  kind === "core-bug" && Boolean(issue);

export const awaitsTriage = ({ kind, issue }) => kind === "core-bug" && !issue;

for (const issue of knownIssues) {
  checkEnvironments(issue);
  checkIssueLink(issue);
}

export const runKnownBugs = process.env.RUN_KNOWN_BUGS === "1";

// Tags that classify harness self-checks. Neither counts as requirement
// evidence in the report.
const harnessTags = [
  {
    name: "control",
    description:
      "Negative control: proves the named check fails on a deliberately broken fixture.",
  },
  {
    name: "prerequisite",
    description:
      "Environment prerequisite: proves the browser or reader can run the suite.",
  },
];

export const harnessTagNames = harnessTags.map(({ name }) => name);

// Tags that qualify requirement evidence. A reviewed-copy test compares
// shipped wording with text a person judged clear; it keeps that wording from
// changing but cannot judge new wording, so the report shows a requirement
// resting only on such tests as awaiting review rather than met, until a
// person records a review in the component's reviews.csv.
const evidenceTags = [
  {
    name: "reviewed-copy",
    description:
      "Reviewed copy: asserts shipped wording that a person judged, so it guards the wording rather than judging it.",
  },
];

export const evidenceTagNames = evidenceTags.map(({ name }) => name);

// Whether an issue skips its tests in a project environment.
export const skipsIn = ({ environments }, environment) =>
  environments === "all" || environments.includes(environment);

// Vitest merges the options of every tag on a test, so an issue that does
// not apply leaves skip unset: an explicit false would undo another tag's
// skip on the same test.
const knownIssueTags = (environment) =>
  knownIssues.map((issue) => ({
    name: issue.name,
    description: `${issue.kind}: ${issue.description}`,
    ...(!runKnownBugs && skipsIn(issue, environment) && { skip: true }),
  }));

// Vitest tag definitions for one project environment.
export const projectTags = (environment) => [
  ...harnessTags,
  ...evidenceTags,
  ...knownIssueTags(environment),
];
