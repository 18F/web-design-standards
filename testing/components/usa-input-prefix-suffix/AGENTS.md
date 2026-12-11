# usa-input-prefix-suffix agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Input prefix or suffix lays its icon and suffix, both `aria-hidden`, over the input's padding, so `paint.mjs` checks each affix clear of the typed value from two screenshots, one of the value alone and one of the affix alone, and under browser zoom takes them with `deviceCapture`.
