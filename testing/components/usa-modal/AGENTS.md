# usa-modal agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Modal helpers that walk focus must not rely on Tab wrapping in the nested-form variant: `MD-NESTED-FOCUS-TRAP` breaks the wrap there, so an unrelated check would fail on it. Move between neighboring controls or focus a field directly when focus order is not the claim.
