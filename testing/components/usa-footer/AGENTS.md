# usa-footer agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Footer is page-level, so its fixture has a page-level shell that puts the footer directly in `<body>` after `<main>`, where it is the contentinfo landmark. Below 480px the footer script turns the big footer's section headings into buttons after a media query change that fires once the layout width has changed, so tests that resize an open page use `resizeFooter` in `footer.mjs`, which waits for the script, never `setViewportSize` alone. USWDS ships no sign-up handling, so the error and status checks run on the `signup` consumer example. Under forced colors the browser repaints a border made transparent, so the field border check compares computed colors, not painted pixels.
