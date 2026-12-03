# usa-range-slider agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Range slider updates its painted value and `aria-valuetext` only on `change`, so tests settle a value with a key press or a completed pointer or touch press. Chromium's accessibility tree reports the numeric value as `valuetext`, never `aria-valuetext`, so the value text string is checked in the page and in the NVDA and VoiceOver lanes.
