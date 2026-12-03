# usa-icon-list agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Icon list icons are `aria-hidden` SVGs that draw a sprite symbol in `currentColor`, so icon contrast, forced colors and the default story's do and don't shapes are read from screenshot pixels in `usa-icon-list/paint.mjs`, comparing ink masks over a one-pixel shift because Firefox can draw the same symbol a pixel apart. Its reviewed-copy check found `IL-RICH-TITLE-MISMATCH` in the rich story's parameter file, and its VoiceOver list check follows the list suite's unstyled-list finding.
