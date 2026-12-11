# usa-icon agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Icon ink comes from a sprite symbol with no DOM geometry, so `paint.mjs` measures each icon in screenshot pixels against the band around its box. Forced colors leave an SVG's `fill` as authored, so the forced-colors and Windows checks require each icon to paint in its own computed text color, which `fill: currentColor` gives it. The gallery story's filter field, copy buttons and live regions are shipped story markup, tested and registered like any variant's controls. It has 243 icons: the hover paint, focus ring, hovered text and copy status checks use the first, middle and last tile (`sampledTiles`), and every other paint check measures every icon, under browser zoom from overlapping bands of the page, since the zoomed gallery is taller than one Chromium capture.
