# Standards, scope, and claim boundaries

Primary sources checked September 25, 2026. This is an assessment plan; it records neither product conformance nor an agency exception determination.

## Requirement profiles

| Profile | Catalog treatment | Meaning |
| --- | --- | --- |
| `section508_wcag20_aa` | 38 legacy A/AA identifiers | The WCAG edition incorporated by the Revised Section 508 Standards, with the current authoritative interpretation of Parsing retained. |
| `uswds_wcag21_aa` | 50 legacy A/AA identifiers | The USWDS published accessibility target, including 12 additions beyond 2.0. |
| `optional_wcag22_aa` | 55 active A/AA identifiers | A separately reported proposed upgrade: six additions beyond 2.1 and removal of Parsing. |

The combined [catalog](criteria.csv) contains 56 identifiers. Counts describe requirements, not executable tests or verified coverage. AAA criteria, such as 44px Target Size and Focus Appearance, must not silently become Section 508 AA requirements. Any additional agency or contract obligation needs its own source and scope. [WCAG 2.0](https://www.w3.org/TR/WCAG20/), [2.1 additions](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-21/), [2.2 additions](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)

USWDS currently identifies 2.1 AA as its target. Its published ACR describes an assessment of 44 components in version 3.11.0 during March 2025. That report is historical evidence, not a finding for this source revision or the next release. Consumers still have to assess their own sites. [USWDS accessibility policy](https://designsystem.digital.gov/documentation/accessibility/)

### Parsing is not an unfinished automation project

Preserve 4.1.1 in the legacy profiles. For HTML/XML, record `SATISFIED_BY_STANDARD_INTERPRETATION`, citing the content technology and the current Access Board baseline. Its test 24.A requires no execution and passes under the WCAG erratum. Do not count it as an executed automated test. Continue detecting broken label relationships, names, roles, and states under the criteria they actually violate. [Access Board Parsing baseline](https://ictbaseline.access-board.gov/web-baselines/24Parsing/), [W3C clarification](https://www.w3.org/WAI/standards-guidelines/wcag/faq/#parsing411)

## Additional Section 508 scope

Electronic content and software interfaces fall under E205 and E207. E203 covers functional access and identifying users' needs. E204 invokes functional performance criteria for functions not addressed by Chapters 4 and 5. E208 covers support documentation and services. Determine applicability to the distributed product before claiming a complete Section 508 assessment. [Revised Section 508 Standards](https://www.access-board.gov/ict/)

| Scope decision | Proposed assessment requirement |
| --- | --- |
| Software, Chapter 5 | Document the conditional 501.1 web exception for 502/503, or assess applicable interoperability and application requirements. Do not assume a component library is a native platform. |
| Authoring, 504 | Determine whether any distributed authoring/report-generation function triggers preservation, accessible templates, prompts, or PDF-export provisions. Evaluate that capability separately from runtime components. |
| Functional performance, Chapter 3 | Identify residual functions and access needs involving vision, hearing, speech, manipulation, reach/strength, and cognitive/language/learning abilities. Apply when scoped by the standard. |
| Documentation, 602 | Include accessible guidance, feature/compatibility documentation, examples, and release reports; assess alternate formats where applicable. |
| Support, 603 | Identify accessible support communication, feature information, accommodations, and responsible owner. |

These are scoping records, not automatic exclusions or extra tests imposed on every button. See [federal applicability guidance](https://www.section508.gov/develop/applicability-conformance/) and [Web Baseline](https://ictbaseline.access-board.gov/web-baselines/). Media-player controls in any supplied example or documentation also need assessment where present. Hardware provisions have no identified hardware target in this source copy; record that scope rationale instead of pretending to test hardware.

The [52-row scope ledger](section508-scope.csv) records conditions, assessment targets, methods, expected evidence and source references. It includes separately scoped functional performance dimensions, software interoperability/application/authoring obligations, media controls, PDF export, documentation and support. A grouped provision must be expanded into its applicable subsidiary assertions during implementation; this is not a claim that every record applies to the library.

## Full-page and complete-process requirements

WCAG conformance applies to whole pages, every step needed to complete a process, accessibility-supported uses of technology, and noninterference. Therefore assess isolated components, composed pages, and complete tasks separately. A required failure cannot be averaged away by passing criteria. [WCAG conformance](https://www.w3.org/TR/WCAG20/#conformance-reqs)

Shared procedure P09 covers these conditions, including official Baseline 3.A for noninterference and 20.A where a conforming alternate version is relied upon. The 56 success-criterion rows do not replace these broader conditions.

The page/process suite must include meaningful titles, default and passage languages, navigation and identification consistency, bypass mechanisms, logical reading/focus order, error recovery, and consequential-submission safeguards where relevant. User-authored content, time limits, media, authentication, and external integrations require conditional checks even when absent from the base component. Guidance-only data visualizations need content-level evaluation, not a fabricated package test.

Maintain a consumer-responsibility record for decisions the library cannot control: meaningful text/alternatives, page assembly, custom colors, backend validation, authentication, session timing, transactions, and third-party content. Supply representative integration tests and explain the supported contract. “Consumer-owned” is not equivalent to “not applicable” in a whole-service assessment.

No single required OS/reader list or mandated automation percentage follows from WCAG. Select supported combinations from the product's actual audience and commitments. Use native reader evidence for claims about native readers. W3C's current WCAG-EM 2.0 provides an informative evaluation method; it does not replace the normative criteria or turn a sampled component set into full-site conformance. [Accessibility support](https://www.w3.org/WAI/WCAG22/Understanding/conformance#support), [WCAG-EM 2.0](https://www.w3.org/TR/2026/NOTE-wcag-em-2-20260723/)

## Test outcomes and conformance decisions

Automated tools detect some violations and produce useful evidence. They do not determine accessibility alone. Keep contextual judgment, native-reader limitations, and untested functions visible. AI visual assessment is another bounded evaluation method; it cannot supply evidence about unseen keyboard behavior or spoken output. [W3C evaluation guidance](https://www.w3.org/WAI/test-evaluate/tools/selecting/), [GSA testing overview](https://www.section508.gov/test/testing-overview/)

An applicability proposal becomes `NOT_APPLICABLE` only with a scoped reason, evidence, and review. A conditional feature remains unresolved until its presence/absence is assessed. A release can publish a transparent report while failing or leaving some requirements unresolved. It cannot make a clean conformance claim by omitting those rows. Exceptions, equivalent facilitation, and accepted risks require the relevant authority's decision; this harness must not grant them.

Recommended report wording during development: “Automated regression results for the identified USWDS build and configurations. Unassessed requirements and known failures are listed.” After a complete reviewed assessment, use a statement tied to the precise version, scope, standard, dates, and supported technologies. Do not use an unconditional “all USWDS sites are Section 508 compliant” badge.
