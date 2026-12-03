# usa-character-count agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Character count announces through debounced live regions (100ms for recovery, 1200ms for the status message), so browser timing tests run on a paused Playwright clock instead of sleeping. Native tests preset a field's value through its own input handler, then press one trusted key, because typing every character under a reader is slow and floods the speech log.
