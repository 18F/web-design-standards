# usa-summary-box agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Summary box's story renders every link with an empty href, the page itself, which browsers show as visited and hide from computed styles, so its visited contrast check reads pixels and its computed contrast, forced-colors and Windows high contrast checks use the `linked` configuration: Firefox forced colors paint a visited ring in `VisitedText` while the computed outline reads `LinkText`. One link wraps at 320px, so `paint.mjs` checks its focus ring at each line end with the `lineEnds` option of `expectFocusPaintedOnFocused`, and one-box checks run at 1280px.
