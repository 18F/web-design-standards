# usa-tag agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Tag is one span of uppercase text with nothing to focus or operate. Chromium's accessibility tree carries its text-transformed words (`INFO`), so `TG-S02` compares them without case. The `long=1` fixture query lengthens the story's title through the template's `title` parameter, so the reflow and zoom checks have a tag that wraps, with commas, Q and Ç that reach below the baseline. Each wrapped line's background covers the bottom of the line above (`TG-WRAPPED-TEXT-GLYPH`); `expectWrappedTextUncovered` in `fit.mjs` finds it by capturing the tag with and without its background on a page painted the tag's gray.
