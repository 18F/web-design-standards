# Engine boundary

The accessibility harness has two parts that share one repository. The engine runs checks, reports and native screen reader lanes for any design system's components. USWDS supplies the configuration, a design-system adapter, the planning catalog and the 47 component suites. The repository is not split: this page records which file belongs to which part and how the two meet, so that lifting the engine out later is close to a file move.

Status: done. [Porting steps for a later split](#porting-steps-for-a-later-split) lists what a split would still take.

## Engine

Everything in `testing/support/`, which suites import as `#support/*`:

| Module | Role |
| --- | --- |
| `browser.mjs`, `isolation.mjs`, `fixture-server.mjs`, `rows.mjs` | Browser test fixture, isolated contexts, the localhost fixture server and its shared page shell, and table rows and viewport sizes that name themselves in a failure |
| `axe.mjs`, `markup.mjs`, `accessibility-tree.mjs`, `reading-order.mjs` | Axe, markup validation, the accessibility tree and reading order |
| `focus.mjs`, `disclosure.mjs`, `context.mjs`, `forms.mjs`, `pointer.mjs`, `activation.mjs`, `touch.mjs`, `target-size.mjs` | Keyboard, focus, disclosure, context change, form state, mouse, recorded activations, touch and target size |
| `color.mjs`, `pixels.mjs`, `forced-colors.mjs`, `layout.mjs`, `text.mjs`, `text-zoom.mjs`, `zoom/` | Contrast, paint, forced colors, reflow and text fit, whitespace, text-only zoom and real browser zoom |
| `native/` | Native screen reader driver on Aloud, its lifecycle, failure context, speech parsing, trusted key proof, and link, cursor and Tab walks |
| `windows-contrast.mjs`, `windows-contrast.ps1` | Windows high contrast palettes on a disposable runner |
| `known-issues.mjs`, `evidence-reporter.mjs`, `requirements-report.mjs`, `acr-findings.mjs`, `test-inventory.mjs`, `criteria-summaries.mjs`, `check-ids.mjs` | Known-issue registry, evidence, the requirements report and the Aloud findings each OpenACR draft is built from, the test inventory and check IDs |
| `vitest-config.mjs`, `vitest-projects.mjs`, `ci-plan.mjs`, `setup-unavailable-rerun.mjs`, `scaffold-component.mjs`, `linux-browsers.sh` | The Vitest configurations, project discovery, the CI plan, the re-run of jobs whose machine refused VoiceOver setup, the requirements scaffold and the Linux browser container |
| `harness-config.mjs`, `adapter.mjs` | Read the [configuration](#configuration) and load the [design-system adapter](#design-system-adapter) |
| `traceability.unit.test.mjs`, the other `*.unit.test.mjs` and `*.pwsh.test.mjs`, `scratch-project.mjs` | The engine's own tests, the conventions it enforces on every suite, and a scratch project for tests that need a configuration of their own |

`engine-boundary.unit.test.mjs` fails when a module here imports anything outside `testing/support/`: a `#components/*` path, a relative path that climbs out, or design-system code. The engine reaches suites only through the paths the configuration names.

## USWDS

| Path | Role |
| --- | --- |
| `package.json` `accessibilityHarness` | The harness configuration, read by the engine |
| `testing/uswds/adapter.mjs` | The USWDS [design-system adapter](#design-system-adapter) |
| `testing/uswds/check-id-prefixes.json` | The check-ID prefix reserved for each of the 47 components |
| `testing/components/usa-<name>/` | One component suite each, importing the engine as `#support/*` |
| `docs/accessibility/` | The criterion catalog and applicability matrix |
| `vitest.accessibility*.config.mjs`, `.github/workflows/accessibility.yml` | Runner and CI settings; see [Runner and CI](#runner-and-ci) |

## Configuration

The engine reads one `accessibilityHarness` object from the project's `package.json`, through `testing/support/harness-config.mjs`. JSON keeps it readable from Node, the Linux container script and the Windows contrast PowerShell guard alike. The engine finds the file by walking up from its own directory to the first `package.json` that has the field, never from the working directory, since the native setup step runs inside the Aloud checkout.

| Field | USWDS value | Used by |
| --- | --- | --- |
| `project` | `USWDS` | The report's wording: its project column, "USWDS defect", "not a USWDS defect" and the overview's opening sentence; the tool, product names and evaluation methods in the Aloud findings |
| `components.root`, `components.prefix` | `testing/components`, `usa-` | Project discovery and the CI plan, and through `vitest-projects.mjs`'s `directory` the scaffold, known issues, inventory and report |
| `catalog` | `docs/accessibility` | The scaffold's planning CSVs, the report's wording for untested components and the traceability test's criteria |
| `adapter` | `testing/uswds/adapter.mjs` | Fixture server |
| `checkIdPrefixes` | `testing/uswds/check-id-prefixes.json` | Each component's reserved check-ID prefix, which the traceability test holds check IDs and known-issue names to |
| `componentNames` | In-page navigation and Input prefix or suffix | The report's component names and the Aloud findings' product names; optional, and any component not listed is its directory name in title case |
| `trustedRepositories` | `["uswds/uswds"]` | The native reader guard and both Windows contrast guards; `windows-contrast.ps1` finds and reads the field itself, so a direct run of the script is held to it too |

Every configured path is relative to the directory of that `package.json`, which the engine treats as the project root in place of its own `../..`; the engine's own unit tests are inventoried from wherever `testing/support/` sits under it. The engine refuses to start without the field and checks that each named setting is a string. A missing or empty `trustedRepositories` blocks every repository, and the guards keep all of their other runner conditions. `trusted-repositories.unit.test.mjs` proves it against the JavaScript guards from a scratch project (`scratch-project.mjs`) for each kind of empty list, and `windows-contrast.pwsh.test.mjs` proves the same of the PowerShell guard in the Windows configuration's `harness/pwsh` project, which the harness job runs with the pwsh on GitHub's Linux runners. The settings are frozen once read, so no test or module can widen them at run time.

Status: done. Every module in the "Used by" column reads its setting from the configuration.

## Design-system adapter

`testing/uswds/adapter.mjs`, which the configuration's `adapter` names and `testing/support/adapter.mjs` loads and checks. It is loaded with `require`, so it must be a module without top-level `await`: every test file loads it while Vitest collects tests, a step with no timeout. The fixture server takes from it what every page serves and loads and the class names its shared shell uses. Suites keep calling `startFixtureServer`, `sharedShell` and `runFixtureServerCli` unchanged, and every rendered page, stylesheet and asset response is byte-identical to before the adapter.

| Export | USWDS value | Used for |
| --- | --- | --- |
| `assets` | `{ "/assets/": "dist" }` | Static directories served at path prefixes; a suite's own `assets` add to them |
| `stylesheets`, `scripts` | `["/assets/css/uswds.css"]`, `["/assets/js/uswds.min.js"]` | Loaded by every shared-shell page that is not bare, and checked at start so a missing build fails early |
| `sassLoadPaths` | `["packages"]` | Where a suite's theme and extra Sass entry points find the design system's Sass |
| `componentSelector(name)` | `.usa-<name>` | The sticky layout's scroll margin |
| `card` | `{ container: "usa-card__container", body: "usa-card__body", containerStyle: "margin:0;max-width:100%" }` | The card layout's wrapper classes, and declarations that reset the container's own margin and width (optional) |

The shell's structure stays in the engine, because suites and engine helpers rely on it: an English (`lang="en"`) page whose `main` is at most 40rem wide with 1rem of padding, the `#before-<name>` and `#after-<name>` buttons, the `#<name>-example` wrapper, the `plain`, `card` and `sticky` layouts and the `default` and `inverse` themes, where `inverse` loads the suite's compiled `themeStylesheet`. The `card` layout pads the card body by 1rem and scrolls it past 30rem, and the `sticky` layout pins a `#sticky-heading` header above the page. Paths in the adapter, and a suite's `assets`, `stylesheets` and `themeStylesheet`, resolve against the project root rather than the working directory.

Eleven suites render some or all pages in a shell of their own that links the USWDS assets directly. Those suites are USWDS code and are unchanged.

## Runner and CI

The engine builds every Vitest project and owns the scripts the workflow runs. USWDS keeps the files a runner and GitHub look for by name, and the settings only it can know: where its build comes from and which repository may run the desktop lanes.

| Setting | Where | Whose |
| --- | --- | --- |
| Projects, environments, timeouts, workers, touch devices and default results directories | `browserConfig`, `nativeConfig` and `windowsConfig` in `vitest-config.mjs`, with the suffix rules in `vitest-projects.mjs` | Engine |
| `harness/unit` and `harness/pwsh` | The engine's own tests, found from wherever `testing/support/` sits; `harness/pwsh` is in the Windows configuration because it needs pwsh | Engine |
| `vitest.accessibility.config.mjs`, `vitest.accessibility-native.config.mjs`, `vitest.accessibility-windows.config.mjs` | The project root; each only passes the engine's configuration to `defineConfig`, and the npm scripts, `linux-browsers.sh` and the workflow run them by these names | USWDS |
| The Playwright image, the `node_modules` volume and the asset mounts | `linux-browsers.sh`, which takes the image from the lockfile and the asset directories from the adapter | Engine |
| `ALOUD_REPOSITORY`, `ALOUD_COMMIT` | The workflow's `env`, copied from `native/driver.mjs`, which loads Aloud only at that commit, from `.native-tools/aloud` under the project root; the report job checks out the same repository and commit to draft the OpenACRs | Engine |
| `ASSETS_ARTIFACT`, `ASSETS_DIRECTORY` and the `build` job | The workflow's `env`; the build job runs `npm run build` and the upstream unit tests, and every test machine unpacks the artifact where the adapter serves it from | USWDS |
| The repository in the `harness`, `plan` and `build` job conditions | The workflow; job conditions cannot read `env`, so the name is written out and must be one of `trustedRepositories` | USWDS |

`workflow.unit.test.mjs` keeps the workflow's copies in step: the Aloud repository, commit and checkout path in the screen reader and report jobs against the driver, the asset directory against the adapter, the Windows contrast state file against `windows-contrast.mjs`, and every repository in a job condition against `trustedRepositories`.

The workflow's choices, and why:

- It runs on each push to `develop` that changes a component or the harness, and when dispatched by hand, never on a pull request, because the screen reader jobs take up to an hour on macOS and Windows runners.
- Every job runs only in the trusted repository. The reader and Windows contrast lanes also check the runner themselves, so a copied workflow or a local run cannot start a reader or change a desktop setting.
- USWDS is built once and shared as an artifact, so every machine serves identical assets.
- The plan job takes each lane's components from the test files on disk, so a new suite needs no workflow change.
- Actions are pinned by commit, checkouts keep no credentials, and Aloud is checked out at the reviewed commit and refused if it differs or has changes.
- Artifacts carry no attempt number, so re-running a failed job replaces its evidence and the report still covers every job.
- `accessibility-gate` is the single required check. It passes only when every job passed or was a lane the plan gave no components.

Status: done.

## Shared helpers

A helper that more than one suite used, and that needs nothing from USWDS but the selectors and names it is given, lives in the engine. Moving them out of the suites gave the engine 94 new exports, one family of helpers per commit, each commit tested in every project that loads the files it changed. The Layout bullet in [harness-conventions.md](harness-conventions.md) names every one.

- **Parameters, not USWDS defaults.** Selectors, class names, labels and the nouns in failure messages are parameters, and engine code holds no USWDS class name; comments may still give USWDS as the example. Where a suite helper had a USWDS default, the engine parameter has none and every caller passes the old value, so each check runs the same selectors and fails with the same message as before.
- **Owner wrappers.** A suite that calls an engine helper with the same USWDS data everywhere keeps a thin wrapper that binds it, under a different name: `expectComboSpeech` over `expectComboboxSpeech`, `expectIconPaint` over `expectIconButtonPaint` and `expectFocusChangesNothing` over `expectTabChangesOnlyFocus`, for example. Suites import engine helpers from `#support/*` directly; none re-exports one.
- **Names chosen to avoid shadows.** `expectTabPaintsFieldRing` and `expectBorderAndRingContrast` are not called `expectTabPaintsFocusRing` and `expectBoundaryAndRingContrast`, which the checkbox, file input and character count suites export with signatures of their own. `expectTabChangesOnlyFocus` is not called `expectFocusChangesNothing`, which sixteen keyboard tests define locally.
- **Smaller signatures over new helpers.** `expectTabThroughLinks` gained `unfocusedShots` and `nameFailures` options and passes the link's index to `beforePress` instead of a second link walk, `expectFocusPaintedOnFocused` gained `lineEnds` instead of a line end check per suite, and `expectFocusPaintedThroughLinks` takes its viewport `sizes` as an argument, so `color.mjs` needs nothing from `layout.mjs`.
- **One-way imports.** `color.mjs` uses `pixels.mjs` and `forced-colors.mjs` uses `color.mjs`, never the reverse, and `focus.mjs` and `layout.mjs` use `pixels.mjs`.

51 imports from one suite into another remain, down from 220. All are composition, which is USWDS knowledge and stays with USWDS: the date range picker is built from the date picker, the time picker from the combo box and the button group from buttons, and the language selector borrows the header's mobile viewport.

Four pieces of suite code still sit close to an engine helper, each kept for a behavior the helper does not have. The link's `expectLinkSpeech` asserts the exact words a link is announced with, the hidden external and new-tab labels from its own table and the role, with the sentence text around the links set aside, where `expectLinkAnnounced` asserts the role alone. The prose's `spokenHeadings` finds which sample heading each cursor step names, with the role words taken out first so "Page, heading level 1" is not "Page heading", and returns the outline in order, and the step indicator's `expectHeadingSpoken` reads a heading VoiceOver speaks part by part, matching its text once the role words are taken out of a whole walk cut at the after-control, where `spokenLevelsOfHeading` reads the levels of one named heading. The language selector's `countLinkClicks` and the modal's `watchClicks` are click listeners the tests install themselves, counting clicks per link, or trusted clicks on one element and every trusted click's target, where `recordsOf` reads a list a fixture appends records to; the two listen on different elements and record different shapes, so there is no shared installer to lift.

Status: done.

## Porting steps for a later split

None of these is needed while the engine and USWDS share this repository. They are what would turn `testing/support/` into a package that USWDS, or any design system, installs, roughly in the order they would be done.

1. **Move the directory.** Move `testing/support/` into the package unchanged. `harness-config.mjs` and `windows-contrast.ps1` already find the project by walking up from their own directory to the first `package.json` with an `accessibilityHarness` field, so they pass the package's own `package.json` and reach the project's.
2. **Make the engine's own imports relative.** Most engine modules already import one another by relative path, but `disclosure.mjs`, `reading-order.mjs`, `scratch-project.mjs`, `native/driver.mjs`, `native/lifecycle.mjs`, `native/setup.mjs` and several engine tests still use `#support/*`. Node resolves a `#` import against the `package.json` nearest the importing file, which inside a package is the package's, not the project's. Change them to relative paths. Suites keep importing `#support/*`: the project points the alias at the package (`"#support/*": "<package>/support/*"`, with the package exporting that path).
3. **Declare the engine's dependencies.** The engine imports `vitest`, `playwright`, `axe-core`, `html-validate`, `sass-embedded`, `pngjs` and `espree`, which today are the project's development dependencies. They become the package's dependencies, with `vitest` and `playwright` as peer dependencies so the project and the engine share one runner and one browser build. `linux-browsers.sh` takes its Playwright image from the project's lockfile, so the container runs the version the project installs. `native/tools/` keeps its own `package.json` and lockfile for the pinned reader setup utility, and the package ships them as they are.
4. **Point the project's files at the package.** The three `vitest.accessibility*.config.mjs` files import their configurations from the package instead of `testing/support/vitest-config.mjs`. The npm scripts and the workflows call `linux-browsers.sh`, `requirements-report.mjs`, `acr-findings.mjs`, `scaffold-component.mjs`, `ci-plan.mjs`, `setup-unavailable-rerun.mjs`, `native/setup.mjs`, `native/tools/` and `windows-contrast.ps1` by path; they call the package's copies instead.
5. **Sort the engine's tests by what they check.**
   - `traceability.unit.test.mjs` checks the project's suites and catalog, so the project keeps running it from the package. Vitest skips `node_modules` by default, so `harness/unit` needs an `exclude` that lets it in.
   - `workflow.unit.test.mjs` checks this repository's workflow against the driver, the adapter and the configuration, so it moves to the project.
   - `adapter.unit.test.mjs`, `harness-config.unit.test.mjs`, `windows-contrast.unit.test.mjs` and `native/driver.unit.test.mjs` assert the USWDS configuration and adapter, and the `ci-plan`, `check-ids`, `requirements-report` and `target-size` tests use USWDS paths, names and wording as sample data. Run them against a scratch project with its own configuration, as `trusted-repositories.unit.test.mjs` does, or move the USWDS assertions to the project.
   - The rest of `harness/unit`, and `harness/pwsh`, run in the package's own repository.
6. **Write the catalog contract down.** The engine reads `criteria.csv` (`requirement_id`, `criterion_id`, `criterion_name`, `introduced_in`, `criterion_reference_url`, `section508_normative_url`) and `component-applicability.csv` (`component_id`, `requirement_id`, `applicability_proposal`, `rationale`) from the configured `catalog`, and each suite's `requirements.csv` (`criterion_id`, `name`, `profile`, `scope`, `check_ids`, `reason`, `source_url`, `coverage`). Its profiles (`section508`, `additional-wcag21`, `additional-wcag22`, `project`) and the report's columns follow Section 508 and WCAG 2.1 and 2.2; a project held to other standards would need them configurable.
7. **Close the fixture server's gaps.** Its MIME map knows `.css`, `.js`, `.svg`, `.png`, `.woff2` and `.woff`, so a design system that serves other files, such as `.mjs`, `.ttf` or `.webp`, needs entries for them. The adapter's `scripts` load as classic `<script>` elements, so a design system that ships only ES modules needs a module form. The shared shell is an English page; a suite whose fixtures are in another language uses a shell of its own, as some USWDS suites already do.
8. **Reword what still describes USWDS.** The report's sentence for an untested component says its requirements were "triaged from the component's templates, JavaScript and stories", which is how USWDS triages its Twig templates and Storybook stories. Take it from the configuration or make it neutral. Engine comments that give USWDS as the example can stay.
9. **Leave the native lanes' pins with the project.** The workflow's `ALOUD_REPOSITORY` and `ALOUD_COMMIT` copies and its job conditions stay in the project, and `workflow.unit.test.mjs` keeps them in step with the package's driver. Aloud is still checked out under the project root, at `.native-tools/aloud`, so the project's `.gitignore` keeps that entry and `test-results/`.
10. **Take the conventions along.** `AGENTS.md` is already split: the conventions every suite follows (layout, suite modules, check IDs, traceability, never shadowing a `#support` name) are in [harness-conventions.md](harness-conventions.md) and the native lane rules in [native-readers.md](native-readers.md), which go with the engine's documentation; the per-component notes in each suite's `AGENTS.md` stay with USWDS.
