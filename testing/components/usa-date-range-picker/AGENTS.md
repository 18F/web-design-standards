# usa-date-range-picker agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Date range picker is two date pickers: its suite imports the date picker's modules and scopes them to one picker with `range.mjs`, on the same fixed clock. Each calendar speaks in its own status region, so status checks also assert the other region stays silent.
