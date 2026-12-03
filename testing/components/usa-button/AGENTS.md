# usa-button agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Button stories label their disabled buttons with the state words `Disabled` and `aria-disabled`, so the native tests relabel them to plain names; otherwise a spoken name would be indistinguishable from the spoken state.
