# usa-date-picker agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Date picker contexts run in UTC with a fixed clock of 2026-06-15T12:00Z, passed through the `contextOptions` and `preparePage` options of `createBrowserTest` and `createZoomDriver`; every expected date depends on it. The compiled bundle does not expose `disable`, `ariaDisable` or `enable`, so `?api=1` inlines an esbuild bundle of the unchanged source module.
