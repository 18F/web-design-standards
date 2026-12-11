# usa-radio agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Radio stories upstream calls “Indeterminate” are `unselected` in tests: radios have no mixed state. Arrow keys select one option and deselect siblings. Native WebKit stops at arrow boundaries; `RB-K03` is an informative APG project check tagged `RB-WEBKIT-WRAP`.
- Radio pixel assertions respect circular geometry; never reuse checkbox square-edge or checkmark assertions as proof of a selected dot. For `aria-disabled` arrows, assert paint on whichever radio receives or retains focus.
