# Accessibility requirements

Requirements research from September 25, 2026. These files define what the harness tests against; they hold no results. Test results come from each run's evidence and the requirements report (see [harness-conventions.md](../harness-conventions.md)). The [checkbox tests](../../testing/components/usa-checkbox/README.md) show how a component applies them.

| File | Contents | Read by |
| --- | --- | --- |
| [criteria.csv](criteria.csv) | The 56 WCAG criteria across the Section 508 (2.0 AA), USWDS (2.1 AA) and optional 2.2 AA profiles | `testing/support/traceability.unit.test.mjs` and `testing/support/scaffold-component.mjs` |
| [component-applicability.csv](component-applicability.csv) | Proposed applicability of every criterion to every published component | `testing/support/scaffold-component.mjs` |
| [component-procedures.csv](component-procedures.csv) | Proposed checks for each component | Reference when writing a component's tests |
| [upstream-checklist-crosswalk.csv](upstream-checklist-crosswalk.csv) | USWDS site accessibility checklist items mapped to proposed procedures | Reference when porting a component; historical results are not current results |
| [section508-scope.csv](section508-scope.csv) | Conditional Section 508 provisions beyond WCAG | Linked from component READMEs |
| [PROCEDURES.md](PROCEDURES.md) | Shared procedures P01 to P13 referenced by the CSV files | Reference |
| [STANDARDS.md](STANDARDS.md) | Requirement profiles and scope boundaries | Reference |
| [SOURCES.md](SOURCES.md) | Sources and pinned revisions for these files | Reference |

Keep requirement IDs stable, since component `requirements.csv` files and tests refer to them. Never record passing results in these files.
