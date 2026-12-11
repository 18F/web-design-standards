# Sources and provenance

Research date: September 25, 2026. Sources identify requirements, current tool capabilities and the inspected code. Recommendations about case selection and scope are proposals, not claims imposed verbatim by these sources.

## Repository evidence

| Source | Pinned revision and use |
| --- | --- |
| USWDS source | [`adeb3592ba0439d2f3a7001a1450309405ead64e`](https://github.com/uswds/uswds/commit/adeb3592ba0439d2f3a7001a1450309405ead64e): component and package source examined at research start. |
| USWDS site snapshot | [`c1a8bdb89d2902fca3cbe2c239892eca69e3351f`](https://github.com/uswds/uswds-site/commit/c1a8bdb89d2902fca3cbe2c239892eca69e3351f): live historical checklists, lifecycle/navigation scope and component guidance, refreshed from the earlier local snapshot. |
| IRS-Public/Aloud | [`ed5130a52febba955b471c4326cfad3b08d71fe5`](https://github.com/IRS-Public/aloud/commit/ed5130a52febba955b471c4326cfad3b08d71fe5): NVDA, Safari and VoiceOver drivers, draft OpenACR engine and level policy, and the color, paint, focus ring, target size and forced-colors web checks. The harness installs the package and checks out the screen reader drivers at this commit. The drivers and OpenACR engine were first inspected at [`9cb78d8a6eb96a9dc67541edeb7d17cad5cacaf6`](https://github.com/IRS-Public/aloud/commit/9cb78d8a6eb96a9dc67541edeb7d17cad5cacaf6). Web capabilities and the Windows workflow were first inspected at [`de8b17cb454c3e9c1b11064ccd1301bb1c01b75e`](https://github.com/IRS-Public/aloud/commit/de8b17cb454c3e9c1b11064ccd1301bb1c01b75e). |

Paths are relative to the appropriate repository. The checklist crosswalk trims trailing line whitespace from the site source text. Preserve this snapshot's provenance if a later refresh changes counts.

### Aloud review from `9cb78d8` to `ed5130a`

The [26 commits between the inspected and pinned revisions](https://github.com/IRS-Public/aloud/compare/9cb78d8a6eb96a9dc67541edeb7d17cad5cacaf6...ed5130a52febba955b471c4326cfad3b08d71fe5) were reviewed on December 11, 2026 against what the harness loads:

- **Screen reader drivers** (`src/web/nvda.mjs`, `voiceover.mjs`, `safari.mjs`, `voiceover-setup.mjs`, `dependencies.mjs`): no change. `src/web/config.mjs`, which they import, adds only the `pngjs` 7.0.0 version pin.
- **OpenACR engine** (`src/acr/`): no change. The `aloud acr` command the report job runs is unchanged; `bin/aloud.mjs` adds only the Android interaction and readiness commands and an iOS simulator flag.
- **Web checks** (`src/web/color.mjs`, `pixels.mjs`, `paint.mjs`, `focus-ring.mjs`, `target-size.mjs`, `forced-colors.mjs`): new. `testing/support/color.mjs`, `forced-colors.mjs`, `pixels.mjs` and `target-size.mjs` import them. Each is a pure measurement over computed styles, element boxes or decoded screenshots, with its own unit tests and Chromium smoke tests in Aloud.
- **Not used by the harness**: Android TalkBack readiness and interaction evidence, iOS simulator selection and VoiceOver capture, report regeneration checks, the package's move to `onequbitaway/aloud` and back to the `@irs-public/aloud` name, npm publishing, and workflow and Dependabot changes.

The harness installs the package from GitHub at `ed5130a` and checks out the same commit for the screen reader drivers; `testing/support/native/driver.mjs` refuses any other revision.

The 50-criterion seed came from prior local `research/accessibility-automation/acceptance-grid.csv`, SHA-256 `ed780a8b328f4b55c57961fa49ff2e4e54f2a5402ba603c4035779ae967f7d95`. Only requirement descriptions and methods were reused; old owners, result totals and approval states were not imported. The new catalog adds profile membership, optional criteria, official baseline IDs, and current interpretation. All 56 individual Understanding source URLs were retrieved successfully. Successful retrieval is not independent mapping approval.

## Standards and methodology

- [Revised Section 508 Standards](https://www.access-board.gov/ict/): incorporated WCAG baseline and additional scope.
- [Federal applicability guidance](https://www.section508.gov/develop/applicability-conformance/): scoping decisions.
- [USWDS accessibility policy](https://designsystem.digital.gov/documentation/accessibility/): 2.1 AA target, historical ACR, consumer testing responsibilities.
- [WCAG 2.0](https://www.w3.org/TR/WCAG20/), [WCAG 2.1](https://www.w3.org/TR/WCAG21/), [WCAG 2.2](https://www.w3.org/TR/WCAG22/): normative profiles. Individual explanatory links are in [criteria.csv](criteria.csv).
- [ICT Testing Baseline for Web](https://ictbaseline.access-board.gov/web-baselines/) and [Appendix A1](https://ictbaseline.access-board.gov/web-baselines/AppendixA1/): official minimum evaluation crosswalk; its test IDs appear in the `baseline_test_ids` columns.
- [Parsing baseline](https://ictbaseline.access-board.gov/web-baselines/24Parsing/): current legacy-criterion handling.
- [W3C tool-selection guidance](https://www.w3.org/WAI/test-evaluate/tools/selecting/) and [GSA testing overview](https://www.section508.gov/test/testing-overview/): mixed-method evaluation and limits of automation.
- [WCAG-EM 2.0](https://www.w3.org/TR/2026/NOTE-wcag-em-2-20260723/): informative scope, sampling and evaluation method.

The baseline crosswalk contains 24 families, 61 test IDs and 108 instruction mappings. It does not mean this harness implements or is formally aligned with every baseline evaluation. Its Appendix A1 explicitly maps 37 WCAG identifiers; the synchronized-media method evaluates the stronger AA 1.2.5 condition in place of a separate 1.2.3 test. Keep both criterion IDs in our catalog. Former 18.A was moved to 6.B. Media-control references appear in the baseline under different hardware/software scoping contexts; determine the applicable provision rather than flattening them into WCAG-only rows.

## Tools and environments

- [Pinned Aloud web adapter](https://github.com/IRS-Public/aloud/blob/ed5130a52febba955b471c4326cfad3b08d71fe5/docs/web.md) and [Windows workflow](https://github.com/IRS-Public/aloud/blob/ed5130a52febba955b471c4326cfad3b08d71fe5/.github/workflows/web.yml): experimental Chromium/NVDA evidence and limitations.
- [Aloud draft OpenACR](https://github.com/IRS-Public/aloud/blob/ed5130a52febba955b471c4326cfad3b08d71fe5/docs/openacr.md) and [harness integration](https://github.com/IRS-Public/aloud/blob/ed5130a52febba955b471c4326cfad3b08d71fe5/docs/harness-integration.md): findings contract, level policy and the status mapping `testing/support/acr-findings.mjs` follows.
- [Guidepup CI](https://www.guidepup.dev/docs/getting-started/ci-cd): native-reader setup and operation.
- [Playwright browsers](https://playwright.dev/docs/browsers) and [Safari WebDriver](https://developer.apple.com/documentation/webkit/testing-with-webdriver-in-safari): distinguish patched WebKit from actual Safari.
- [GitHub-hosted runners](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) and [runner pricing](https://docs.github.com/en/billing/reference/actions-runner-pricing): environment and cost considerations; no budget was incurred or configured here.

## Source-snapshot note

The live `uswds-site` main revision is `c1a8bdb89d2902fca3cbe2c239892eca69e3351f`, 22 commits ahead of the local `548deba7c1efe388b255a63d18d1583eac48354d` snapshot. The complete 72-file comparison identified one changed checklist and relevant control/form guidance. The combo-box checklist now has 16 rows, bringing the imported total to 503. The navigation and lifecycle files were byte-identical. Changed source files were read at the pinned remote revision without modifying the local site checkout.

Component source scope remains the pinned USWDS source above. Documentation expectations and actual component behavior can differ; that is a reason to test, not a reason to copy a historical pass into the new report.
