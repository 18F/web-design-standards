// A report describes one run of one version of the code, even though CI
// splits that run into one evidence file per job. It also tracks components
// whose tests are not written yet.
import { describe, expect, test } from "vitest";
import { knownIssues } from "./known-issues.mjs";
import {
  buildReport,
  renderReport,
  reviewProblems,
  summaryMarkdown,
} from "./requirements-report.mjs";

const evidence = (component, environment, provenance, ids = []) => ({
  source: `${component}/evidence.json`,
  finishedAt: `2026-09-29T16:0${component === "checkbox" ? 1 : 2}:00.000Z`,
  provenance: {
    commit: "abc123",
    workingTreeDirty: false,
    nativeReader: null,
    knownBugsEnabled: false,
    ...provenance,
  },
  tests: [{ component, environment, ids, tags: [], state: "passed" }],
});

describe("requirements report run", () => {
  test("joins one evidence file per job into a single run", () => {
    const { run } = buildReport({}, [
      evidence("checkbox", "firefox"),
      evidence("radio", "chromium"),
    ]);
    expect(run).toEqual({
      commit: "abc123",
      workingTreeDirty: false,
      knownBugsEnabled: false,
      finishedAt: "2026-09-29T16:02:00.000Z",
      environments: ["chromium", "firefox"],
      unhandledErrors: 0,
      crashedFiles: 0,
    });
  });

  test("refuses evidence from different commits", () => {
    expect(() =>
      buildReport({}, [
        evidence("checkbox", "firefox"),
        evidence("radio", "chromium", { commit: "def456" }),
      ]),
    ).toThrow(/different code or settings/);
  });

  test("refuses to mix runs with known defects switched on and off", () => {
    expect(() =>
      buildReport({}, [
        evidence("checkbox", "firefox"),
        evidence("radio", "chromium", { knownBugsEnabled: true }),
      ]),
    ).toThrow(/different code or settings/);
  });

  test("counts each screen reader as its own environment", () => {
    const requirements = {
      checkbox: [
        { criterion_id: "4.1.2", scope: "component", checkIds: ["CB-N01"] },
      ],
    };
    const inventory = {
      tests: [
        {
          component: "checkbox",
          title: "[CB-N01] Tab announces the checkbox",
          ids: ["CB-N01"],
          tags: [],
          environments: ["native"],
        },
      ],
    };
    const { run, components } = buildReport(
      requirements,
      [
        evidence("checkbox", "native", { nativeReader: "macos-voiceover" }, [
          "CB-N01",
        ]),
      ],
      inventory,
    );
    expect(run.environments).toEqual(["macos-voiceover"]);
    const [criterion] = components[0].criteria;
    expect(criterion.status).toBe("incomplete");
    expect(criterion.checks[0]).toMatchObject({
      status: "partial",
      environments: ["macos-voiceover"],
      missingIn: ["windows-nvda"],
    });
  });
});

describe("components without tests", () => {
  // A made-up component, so no real suite ever gives it tests.
  const requirements = {
    "sample-widget": [
      {
        criterion_id: "2.1.1",
        scope: "component",
        profile: "section508",
        checkIds: [],
        reason: "Enter and Space toggle each accordion button.",
      },
      { criterion_id: "1.2.2", scope: "unreviewed", checkIds: [] },
      { criterion_id: "2.4.2", scope: "consumer-page", checkIds: [] },
    ],
  };

  test("reports their requirements as untested or not reviewed yet", () => {
    const [untested] = buildReport(requirements, [
      evidence("checkbox", "chromium"),
    ]).components;
    expect(untested.hasTests).toBe(false);
    expect(untested.criteria.map(({ status }) => status)).toEqual([
      "untested",
      "unreviewed",
      "consumer-responsibility",
    ]);
  });

  test("get their own page, linked from the overview", () => {
    const files = renderReport(
      buildReport(requirements, [evidence("checkbox", "chromium")]),
    );
    expect(Object.keys(files)).toEqual(["README.md", "sample-widget.md"]);
    expect(files["README.md"]).toContain(
      "| [Sample widget](sample-widget.md) | Not started | Gaps | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 0 | 1 | 0 |",
    );
    expect(files["sample-widget.md"]).toContain(
      "## Requirements not reviewed yet",
    );
  });

  test("say where their requirements come from", () => {
    const files = renderReport(
      buildReport(requirements, [evidence("checkbox", "chromium")]),
    );
    expect(files["sample-widget.md"]).toContain(
      "Its requirements come from `testing/components/usa-sample-widget/requirements.csv`, started from `docs/accessibility/component-applicability.csv` and triaged from the component's templates, JavaScript and stories;",
    );
  });

  test("say what each untested requirement's test must cover", () => {
    const files = renderReport(
      buildReport(requirements, [evidence("checkbox", "chromium")]),
    );
    expect(files["sample-widget.md"]).toContain(
      "| Untested | No test yet. Scope: Enter and Space toggle each accordion button. |",
    );
  });

  test("are named without links in the summary, which has no pages to open", () => {
    const files = renderReport(
      buildReport(requirements, [evidence("checkbox", "chromium")]),
    );
    const summary = summaryMarkdown(files["README.md"]);
    expect(summary).toContain("| Sample widget | Not started |");
    expect(summary).not.toMatch(/\]\([^)]*\.md\)/);
  });
});

// One radio check, RB-K02, declared in a desktop browser file. Each case
// builds the evidence one job would write for it.
describe("check results", () => {
  const file = "testing/components/usa-radio/keyboard.test.mjs";
  const requirements = {
    radio: [
      {
        criterion_id: "2.1.1",
        name: "Keyboard",
        profile: "section508",
        scope: "component",
        checkIds: ["RB-K02"],
      },
    ],
  };
  const declared = (overrides = {}) => ({
    component: "radio",
    file,
    title: "[RB-K02] Arrow keys move selection",
    describePath: ["default variant"],
    ids: ["RB-K02"],
    tags: [],
    environments: ["chromium", "firefox", "webkit"],
    ...overrides,
  });
  const result = (environment, state, tags = [], ids = ["RB-K02"]) => ({
    project: `radio/${environment}`,
    component: "radio",
    environment,
    file,
    fullName: `default variant > [${ids[0]}] Arrow keys move selection`,
    ids,
    tags,
    state,
  });
  const run = (tests, extra = {}, provenance = {}) => ({
    source: "radio/evidence.json",
    finishedAt: "2026-09-29T16:00:00.000Z",
    provenance: {
      commit: "abc123",
      workingTreeDirty: false,
      nativeReader: null,
      knownBugsEnabled: false,
      ...provenance,
    },
    unhandledErrors: 0,
    tests,
    ...extra,
  });
  const report = (evidenceFile, tests = [declared()]) =>
    buildReport(requirements, [evidenceFile], { tests });
  const radioOf = (built) => {
    const [radio] = built.components;
    return { criterion: radio.criteria[0], check: radio.criteria[0].checks[0] };
  };

  test("lists only the environments where a known-issue check passed", () => {
    const built = report(
      run([
        result("chromium", "passed", ["RB-WEBKIT-WRAP"]),
        result("firefox", "passed", ["RB-WEBKIT-WRAP"]),
        result("webkit", "skipped", ["RB-WEBKIT-WRAP"]),
      ]),
    );
    const { check } = radioOf(built);
    expect(check.passedIn).toEqual(["chromium", "firefox"]);
    expect(check.blockedIn).toEqual(["webkit"]);
    expect(renderReport(built)["radio.md"]).toContain(
      "Switched off in Safari for platform limitation RB-WEBKIT-WRAP; passed in Chrome and Firefox (2 test results).",
    );
  });

  test("names the environments where every test was skipped", () => {
    const built = report(
      run([
        result("chromium", "skipped"),
        result("firefox", "skipped"),
        result("webkit", "skipped"),
      ]),
    );
    const { criterion, check } = radioOf(built);
    expect(check.status).toBe("not-run");
    expect(criterion.status).toBe("incomplete");
    const page = renderReport(built)["radio.md"];
    expect(page).toContain(
      "Skipped in Chrome, Firefox, and Safari in this run.",
    );
    expect(page).toContain("Skipped in Chrome, Firefox, and Safari.");
    expect(page).not.toContain("Waiting on  tests");
  });

  test("a skip in one environment leaves the check incomplete", () => {
    const { criterion, check } = radioOf(
      report(
        run([
          result("chromium", "passed"),
          result("firefox", "passed"),
          result("webkit", "skipped"),
        ]),
      ),
    );
    expect(check).toMatchObject({
      status: "partial",
      passedIn: ["chromium", "firefox"],
      skippedIn: ["webkit"],
    });
    expect(criterion.status).toBe("incomplete");
  });

  test("a failing negative control fails the check it guards", () => {
    const built = report(
      run([
        result("chromium", "passed"),
        result("firefox", "passed"),
        result("webkit", "passed"),
        result("webkit", "failed", ["control"]),
      ]),
      [declared(), declared({ tags: ["control"] })],
    );
    const { criterion, check } = radioOf(built);
    expect(check.status).toBe("failing");
    expect(criterion.status).toBe("not-met");
    expect(built.components[0].failedTests).toMatchObject([
      {
        name: "default variant > [RB-K02] Arrow keys move selection",
        environments: ["webkit"],
      },
    ]);
    expect(renderReport(built)["radio.md"]).toContain("## Failing tests");
  });

  test("links each check ID to the code of the tests behind it", () => {
    const nativeFile = "testing/components/usa-radio/radio.native.test.mjs";
    const built = report(
      run([
        result("chromium", "passed"),
        result("firefox", "passed"),
        result("webkit", "passed"),
      ]),
      [declared({ line: 12 }), declared({ file: nativeFile, line: 40 })],
    );
    expect(radioOf(built).check.tests).toEqual([
      { file, line: 12 },
      { file: nativeFile, line: 40 },
    ]);
    const page = renderReport(built, {
      sourceLink: (path, line) => `https://example.test/${path}#L${line}`,
    })["radio.md"];
    expect(page).toMatch(
      new RegExp(
        `\\| \\[RB-K02\\]\\(https://example\\.test/${file}#L12\\) \\|$`,
        "m",
      ),
    );
    expect(page).toContain(
      `- [\`RB-K02\`](https://example.test/${file}#L12) Arrow keys move selection (and 1 related test: [radio.native.test.mjs line 40](https://example.test/${nativeFile}#L40)).`,
    );
    expect(renderReport(built)["radio.md"]).toMatch(/\| RB-K02 \|$/m);
  });

  test("a failing prerequisite is listed with the failing tests", () => {
    const built = report(
      run([
        result("chromium", "passed"),
        result("firefox", "passed"),
        result("webkit", "passed"),
        result("webkit", "failed", ["prerequisite"], ["RB-N00"]),
      ]),
    );
    expect(built.components[0].failedTests).toMatchObject([
      {
        name: "default variant > [RB-N00] Arrow keys move selection",
        environments: ["webkit"],
      },
    ]);
  });

  test("a test file that could not run fails the checks it declares", () => {
    const built = report(
      run([result("chromium", "passed"), result("firefox", "passed")], {
        unhandledErrors: 1,
        fileErrors: [
          {
            project: "radio/webkit",
            component: "radio",
            environment: "webkit",
            file,
            describePath: [],
            error: "Cannot find module './fixture.mjs'",
          },
        ],
      }),
    );
    const { criterion, check } = radioOf(built);
    expect(check).toMatchObject({ status: "failing", failed: 1 });
    expect(criterion.status).toBe("not-met");
    expect(built.run).toMatchObject({ unhandledErrors: 1, crashedFiles: 1 });
    const files = renderReport(built);
    expect(files["radio.md"]).toContain(
      `- radio/webkit: ${file} could not run its tests: Cannot find module './fixture.mjs'`,
    );
    expect(files["README.md"]).toContain(
      "- **Errors outside tests:** 1 test file failed to load or set up, so its tests count as failing; 1 unhandled error.",
    );
  });

  test("a failed beforeAll fails only the checks in its describe block", () => {
    const { check } = radioOf(
      report(
        run([result("webkit", "skipped")], {
          fileErrors: [
            {
              project: "radio/webkit",
              component: "radio",
              environment: "webkit",
              file,
              describePath: ["tile variant"],
              error: "hook failed",
            },
          ],
        }),
      ),
    );
    expect(check.status).toBe("not-run");
  });

  test("a platform gap is not reported as a USWDS defect", () => {
    const built = report(
      run([
        result("chromium", "passed", ["RB-WEBKIT-WRAP"]),
        result("firefox", "passed", ["RB-WEBKIT-WRAP"]),
        result("webkit", "skipped", ["RB-WEBKIT-WRAP"]),
      ]),
    );
    const { criterion, check } = radioOf(built);
    expect(check.status).toBe("platform-gap");
    expect(criterion.status).toBe("platform-limitation");
    const page = renderReport(built)["radio.md"];
    expect(page).toContain(
      "Not verified in Safari because of [RB-WEBKIT-WRAP](#rb-webkit-wrap), a platform limitation. Passed in Chrome and Firefox.",
    );
    expect(page).toContain(
      "- **Type:** Platform limitation, not a USWDS defect, in Safari only.",
    );
  });

  test("a feature an environment does not have leaves the check met without it", () => {
    const built = report(
      run([
        result("chromium", "passed", ["WEBKIT-FORCED-COLORS"]),
        result("firefox", "passed", ["WEBKIT-FORCED-COLORS"]),
        result("webkit", "skipped", ["WEBKIT-FORCED-COLORS"]),
      ]),
      [declared({ tags: ["WEBKIT-FORCED-COLORS"] })],
    );
    const { criterion, check } = radioOf(built);
    expect(check).toMatchObject({
      status: "passing",
      issues: [],
      declaredIn: ["chromium", "firefox"],
      missingIn: [],
      absentIn: ["webkit"],
      absentFeatures: ["WEBKIT-FORCED-COLORS"],
    });
    expect(criterion.status).toBe("met");
    expect(built.components[0].section508).toBe("met");
    const page = renderReport(built)["radio.md"];
    expect(page).toContain(
      "1 check passed in Chrome and Firefox. Safari has no high-contrast mode, so high-contrast checks run only in Chrome, Firefox and Windows high contrast.",
    );
    expect(page).toContain(
      "Passed in Chrome and Firefox (2 test results). Not applicable in Safari (WEBKIT-FORCED-COLORS).",
    );
    expect(page).toContain(
      "- **Type:** Not applicable: the platform has no such feature, in Safari only.",
    );
    expect(page).not.toContain("- **Blocks:**");
  });

  test("with known bugs switched on, an absent feature's test counts where it ran", () => {
    const { check } = radioOf(
      report(
        run(
          [
            result("chromium", "passed", ["WEBKIT-FORCED-COLORS"]),
            result("firefox", "passed", ["WEBKIT-FORCED-COLORS"]),
            result("webkit", "failed", ["WEBKIT-FORCED-COLORS"]),
          ],
          {},
          { knownBugsEnabled: true },
        ),
        [declared({ tags: ["WEBKIT-FORCED-COLORS"] })],
      ),
    );
    expect(check).toMatchObject({ status: "failing", absentIn: [] });
  });

  const coreBugRun = () =>
    report(
      run([
        result("chromium", "skipped", ["RB-ARIA-DISABLED"]),
        result("firefox", "skipped", ["RB-ARIA-DISABLED"]),
        result("webkit", "skipped", ["RB-ARIA-DISABLED"]),
      ]),
    );

  test("a core bug nobody has confirmed awaits triage instead of reading as a defect", () => {
    const built = coreBugRun();
    const { criterion, check } = radioOf(built);
    expect(check.status).toBe("awaiting-triage");
    expect(criterion.status).toBe("awaiting-triage");
    const page = renderReport(built)["radio.md"];
    expect(page).toContain(
      "- **Type:** Suspected USWDS defect, awaiting triage by the maintainers, in every environment.",
    );
    expect(page).not.toContain("- **Issue:**");
  });

  test("a confirmed core bug with a filed issue is reported as not met", () => {
    const entry = knownIssues.find(({ name }) => name === "RB-ARIA-DISABLED");
    entry.issue = "https://github.com/uswds/uswds/issues/1";
    try {
      const built = coreBugRun();
      const { criterion, check } = radioOf(built);
      expect(check.status).toBe("known-issue");
      expect(criterion.status).toBe("not-met-known-issue");
      const page = renderReport(built)["radio.md"];
      expect(page).toContain("- **Type:** USWDS defect, in every environment.");
      expect(page).toContain(
        "- **Issue:** https://github.com/uswds/uswds/issues/1",
      );
    } finally {
      delete entry.issue;
    }
  });

  test("a filtered skip outside the issue's environments is not an issue skip", () => {
    const { check } = radioOf(
      report(
        run([
          result("chromium", "skipped", ["RB-WEBKIT-WRAP"]),
          result("firefox", "passed", ["RB-WEBKIT-WRAP"]),
          result("webkit", "skipped", ["RB-WEBKIT-WRAP"]),
        ]),
      ),
    );
    expect(check).toMatchObject({
      status: "platform-gap",
      blockedIn: ["webkit"],
      skippedIn: ["chromium"],
    });
  });

  test("with known bugs switched on, a skip is never an issue skip", () => {
    const { check } = radioOf(
      report(
        run(
          [
            result("chromium", "passed", ["RB-WEBKIT-WRAP"]),
            result("firefox", "passed", ["RB-WEBKIT-WRAP"]),
            result("webkit", "skipped", ["RB-WEBKIT-WRAP"]),
          ],
          {},
          { knownBugsEnabled: true },
        ),
      ),
    );
    expect(check).toMatchObject({
      status: "partial",
      issues: [],
      skippedIn: ["webkit"],
    });
  });
});

// One radio check, RB-D01, shared by a passing test and tests tagged with
// known issues, as suites do when a check has subchecks. Each test links to
// its code, so a developer can open a switched-off or failed test directly.
describe("switched-off and failed tests", () => {
  const file = "testing/components/usa-radio/disabled.test.mjs";
  const sourceLink = (path, line) => `https://example.test/${path}#L${line}`;
  const link = (line) =>
    `[disabled.test.mjs line ${line}](https://example.test/${file}#L${line})`;
  const requirements = {
    radio: [
      {
        criterion_id: "4.1.2",
        name: "Name, Role, Value",
        profile: "section508",
        scope: "component",
        checkIds: ["RB-D01"],
      },
    ],
  };
  const declared = (line, title, tags = []) => ({
    component: "radio",
    file,
    line,
    title: `[RB-D01] ${title}`,
    describePath: ["default variant"],
    ids: ["RB-D01"],
    tags,
    environments: ["chromium", "firefox", "webkit"],
  });
  const enabled = declared(10, "An enabled radio is selectable");
  const disabled = declared(20, "An aria-disabled radio ignores clicks", [
    "RB-ARIA-DISABLED",
  ]);
  const wrap = declared(30, "Arrow keys wrap", ["RB-WEBKIT-WRAP"]);
  const name = (declaration) => `default variant > ${declaration.title}`;
  const result = (declaration, environment, state, errors = []) => ({
    project: `radio/${environment}`,
    component: "radio",
    environment,
    file,
    line: declaration.line,
    fullName: name(declaration),
    ids: declaration.ids,
    tags: declaration.tags,
    state,
    errors,
  });
  const everywhere = (declaration, state, errors) =>
    ["chromium", "firefox", "webkit"].map((environment) =>
      result(declaration, environment, state, errors),
    );
  const build = (tests, inventory, knownBugsEnabled = false) =>
    buildReport(
      requirements,
      [
        {
          source: "radio/evidence.json",
          finishedAt: "2026-09-29T16:00:00.000Z",
          provenance: {
            commit: "abc123",
            workingTreeDirty: false,
            nativeReader: null,
            knownBugsEnabled,
          },
          unhandledErrors: 0,
          tests,
        },
      ],
      { tests: inventory },
    );
  const section = (page, heading) =>
    page.split(`## ${heading}\n`)[1].split("\n## ")[0];

  test("a check links to its switched-off test, not a passing sibling with the same ID", () => {
    const built = build(
      [...everywhere(enabled, "passed"), ...everywhere(disabled, "skipped")],
      [enabled, disabled],
    );
    const [criterion] = built.components[0].criteria;
    expect(criterion.checks[0].tests).toEqual([
      { file, line: 20 },
      { file, line: 10 },
    ]);
    const page = renderReport(built, { sourceLink })["radio.md"];
    expect(page).toMatch(
      new RegExp(
        `\\| \\[RB-D01\\]\\(https://example\\.test/${file}#L20\\) \\|$`,
        "m",
      ),
    );
    expect(page).toContain(
      `- [\`RB-D01\`](https://example.test/${file}#L20) An aria-disabled radio ignores clicks (and 1 related test: ${link(10)}).`,
    );
  });

  test("lists each switched-off test once, under its known issue, with every environment it is off in", () => {
    const built = build(
      [
        ...everywhere(enabled, "passed"),
        ...everywhere(disabled, "skipped"),
        result(wrap, "chromium", "passed"),
        result(wrap, "firefox", "passed"),
        result(wrap, "webkit", "skipped"),
      ],
      [enabled, disabled, wrap],
    );
    expect(built.components[0].knownIssueTests).toEqual([
      {
        issue: "RB-ARIA-DISABLED",
        switchedOff: [
          {
            file,
            line: 20,
            name: name(disabled),
            environments: ["chromium", "firefox", "webkit"],
            errors: [],
          },
        ],
        failed: [],
        passed: [],
      },
      {
        issue: "RB-WEBKIT-WRAP",
        switchedOff: [
          {
            file,
            line: 30,
            name: name(wrap),
            environments: ["webkit"],
            errors: [],
          },
        ],
        failed: [],
        passed: [],
      },
    ]);
    const page = renderReport(built, { sourceLink })["radio.md"];
    expect(section(page, "Known defects and limitations")).toContain(
      [
        "- **Switched-off tests:**",
        `  - ${link(20)} ${name(disabled)}. Switched off in Chrome, Firefox, and Safari.`,
        "",
        '<a id="rb-webkit-wrap"></a>',
      ].join("\n"),
    );
    expect(page).toContain(
      `- **Switched-off tests:**\n  - ${link(30)} ${name(wrap)}. Switched off in Safari.`,
    );
    expect(page).not.toContain("## Failing tests");
  });

  test("lists each failed test once, with its environments and the first line of each error", () => {
    const built = build(
      [
        result(enabled, "chromium", "failed", ["expected false to be true"]),
        result(enabled, "firefox", "failed", [
          "Timed out waiting for `click`",
          "a later error",
        ]),
        result(enabled, "webkit", "passed"),
        ...everywhere(disabled, "skipped"),
      ],
      [enabled, disabled],
    );
    const [criterion] = built.components[0].criteria;
    expect(criterion.checks[0].tests[0]).toEqual({ file, line: 10 });
    const item = [
      `- ${link(10)} ${name(enabled)}. Failed in Chrome and Firefox.`,
      "  - Chrome: `expected false to be true`",
      "  - Firefox: `` Timed out waiting for `click` ``",
    ].join("\n");
    const files = renderReport(built, { sourceLink });
    expect(section(files["radio.md"], "Failing tests")).toBe(`\n${item}\n`);
    expect(section(files["README.md"], "Failing tests")).toBe(
      `\n${item.replace("- ", "- Radio: ")}\n`,
    );
  });

  test("the overview lists the first 50 failures and leaves the rest to component pages", () => {
    const tests = Array.from({ length: 51 }, (_, index) =>
      declared(100 + index, `Radio ${index} is named`),
    );
    const built = build(
      tests.map((declaration) => result(declaration, "chromium", "failed")),
      tests,
    );
    const files = renderReport(built, { sourceLink });
    const overview = section(files["README.md"], "Failing tests");
    expect(overview.match(/^- Radio: /gm)).toHaveLength(50);
    expect(overview).toContain(
      "1 more failure is listed on its component's page.",
    );
    expect(files["radio.md"].match(/Failed in Chrome\./g)).toHaveLength(51);
  });

  test("with known bugs switched on, a known issue's failures are listed under it, not with the failures", () => {
    const built = build(
      [
        ...everywhere(enabled, "passed"),
        ...everywhere(disabled, "failed", ["expected click to be ignored"]),
        result(wrap, "chromium", "failed", ["expected Home to wrap"]),
        result(wrap, "firefox", "passed"),
        result(wrap, "webkit", "passed"),
      ],
      [enabled, disabled, wrap],
      true,
    );
    const component = built.components[0];
    // RB-WEBKIT-WRAP skips only in WebKit, so its Chrome failure is real.
    expect(component.failedTests).toMatchObject([
      { line: 30, environments: ["chromium"] },
    ]);
    expect(component.knownIssueTests).toMatchObject([
      {
        issue: "RB-ARIA-DISABLED",
        switchedOff: [],
        failed: [{ line: 20, environments: ["chromium", "firefox", "webkit"] }],
        passed: [],
      },
      {
        issue: "RB-WEBKIT-WRAP",
        switchedOff: [],
        failed: [],
        passed: [{ line: 30, environments: ["webkit"] }],
      },
    ]);
    const files = renderReport(built, { sourceLink });
    const page = files["radio.md"];
    for (const failing of [
      section(page, "Failing tests"),
      section(files["README.md"], "Failing tests"),
    ]) {
      expect(failing).toContain(link(30));
      expect(failing).not.toContain(link(20));
    }
    expect(section(page, "Failing tests")).toContain(
      'Tests of known defects that failed as expected are listed under "Known defects and limitations".',
    );
    expect(page).toContain(
      [
        "- **Failed as expected with known defects switched on:**",
        `  - ${link(20)} ${name(disabled)}. Failed in Chrome, Firefox, and Safari.`,
        "    - `expected click to be ignored`",
      ].join("\n"),
    );
    expect(page).toContain(
      [
        "- **Passed with known defects switched on, so the defect may be fixed there:**",
        `  - ${link(30)} ${name(wrap)}. Passed in Safari.`,
      ].join("\n"),
    );
  });
});

// Results that must not read as met: a requirement that admits an untested
// part, one resting only on reviewed wording, and features that are absent.
describe("honest results", () => {
  const file = "testing/components/usa-radio/semantics.test.mjs";
  const row = (criterion_id, checkIds, extra = {}) => ({
    criterion_id,
    name: `Criterion ${criterion_id}`,
    profile: "section508",
    scope: "component",
    coverage: "",
    checkIds,
    reason: "",
    ...extra,
  });
  const declared = (id, line, tags = []) => ({
    component: "radio",
    file,
    line,
    title: `[${id}] Radio check ${id}`,
    describePath: ["default variant"],
    ids: [id],
    tags,
    environments: ["chromium"],
  });
  const inventory = [
    declared("RB-S02", 10),
    declared("RB-S05", 20, ["reviewed-copy"]),
    declared("RB-S09", 30),
  ];
  const passed = inventory.map(({ ids, tags, line, title }) => ({
    project: "radio/chromium",
    component: "radio",
    environment: "chromium",
    file,
    line,
    fullName: `default variant > ${title}`,
    ids,
    tags,
    state: "passed",
  }));
  const build = (rows, tests = passed) =>
    buildReport(
      { radio: rows },
      [
        {
          source: "radio/evidence.json",
          finishedAt: "2026-09-29T16:00:00.000Z",
          provenance: {
            commit: "abc123",
            workingTreeDirty: false,
            nativeReader: null,
            knownBugsEnabled: false,
          },
          tests,
        },
      ],
      { tests: inventory },
    );
  const statuses = (built) =>
    built.components[0].criteria.map(({ status }) => status);

  test("a passing requirement that admits an untested part is partly tested", () => {
    const built = build([
      row("1.3.1", ["RB-S02"], {
        coverage: "partial",
        reason: "Grid structure has no executable check yet.",
      }),
    ]);
    expect(statuses(built)).toEqual(["partly-tested"]);
    expect(built.components[0].section508).toBe("gaps");
    expect(renderReport(built)["radio.md"]).toContain(
      "| Partly tested | 1 check passed in Chrome. They cover only part of the requirement. Scope: Grid structure has no executable check yet. |",
    );
  });

  test("a passing requirement whose rest is site content is met and says what each site checks", () => {
    const built = build([
      row("2.4.4", ["RB-S02"], {
        coverage: "shared",
        reason:
          "Each option sits in its group. Left to each site: whether its option text describes the choice.",
      }),
    ]);
    expect(statuses(built)).toEqual(["met"]);
    expect(built.components[0].section508).toBe("met");
    const page = renderReport(built)["radio.md"];
    expect(page).toContain(
      "| Met | 1 check passed in Chrome. Left to each site: whether its option text describes the choice. |",
    );
    expect(page).toContain("## Content each site checks");
    expect(page).toContain(
      "- **2.4.4 Criterion 2.4.4** (Section 508): whether its option text describes the choice.",
    );
  });

  test("a failing check still fails a partly tested requirement", () => {
    const built = build(
      [row("1.3.1", ["RB-S02"], { coverage: "partial" })],
      passed.map((result) =>
        result.ids[0] === "RB-S02" ? { ...result, state: "failed" } : result,
      ),
    );
    expect(statuses(built)).toEqual(["not-met"]);
  });

  test("a requirement resting only on reviewed copy awaits review, not met", () => {
    const built = build([
      row("2.4.6", ["RB-S05"]),
      row("3.3.2", ["RB-S02", "RB-S05"]),
    ]);
    expect(statuses(built)).toEqual(["awaiting-review", "met"]);
    expect(built.components[0].section508).toBe("gaps");
    expect(built.components[0].criteria[0].checks[0].reviewedCopy).toBe(true);
    const page = renderReport(built)["radio.md"];
    expect(page).toContain(
      "| Awaiting review | 1 check passed in Chrome. It keeps the wording as written; whether it is clear awaits a person's review. |",
    );
    expect(page).toContain("## Reviews awaiting a person");
    expect(page).toContain(
      "- **2.4.6 Criterion 2.4.6** (Section 508): Whether the wording its tests keep is clear.",
    );
  });

  const review = {
    reviewer: "sample-reviewer",
    date: "2026-10-01",
    judgment: "Each label names its choice in plain words.",
  };

  test("a recorded review makes a reviewed-copy requirement human-reviewed and leaves the verdict met", () => {
    const built = build([row("2.4.6", ["RB-S05"], { review })]);
    expect(statuses(built)).toEqual(["human-reviewed"]);
    expect(built.components[0].section508).toBe("met");
    expect(built.components[0].criteria[0].review).toEqual(review);
    const page = renderReport(built)["radio.md"];
    expect(page).toContain(
      "| Human-reviewed | 1 check passed in Chrome. sample-reviewer judged the wording it keeps on 2026-10-01: Each label names its choice in plain words. |",
    );
    expect(page).not.toContain("## Reviews awaiting a person");
  });

  test("a recorded review of the part a partial row leaves out makes it human-reviewed", () => {
    const reason =
      "Each option sits in its group. Not tested: visited option colors.";
    const awaiting = build([
      row("1.4.3", ["RB-S02"], { coverage: "partial", reason }),
    ]);
    expect(renderReport(awaiting)["radio.md"]).toContain(
      "- **1.4.3 Criterion 1.4.3** (Section 508): Visited option colors.",
    );
    const built = build([
      row("1.4.3", ["RB-S02"], { coverage: "partial", reason, review }),
    ]);
    expect(statuses(built)).toEqual(["human-reviewed"]);
    expect(built.components[0].section508).toBe("met");
    expect(renderReport(built)["radio.md"]).toContain(
      `| Human-reviewed | 1 check passed in Chrome. sample-reviewer reviewed the part they leave out on 2026-10-01: Each label names its choice in plain words. Scope: ${reason} |`,
    );
  });

  test("a review never outweighs a failing check or applies to a row its checks settle", () => {
    const failing = passed.map((result) =>
      result.ids[0] === "RB-S05" ? { ...result, state: "failed" } : result,
    );
    expect(
      statuses(build([row("2.4.6", ["RB-S05"], { review })], failing)),
    ).toEqual(["not-met"]);
    expect(statuses(build([row("2.1.1", ["RB-S09"], { review })]))).toEqual([
      "met",
    ]);
  });

  test("not-triggered and page-level rows are counted apart", () => {
    const built = build([
      row("2.2.2", [], { scope: "not-triggered", reason: "Nothing moves." }),
      row("2.4.1", [], { scope: "consumer-page" }),
      row("2.1.1", ["RB-S09"]),
    ]);
    expect(statuses(built)).toEqual([
      "not-triggered",
      "consumer-responsibility",
      "met",
    ]);
    expect(built.components[0].section508).toBe("met");
    const files = renderReport(built);
    expect(files["radio.md"]).toContain(
      "## Requirements not triggered (triaged)",
    );
    expect(files["README.md"]).toContain(
      "| [Radio](radio.md) | Written | Met | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 1 |",
    );
  });

  test("the Section 508 verdict takes the worst result and ignores other standards", () => {
    const verdict = (rows, tests) =>
      build(rows, tests).components[0].section508;
    const failing = passed.map((result) =>
      result.ids[0] === "RB-S09" ? { ...result, state: "failed" } : result,
    );
    expect(verdict([row("2.1.1", ["RB-S09"]), row("2.4.6", [])], failing)).toBe(
      "failing",
    );
    expect(verdict([row("2.1.1", ["RB-S09"]), row("2.4.6", [])])).toBe("gaps");
    expect(
      verdict([
        row("2.1.1", ["RB-S09"]),
        row("2.5.8", [], { profile: "additional-wcag22" }),
      ]),
    ).toBe("met");
  });

  test("a cell with more than five check links folds them into one expanding item", () => {
    const ids = ["A", "B", "C", "D", "E", "F"].map((letter) => `RB-X${letter}`);
    const many = ids.map((id, index) => declared(id, 100 + index));
    const built = buildReport(
      { radio: [row("4.1.2", ids), row("2.1.1", ids.slice(0, 5))] },
      [
        {
          source: "radio/evidence.json",
          finishedAt: "2026-09-29T16:00:00.000Z",
          provenance: { commit: "abc123", workingTreeDirty: false },
          tests: [],
        },
      ],
      { tests: many },
    );
    const page = renderReport(built, {
      sourceLink: (path, line) => `https://example.test/${path}?a=1&b=${line}`,
    })["radio.md"];
    expect(page).toMatch(
      new RegExp(
        `\\| <details><summary>6 checks</summary><a href="https://example\\.test/${file}\\?a=1&amp;b=100">RB-XA</a>, .*<a href="https://example\\.test/${file}\\?a=1&amp;b=105">RB-XF</a></details> \\|$`,
        "m",
      ),
    );
    expect(page).toContain(
      `| [RB-XA](https://example.test/${file}?a=1&b=100), [RB-XB]`,
    );
  });

  test("a requirement the standard's interpretation satisfies is met without a test", () => {
    const built = build([
      row("4.1.1", [], {
        scope: "standard-interpretation",
        reason:
          "The standard's own errata say 4.1.1 Parsing is always satisfied for HTML content.",
      }),
      row("HTML-VALID", ["RB-S09"], { profile: "project", name: "Valid HTML" }),
    ]);
    expect(statuses(built)).toEqual(["standard-interpretation", "met"]);
    expect(built.components[0].section508).toBe("met");
    const page = renderReport(built)["radio.md"];
    expect(page).toContain("## Requirements satisfied by the standard");
    expect(page).toContain(
      "| 4.1.1 Criterion 4.1.1 | The HTML is well formed: tags are properly nested and closed, and IDs are unique. | Section 508 | The standard's own errata say 4.1.1 Parsing is always satisfied for HTML content. |",
    );
    // Not in the tested table nor in the details behind it.
    expect(page).not.toContain("**4.1.1 Criterion 4.1.1: ");
    expect(page).toContain("**HTML-VALID Valid HTML: Met**");
  });
});

describe("review records", () => {
  const rows = [
    { criterion_id: "1.4.3", coverage: "partial", checkIds: ["RB-V01"] },
    { criterion_id: "2.4.6", coverage: "", checkIds: ["RB-C01"] },
    { criterion_id: "2.1.1", coverage: "", checkIds: ["RB-K01", "RB-C01"] },
  ];
  const review = (overrides = {}) => ({
    criterion_id: "2.4.6",
    reviewer: "sample-reviewer",
    date: "2026-10-01",
    judgment: "Each label names its choice in plain words.",
    ...overrides,
  });
  const problems = (reviews) => reviewProblems(reviews, rows, "2026-10-07");

  test("accept a review of reviewed copy or of a partial row's untested part", () => {
    expect(problems([review(), review({ criterion_id: "1.4.3" })])).toEqual([]);
  });

  test("refuse a review that names no requirement a person must judge", () => {
    expect(
      problems([
        review({ criterion_id: "9.9.9" }),
        review({ criterion_id: "2.1.1" }),
      ]),
    ).toEqual([
      "9.9.9 names no requirement",
      "2.1.1 reviews a row its checks settle",
    ]);
  });

  test("refuse a second review, a reviewer who is not a GitHub user, a date that is invalid or still to come, and an empty, long or technical judgment", () => {
    expect(
      problems([
        review(),
        review({ reviewer: "two words" }),
        review({ criterion_id: "1.4.3", date: "2026-02-30" }),
        review({ criterion_id: "1.4.3", date: "2026-10-08" }),
        review({ criterion_id: "1.4.3", judgment: " " }),
        review({ criterion_id: "1.4.3", judgment: "x".repeat(301) }),
        review({ criterion_id: "1.4.3", judgment: "RB-C01 reads well." }),
      ]),
    ).toEqual([
      "2.4.6 repeats a review",
      "2.4.6 names no GitHub user",
      "1.4.3 has no valid past date",
      "1.4.3 repeats a review",
      "1.4.3 has no valid past date",
      "1.4.3 repeats a review",
      "1.4.3 states no judgment",
      "1.4.3 repeats a review",
      "1.4.3 has a judgment over 300 characters",
      "1.4.3 repeats a review",
      "1.4.3 names a check ID in its judgment",
    ]);
  });
});
