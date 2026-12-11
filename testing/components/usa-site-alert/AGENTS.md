# usa-site-alert agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Site alert is page-level: its fixture puts the example directly in `<body>` before `<main>`. Its heading's 0.9 line height lets glyphs pass the heading box by design, so fit checks use `expectTightLabelsFit` block by block and `expectTextBlocksApart` line by line, and a link that wraps at 320px paints one outline per line, which `expectFocusPaintedOnFocused` and `expectFocusRingContrastOnFocused` check line by line with `eachLine`, and whose target check hit-tests the center of each line, since the wrapped box's center falls on the text between them. A sticky header after the site alert sticks only below its links, so focusing a link never puts it under the header: 2.4.11 is `not-triggered` and the suite has no sticky header example.
