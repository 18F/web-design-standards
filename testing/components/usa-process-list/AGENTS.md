# usa-process-list agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Process list numbers are each item's absolutely positioned `::before` circle, with no DOM geometry: `stepCircles` in `fit.mjs` rebuilds each circle from the list's box and the resolved offsets, and number paint is read from screenshot pixels. Titles set a line height so tight that their glyphs extend above their item, so fit checks use `expectBlockTextFits`, once with each step as a block and once with each title, description and nested item as a block. The list keeps `list-style: none`, which Playwright's snapshot does not model for WebKit, so VoiceOver and a counter-numbered plain-HTML probe (`PL-N00-counted`) cover the list role and spoken numbers; Chromium's exposed number is checked with `axText`.
