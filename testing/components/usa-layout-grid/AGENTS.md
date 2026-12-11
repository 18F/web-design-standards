# usa-layout-grid agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Layout grid ships only CSS classes, so its suite renders the documentation page template plus consumer examples, on its own full-width page instead of the shared 40rem shell. USWDS sets `overflow-x: hidden` on `body`, which propagates to the viewport: `scrollWidth` alone then reports scrolling a user cannot do and misses clipped content, so reflow checks also assert text stays inside the viewport.
