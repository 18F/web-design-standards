# usa-validation agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Validation writes its screen-reader summary 1000 ms after each input, one debounce per validator, so status tests run on a paused Playwright clock and the layout and paint tests wait for the summary on the real clock. Its requirements heading has a line height of 0.9, whose text box reaches past its own box, so `fit.mjs` uses the shared `expectBlockTextFits`, whose `noun` option names the page in the scrolling message. Browsers scroll a focused text field only until its caret shows, so `VL-V10` checks the field's top edge, as character count does.
