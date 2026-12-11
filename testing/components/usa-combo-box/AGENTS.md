# usa-combo-box agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Combo box ArrowDown moves DOM focus into the options, unlike the APG pattern where focus stays on the input, so keyboard and focus checks assert on the focused option element. Consumer examples (hint, validation, long content, purchase) are fixture-owned and never repair the component.
