// A draft OpenACR must never say more than the report does: every report
// status maps to exactly one findings status, failures stay failures, and a
// scope statement is never presented as a result.
import { describe, expect, test } from "vitest";
import {
  PARSING_INTERPRETATION,
  STATUS_MAP,
  reportToFindings,
} from "./acr-findings.mjs";
import { config } from "./harness-config.mjs";
import { results } from "./requirements-report.mjs";

// The harness and its products are named from the configuration, such as
// "USWDS accessibility harness" and "USWDS Checkbox".
const tool = `${config.project} accessibility harness`;

const check = (id, status, overrides = {}) => ({
  id,
  status,
  environments: ["chromium", "firefox"],
  passedIn: status === "passing" ? ["chromium", "firefox"] : [],
  missingIn: [],
  skippedIn: [],
  issues: [],
  ...overrides,
});

const row = (criterion, status, checks = [], overrides = {}) => ({
  criterion,
  name: "Name from the criteria catalog",
  profile: "section508",
  scope: "component",
  coverage: "full",
  status,
  checks,
  reason: "Every control works from the keyboard.",
  ...overrides,
});

const report = (criteria, run = {}) => ({
  generatedAt: "2026-09-30T10:00:00.000Z",
  run: {
    commit: "abc123",
    workingTreeDirty: false,
    knownBugsEnabled: false,
    finishedAt: "2026-09-29T16:02:00.000Z",
    environments: ["chromium", "firefox"],
    unhandledErrors: 0,
    crashedFiles: 0,
    ...run,
  },
  components: [{ component: "checkbox", criteria }],
});

const findingsFor = (criteria, options) =>
  reportToFindings(report(criteria), { issues: [], ...options })[0].findings
    .findings;

describe("status mapping", () => {
  test("covers every status the requirements report writes", () => {
    expect(Object.keys(STATUS_MAP).sort()).toEqual(Object.keys(results).sort());
  });

  test("refuses a status it does not know", () => {
    expect(() => findingsFor([row("2.1.1", "not-applicable")])).toThrow(
      '2.1.1: unknown requirements status "not-applicable"',
    );
  });

  test("sends rows awaiting review to a person instead of supporting them", () => {
    const [finding] = findingsFor([
      row("3.3.2", "awaiting-review", [
        check("CB-C01", "passing", { environments: ["chromium"] }),
      ]),
    ]);
    expect(finding.status).toBe("partly-tested");
    expect(finding.notes).toContain(
      "The tests keep the wording as written; whether it is clear awaits a person's review",
    );
  });

  test("keeps a human-reviewed row human-reviewed and names its reviewer", () => {
    const criteria = [
      row(
        "3.3.2",
        "human-reviewed",
        [check("CB-C01", "passing", { environments: ["chromium"] })],
        {
          review: {
            reviewer: "sample-reviewer",
            date: "2026-10-01",
            judgment: "The label names the choice in plain words.",
          },
        },
      ),
    ];
    const [finding] = findingsFor(criteria);
    expect(finding.status).toBe("human-reviewed");
    expect(finding.notes).toContain(
      "Reviewed by sample-reviewer on 2026-10-01: The label names the choice in plain words.",
    );
  });

  test("maps page-level and triaged rows without labeling their reasons", () => {
    const findings = findingsFor([
      row("2.4.2", "consumer-responsibility", [], {
        scope: "consumer-page",
        reason: "Each page needs a title.",
      }),
      row("1.2.1", "not-triggered", [], {
        scope: "not-triggered",
        reason: "The checkbox has no audio or video.",
      }),
    ]);
    expect(findings).toEqual([
      {
        criterion: "2.4.2",
        component: "web",
        status: "page-level",
        notes: ["Each page needs a title."],
      },
      {
        criterion: "1.2.1",
        component: "web",
        status: "not-triggered",
        notes: ["The checkbox has no audio or video."],
      },
    ]);
  });
});

describe("standard interpretation", () => {
  const interpreted = (criterion, overrides = {}) =>
    row(criterion, "standard-interpretation", [], {
      scope: "standard-interpretation",
      reason:
        "The standard's own errata say 4.1.1 Parsing is always satisfied for HTML content, so this row rests on that interpretation.",
      ...overrides,
    });

  test("cites the row's reason and the criterion's published source", () => {
    const [finding] = findingsFor([interpreted("4.1.1")]);
    expect(finding).toEqual({
      criterion: "4.1.1",
      component: "web",
      status: "standard-interpretation",
      notes: [
        "The standard's own errata say 4.1.1 Parsing is always satisfied for HTML content, so this row rests on that interpretation.",
        PARSING_INTERPRETATION,
      ],
    });
  });

  test("cites only the reason for a criterion without a published source", () => {
    const [finding] = findingsFor([
      interpreted("1.3.1", { reason: "The standard's own note says so." }),
    ]);
    expect(finding.notes).toEqual(["The standard's own note says so."]);
  });

  test("refuses a row without a citation", () => {
    expect(() => findingsFor([interpreted("4.1.1", { reason: "" })])).toThrow(
      "4.1.1: a standard-interpretation row needs a reason that cites the interpretation",
    );
  });

  // The status carries the interpretation; the criterion number no longer
  // does, so a 4.1.1 row with checks is drafted like any other row.
  test("maps a 4.1.1 row with any other status like every row", () => {
    const [met] = findingsFor([
      row("4.1.1", "met", [check("CB-M01", "passing")]),
    ]);
    expect(met.status).toBe("met");
    expect(met.notes).toEqual([
      "Scope of the checks, not a result: Every control works from the keyboard.",
    ]);
  });
});

describe("failures", () => {
  test("affect some of the functionality when any check passed somewhere", () => {
    const [finding] = findingsFor([
      row("2.1.1", "not-met", [
        check("CB-K01", "passing"),
        check("CB-K03", "failing", { passedIn: ["chromium"] }),
      ]),
    ]);
    expect(finding).toMatchObject({ status: "failing", failingShare: "some" });
    expect(finding.notes).toContain(
      "Failing checks: CB-K03 (passed only in chromium)",
    );
  });

  test("affect all of the functionality when every check failed everywhere", () => {
    const [finding] = findingsFor([
      row("2.1.1", "not-met", [check("CB-K05", "failing")]),
    ]);
    expect(finding.failingShare).toBe("all");
    expect(finding.notes).toContain("Failing checks: CB-K05 (passed nowhere)");
  });

  test("affect some of the functionality when another check never ran", () => {
    const [finding] = findingsFor([
      row("4.1.2", "not-met-known-issue", [
        check("CB-S05", "known-issue", { issues: ["CB-STATE-MISSING"] }),
        check("CB-N03", "no-evidence", { environments: [] }),
      ]),
    ]);
    expect(finding).toMatchObject({
      status: "known-defect",
      failingShare: "some",
    });
    expect(finding.evidence).toEqual([
      { id: "CB-S05", environments: ["chromium", "firefox"] },
      { id: "CB-N03" },
    ]);
  });

  test("leave a suspected defect nobody has confirmed for a person, without naming it", () => {
    const [finding] = findingsFor(
      [
        row("4.1.2", "awaiting-triage", [
          check("CB-S05", "awaiting-triage", {
            issues: ["CB-STATE-MISSING"],
          }),
        ]),
      ],
      {
        issues: [
          {
            name: "CB-STATE-MISSING",
            kind: "core-bug",
            summary: "The mixed state is not announced.",
          },
        ],
      },
    );
    expect(finding.status).toBe("untested");
    expect(finding).not.toHaveProperty("issues");
    expect(finding).not.toHaveProperty("failingShare");
    expect(finding.notes).toContain(
      "A test for this criterion is switched off for a suspected defect that the maintainers have not confirmed; see the harness requirements report",
    );
  });

  test("name each known issue with its kind and summary from the registry", () => {
    const [finding] = findingsFor(
      [
        row("4.1.2", "not-met-known-issue", [
          check("CB-S05", "known-issue", { issues: ["CB-STATE-MISSING"] }),
          check("CB-S06", "known-issue", { issues: ["CB-UNREGISTERED"] }),
        ]),
      ],
      {
        issues: [
          {
            name: "CB-STATE-MISSING",
            kind: "core-bug",
            summary: "The mixed state is not announced.",
            issue: "https://github.com/uswds/uswds/issues/1",
          },
        ],
      },
    );
    expect(finding.issues).toEqual([
      {
        id: "CB-STATE-MISSING",
        kind: "core-bug",
        summary: "The mixed state is not announced.",
      },
      {
        id: "CB-UNREGISTERED",
        summary:
          "Known issue CB-UNREGISTERED; see the harness requirements report.",
      },
    ]);
  });
});

describe("notes", () => {
  test("label a checked row's reason as the scope of its checks", () => {
    const [finding] = findingsFor([
      row("2.1.1", "met", [check("CB-K01", "passing")]),
    ]);
    expect(finding.notes).toEqual([
      "Scope of the checks, not a result: Every control works from the keyboard.",
    ]);
  });

  test("keep what each site checks apart from the scope of the checks", () => {
    const [finding] = findingsFor([
      row("2.4.4", "met", [check("CB-S04", "passing")], {
        coverage: "shared",
        reason:
          "Each link sits in its sentence. Left to each site: whether its link text describes its target.",
      }),
    ]);
    expect(finding.status).toBe("met");
    expect(finding.notes).toEqual([
      "Scope of the checks, not a result: Each link sits in its sentence.",
      "Left to each site: whether its link text describes its target.",
    ]);
  });

  test("name the environments where some tests did not run", () => {
    const [finding] = findingsFor([
      row("1.4.3", "incomplete", [
        check("CB-V01", "partial", {
          passedIn: ["chromium"],
          missingIn: ["webkit"],
          skippedIn: ["firefox"],
        }),
      ]),
    ]);
    expect(finding.notes).toContain(
      "Some tests did not run in: webkit, firefox",
    );
  });

  test("say where a feature is absent, and leave the row supported", () => {
    const [finding] = findingsFor(
      [
        row("2.4.7", "met", [
          check("CB-V03", "passing", {
            absentIn: ["webkit"],
            absentFeatures: ["WEBKIT-FORCED-COLORS"],
          }),
        ]),
      ],
      {
        issues: [
          {
            name: "WEBKIT-FORCED-COLORS",
            kind: "absent-feature",
            summary: "Safari has no high-contrast mode.",
          },
        ],
      },
    );
    expect(finding.status).toBe("met");
    expect(finding.issues).toBeUndefined();
    expect(finding.notes).toContain(
      "Not applicable in webkit: Safari has no high-contrast mode.",
    );
  });
});

describe("report", () => {
  test("keeps project rows out of the draft and refuses unknown profiles", () => {
    expect(
      findingsFor([row("APG-RADIO", "met", [], { profile: "project" })]),
    ).toEqual([]);
    expect(() =>
      findingsFor([row("2.1.1", "met", [], { profile: "section999" })]),
    ).toThrow('2.1.1: unknown requirements profile "section999"');
  });

  test("records the run's commit, date, URL and environments", () => {
    const [{ component, findings }] = reportToFindings(
      report([row("2.1.1", "met", [check("CB-K01", "passing")])]),
      {
        issues: [],
        runUrl: "https://github.com/uswds/uswds/actions/runs/1",
        version: "3.13.0",
      },
    );
    expect(component).toBe("checkbox");
    expect(findings).toMatchObject({
      schemaVersion: 1,
      product: { name: `${config.project} Checkbox`, version: "3.13.0" },
      provenance: {
        commit: "abc123",
        workingTreeDirty: false,
        runUrl: "https://github.com/uswds/uswds/actions/runs/1",
        date: "2026-09-29",
      },
      components: ["web"],
      notes: ["Tested in: chromium, firefox"],
    });
  });

  test("names only the kinds of test the run has evidence from", () => {
    const methods = (environments) =>
      reportToFindings(report([], { environments }), { issues: [] })[0].findings
        .evaluationMethods;
    expect(methods(["chromium", "firefox", "unit"])).toBe(
      `The ${tool} ran automated browser tests on the component's example pages; each finding is one row of its requirements report.`,
    );
    expect(
      methods([
        "chromium",
        "macos-voiceover",
        "unit",
        "windows-contrast",
        "windows-nvda",
      ]),
    ).toContain(
      "ran automated browser, screen reader, and Windows high contrast tests",
    );
    expect(methods(["webkit", "windows-nvda"])).toContain(
      "ran automated browser and screen reader tests",
    );
    expect(methods(["unit"])).toContain("ran automated tests");
  });

  test("omits an unknown commit from the provenance", () => {
    const [{ findings }] = reportToFindings(report([], { commit: "unknown" }), {
      issues: [],
    });
    expect(findings.provenance).toEqual({
      date: "2026-09-29",
      tools: [{ name: tool }],
    });
  });

  test("names each product as the report names its component", () => {
    const named = Object.keys(config.componentNames);
    const drafts = reportToFindings(
      {
        ...report([]),
        components: ["checkbox", "date-range-picker", ...named].map(
          (component) => ({ component, criteria: [] }),
        ),
      },
      { issues: [] },
    );
    expect(drafts.map(({ component }) => component)).toEqual([
      "checkbox",
      "date-range-picker",
      ...named,
    ]);
    expect(drafts.map(({ findings }) => findings.product)).toEqual(
      [
        "Checkbox",
        "Date range picker",
        ...named.map((component) => config.componentNames[component]),
      ].map((name) => ({ name: `${config.project} ${name}` })),
    );
  });

  test("refuses a run with known bugs switched on or unhandled errors", () => {
    expect(() =>
      reportToFindings(report([], { knownBugsEnabled: true })),
    ).toThrow("Report run switched known bugs on; draft from a regular run");
    expect(() => reportToFindings(report([], { unhandledErrors: 2 }))).toThrow(
      "Report run had unhandled errors; fix the run first",
    );
    expect(() => reportToFindings({})).toThrow(
      "Report must be a requirements report.json",
    );
  });
});
