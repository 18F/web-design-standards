# usa-list agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- List markers are `::marker` boxes with no DOM geometry, so marker checks read screenshot pixels, and the zoom lane captures through CDP because Playwright's page screenshot ignores real tab zoom. Playwright's accessibility snapshot does not model WebKit dropping the list role from a `list-style: none` list, so only VoiceOver can test the unstyled list; plain-HTML probes attribute a missing role to WebKit or to USWDS.
