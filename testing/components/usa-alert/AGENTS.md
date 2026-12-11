# usa-alert agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Alert's template hardcodes its heading as `h4` and sets a role only when a story passes one (the error and emergency stories pass `alert`), so its semantics checks compare each story with the tree its data implies. Its `form` integration is the consumer example for errors and status: the error alert, with the alert role, is inserted into an empty container, and the success alert is written into a `role="status"` region already on the page. The alert's link wraps at the Pixel 7 width, so its touch cancellation checks touch the link's first line with `centerOf(locator, { line: 0 })`. Every alert link sits in a sentence, so its target size checks use `expectInlineTargets`.
