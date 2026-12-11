# usa-time-picker agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Time picker enhances its input into a combo box with `data-disable-filtering`, so every time stays listed and a typed query only highlights the first match. Its suite imports the combo box suite's locators, keyboard, status, paint and speech helpers, and a defect in combo box code carries that suite's issue. NVDA speaks the highlighted time when the typed character makes it the input's active descendant and is silent when ArrowDown focuses that same option, so the native highlight check accepts the time from either capture after proving both name the same option.
