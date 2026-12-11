# usa-accordion agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Accordion focus-ring contrast is measured against the button's own fill, the adjacent color with outline-offset 0, following the checkbox and radio precedent. Playwright WebKit matches `forced-colors: active` without substituting system colors, so forced-colors checks are a WebKit platform gap and the Windows lane is the real evidence. The Twig template hardcodes `h4`, so heading level is asserted as 4.
