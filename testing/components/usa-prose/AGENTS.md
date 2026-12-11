# usa-prose agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Prose has no JavaScript and its template only includes `usa-type-setting.twig`, so its checks read that sample's headings, lists and table. Its text fit runs the shared `expectBlockTextFits` for every block, since headings at line height 1.2 paint past their box, and its marker check the shared `expectMarkersBesideItems`, both from `#support/layout.mjs`. At 320px and 400% zoom its table is checked apart from its text, and passes inside a horizontal scroll container that fits the viewport: the table has no such container and body `overflow-x: hidden` cuts off its last column (`PR-TABLE-CLIPPED`).
