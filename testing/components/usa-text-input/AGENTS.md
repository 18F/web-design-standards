# usa-text-input agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Text input ships error markup but no script or validation, so its error, status and review checks run on the fixture's review form, which inserts each error as a `role="alert"` message and marks the field invalid itself; the shipped error story sets no `aria-invalid`. Its typed text fit check uses `expectValuePainted`, with `zoomedCapture` under browser zoom. `TI-ARIA-DISABLED` and `TI-DISABLED-COLOR-ONLY` mirror `IM-ARIA-DISABLED` and `IM-DISABLED-COLOR-ONLY`: `aria-disabled` makes nothing read-only, and `u-disabled` in `_usa-input.scss` and `_usa-textarea.scss` changes only the fill and the text color. `TI-SUCCESS-STATE-MISSING`: the success state is only a border.
